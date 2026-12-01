-- =============================================================
--  たびろぐ  予約の金額と、支出への自動反映
-- =============================================================
--  schema.sql と schema_plan.sql のあとに SQL Editor で実行する。何度流しても壊れない。
--
--  予約に金額を入れると、支出が1件自動で作られる（予約1件につき支出は最大1件）。
--  正は予約側。支出側は予約の写しなので、直接の変更・削除は受け付けない。
--  画面から2回書き込むと片方だけ失敗しうるため、反映はトリガーで行う。
-- =============================================================
begin;

-- ---- 1) 列の追加 --------------------------------------------
alter table travel.bookings
  add column if not exists price numeric(14,2) check (price is null or price > 0),
  add column if not exists price_currency char(3) not null default 'JPY',  -- 'JPY' または旅行の現地通貨
  add column if not exists payer_id uuid references auth.users(id) on delete set null;

alter table travel.expenses
  add column if not exists booking_id uuid unique
    references travel.bookings(id) on delete cascade;  -- 予約から作られた支出のみ

-- ---- 2) 円換算ビューの作り直し -------------------------------
--  e.* は作成時の列で固定されるため、列を足したら作り直す必要がある。
drop view if exists travel.expenses_jpy;
create view travel.expenses_jpy
with (security_invoker = true) as
select
  e.*,
  case
    when e.currency = 'JPY' then round(e.amount)
    else round(e.amount * coalesce(t.exchange_rate, 1))
  end as amount_jpy
from travel.expenses e
join travel.trips t on t.id = e.trip_id;

grant select on travel.expenses_jpy to authenticated;

-- ---- 3) 予約 → 支出の反映 ------------------------------------
--  支出の RLS は「投稿者かオーナー」だが、予約は編集可メンバーなら誰でも直せる。
--  予約を直せる人なら金額も直せるよう、SECURITY DEFINER で反映する。
create or replace function travel.sync_booking_expense()
returns trigger
language plpgsql
security definer
set search_path = travel, public
as $$
begin
  -- アカウントや旅行の削除では、外部キーの連鎖（payer_id の SET NULL）でもここに来る。
  -- 参照先がもう消えていれば何もしない（支出を書くと外部キー違反で削除ごと失敗するため）。
  if not exists (select 1 from travel.bookings where id = new.id)
     or not exists (select 1 from travel.trips where id = new.trip_id)
     or not exists (select 1 from auth.users where id = new.created_by) then
    return new;
  end if;

  if new.price is null then
    delete from travel.expenses where booking_id = new.id;
    return new;
  end if;

  insert into travel.expenses
    (trip_id, author_id, payer_id, spent_on, category, amount, currency, memo, booking_id)
  values (
    new.trip_id,
    new.created_by,
    coalesce(new.payer_id, new.created_by),
    coalesce(
      (new.start_at at time zone 'Asia/Tokyo')::date,
      (select start_date from travel.trips where id = new.trip_id)
    ),
    case new.type
      when 'flight' then '交通費'
      when 'transport' then '交通費'
      when 'hotel' then '宿泊費'
      else 'その他'
    end,
    new.price,
    new.price_currency,
    new.title,
    new.id
  )
  on conflict (booking_id) do update set
    trip_id  = excluded.trip_id,
    payer_id = excluded.payer_id,
    spent_on = excluded.spent_on,
    category = excluded.category,
    amount   = excluded.amount,
    currency = excluded.currency,
    memo     = excluded.memo;

  return new;
end;
$$;

drop trigger if exists trg_sync_booking_expense on travel.bookings;
create trigger trg_sync_booking_expense
after insert or update on travel.bookings
for each row execute function travel.sync_booking_expense();

-- ---- 4) 予約から作られた支出の直接変更を禁止 --------------------
--  PostgREST からの操作は current_user が authenticated になる。
--  上の反映処理や外部キーの連鎖は所有者として動くので、ここを通過できる。
--  （このトリガー関数自体を SECURITY DEFINER にすると判定できなくなるので付けない）
create or replace function travel.guard_booking_expense()
returns trigger
language plpgsql
as $$
begin
  if current_user in ('authenticated', 'anon') then
    if (tg_op <> 'INSERT' and old.booking_id is not null)
       or (tg_op <> 'DELETE' and new.booking_id is not null) then
      raise exception 'この支出は予約から作られています。しおりの予約を編集してください';
    end if;
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_booking_expense on travel.expenses;
create trigger trg_guard_booking_expense
before insert or update or delete on travel.expenses
for each row execute function travel.guard_booking_expense();

commit;

-- 列とビューの変更を PostgREST にすぐ認識させる
notify pgrst, 'reload schema';

-- 以上。
