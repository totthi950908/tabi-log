import { useEffect, useState } from 'react'
import { Plus, Loader2, Ellipsis, MapPin } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { ja } from 'date-fns/locale'
import type {
  Trip,
  ExpenseJpy,
  TripMember,
  VisitLog,
  Booking,
} from '@/types'
import { listExpenses, listMembers } from '@/lib/expenses'
import { listLogs } from '@/lib/logs'
import { listBookings } from '@/lib/plan'
import BookingForm from '@/components/itinerary/BookingForm'
import { errMsg } from '@/utils/error'
import { yen, num, budgetDiffText } from '@/utils/format'
import { currencySymbol } from '@/data/currencies'
import ExpenseForm, { EXPENSE_CATEGORIES } from './ExpenseForm'
import RateNotice from './RateNotice'

export default function ExpensesTab({
  trip,
  userId,
  isOwner,
  canEdit,
}: {
  trip: Trip
  userId: string
  isOwner: boolean
  canEdit: boolean
}) {
  const [expenses, setExpenses] = useState<ExpenseJpy[]>([])
  const [members, setMembers] = useState<TripMember[]>([])
  const [logs, setLogs] = useState<VisitLog[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState<{ editing: ExpenseJpy | null } | null>(null)
  const [bookingForm, setBookingForm] = useState<Booking | null>(null)

  async function reload() {
    try {
      const [e, m, l, b] = await Promise.all([
        listExpenses(trip.id),
        listMembers(trip.id),
        listLogs(trip.id),
        listBookings(trip.id),
      ])
      setExpenses(e)
      setMembers(m)
      setLogs(l)
      setBookings(b)
    } catch (err) {
      setError(errMsg(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trip.id])

  if (loading)
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="w-6 h-6 animate-spin text-muted" />
      </div>
    )
  if (error) return <p className="text-sm text-danger">{error}</p>

  const total = expenses.reduce((s, e) => s + e.amount_jpy, 0)
  const perPerson = members.length ? Math.round(total / members.length) : total
  const budgetText = budgetDiffText(total, trip.budget)
  const emojiOf = (uid: string) =>
    members.find((m) => m.user_id === uid)?.emoji ?? '🧳'

  return (
    <div>
      {/* 総額 / 一人あたり */}
      <p className="text-sm text-muted">総額（{expenses.length}件）</p>
      <p className="text-3xl font-semibold tabular-nums">{yen(total)}</p>
      {(members.length > 1 || budgetText) && (
        <p className="mt-1 text-sm text-muted tabular-nums">
          {[
            members.length > 1 &&
              `一人あたり ${yen(perPerson)}（${members.length}人）`,
            budgetText,
          ]
            .filter(Boolean)
            .join('・')}
        </p>
      )}
      <RateNotice trip={trip} className="mt-2" />

      {expenses.length === 0 ? (
        <p className="mt-6 border-y border-border py-6 text-sm text-muted">
          支出はまだありません。金額・日付・支払った人を残せます。
        </p>
      ) : (
        <div className="mt-6 border-y border-border divide-y divide-border">
          {expenses.map((e) => {
            const cat = EXPENSE_CATEGORIES.find((c) => c.key === e.category)
            const CatIcon = cat?.icon ?? Ellipsis
            const foreign = e.currency !== 'JPY'
            const log = e.log_id ? logs.find((l) => l.id === e.log_id) : null
            // 予約から作られた支出は、元の予約を開いて直す
            const booking = e.booking_id
              ? bookings.find((b) => b.id === e.booking_id)
              : null
            const onEdit = !canEdit
              ? undefined
              : e.booking_id
                ? booking && (() => setBookingForm(booking))
                : e.author_id === userId || isOwner
                  ? () => setForm({ editing: e })
                  : undefined
            return (
              <div
                key={e.id}
                onClick={onEdit ?? undefined}
                className={`py-3 flex items-center gap-3 ${
                  onEdit
                    ? 'cursor-pointer active:bg-surface2 transition'
                    : ''
                }`}
              >
                <CatIcon className="w-5 h-5 shrink-0 text-muted" />
                <div className="flex-1 min-w-0">
                  <p className="font-medium">{e.category ?? 'その他'}</p>
                  <p className="text-xs text-muted">
                    {format(parseISO(e.spent_on), 'M/d(E)', { locale: ja })}
                    <span className="ml-1">{emojiOf(e.payer_id)}</span>
                    {e.memo && <span className="ml-1">・{e.memo}</span>}
                  </p>
                  {e.booking_id && (
                    <p className="text-xs text-subtle">しおりの予約から</p>
                  )}
                  {log && (
                    <p className="text-xs text-muted mt-0.5 flex items-center gap-0.5 min-w-0">
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span className="line-clamp-1">{log.place_name}</span>
                    </p>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <p className="font-medium tabular-nums">{yen(e.amount_jpy)}</p>
                  {foreign && (
                    <p className="text-xs text-subtle">
                      {currencySymbol(e.currency)}
                      {num(e.amount)}
                    </p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {canEdit && (
        <button
          onClick={() => setForm({ editing: null })}
          className="mt-4 w-full rounded-xl border border-border text-sm text-accent py-3 flex items-center justify-center gap-1"
        >
          <Plus className="w-4 h-4" /> 支出を追加
        </button>
      )}

      {bookingForm && (
        <BookingForm
          trip={trip}
          userId={userId}
          members={members}
          editing={bookingForm}
          onClose={() => setBookingForm(null)}
          onSaved={() => {
            setBookingForm(null)
            reload()
          }}
        />
      )}

      {form && (
        <ExpenseForm
          trip={trip}
          userId={userId}
          members={members}
          logs={logs}
          editing={form.editing}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null)
            reload()
          }}
        />
      )}
    </div>
  )
}
