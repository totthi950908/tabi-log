import { modalInputCls } from '@/components/layout/Modal'
import { yen } from '@/utils/format'
import type { Trip } from '@/types'

/**
 * 金額の入力欄。海外旅行では「日本円」「現地通貨」を選べる（EXP-11）。
 * 支出と予約の両方で使う。
 */
export default function AmountField({
  trip,
  label,
  required = false,
  amount,
  currency,
  onAmount,
  onCurrency,
}: {
  trip: Trip
  label: string
  required?: boolean
  amount: string
  currency: string
  onAmount: (v: string) => void
  onCurrency: (v: string) => void
}) {
  const amtNum = Number(amount) || 0
  // 登録後に旅行の現地通貨が変わっていても、元の通貨のまま編集できるよう選択肢に残す
  const currencies = [
    ...new Set(['JPY', trip.local_currency, currency].filter(Boolean)),
  ] as string[]
  const labelOf = (c: string) =>
    c === 'JPY' ? '日本円' : c === trip.local_currency ? `現地通貨（${c}）` : c

  return (
    <div>
      <span className="block text-sm font-medium text-muted mb-1">
        {label}
        {required && <span className="text-danger ml-0.5">*</span>}
      </span>
      {currencies.length > 1 && (
        <div className="mb-2 flex gap-2">
          {currencies.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={currency === c}
              onClick={() => onCurrency(c)}
              className={`flex-1 rounded-xl py-2 text-sm transition ${
                currency === c
                  ? 'bg-accent/10 ring-2 ring-accent text-accent'
                  : 'bg-surface2 text-muted'
              }`}
            >
              {labelOf(c)}
            </button>
          ))}
        </div>
      )}
      <div className="flex items-center gap-2">
        <input
          type="number"
          inputMode="decimal"
          required={required}
          min={0}
          step="0.01"
          value={amount}
          onChange={(e) => onAmount(e.target.value)}
          placeholder="0"
          aria-label={label}
          className={`${modalInputCls} flex-1 text-right text-lg`}
        />
        <span className="w-10 text-sm text-muted">
          {currency === 'JPY' ? '円' : currency}
        </span>
      </div>
      {currency !== 'JPY' && (
        <p className="mt-2 text-xs text-subtle">
          {amtNum > 0 &&
            `約 ${yen(Math.round(amtNum * (trip.exchange_rate ?? 1)))}。`}
          円換算額は設定レート（1 {trip.local_currency} = {trip.exchange_rate}{' '}
          円）に基づく概算です。カード決済では実際の請求額と異なる場合があります。
        </p>
      )}
    </div>
  )
}
