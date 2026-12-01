import { useState, type FormEvent } from 'react'
import {
  Loader2,
  Trash2,
  TrainFront,
  BedDouble,
  Utensils,
  Landmark,
  Gift,
  Ellipsis,
  type LucideIcon,
} from 'lucide-react'
import Modal, { modalInputCls } from '@/components/layout/Modal'
import {
  createExpense,
  updateExpense,
  deleteExpense,
  type ExpenseInput,
} from '@/lib/expenses'
import AmountField from './AmountField'
import { errMsg } from '@/utils/error'
import { fmtDateTime } from '@/utils/format'
import type {
  Trip,
  ExpenseJpy,
  ExpenseCategory,
  TripMember,
  VisitLog,
} from '@/types'

export const EXPENSE_CATEGORIES: { key: ExpenseCategory; icon: LucideIcon }[] = [
  { key: '交通費', icon: TrainFront },
  { key: '宿泊費', icon: BedDouble },
  { key: '食費', icon: Utensils },
  { key: '観光費', icon: Landmark },
  { key: 'お土産', icon: Gift },
  { key: 'その他', icon: Ellipsis },
]

export default function ExpenseForm({
  trip,
  userId,
  members,
  logs,
  editing,
  onClose,
  onSaved,
}: {
  trip: Trip
  userId: string
  members: TripMember[]
  logs: VisitLog[]
  editing: ExpenseJpy | null
  onClose: () => void
  onSaved: () => void
}) {
  const hasForeign = Boolean(trip.local_currency)

  const [spentOn, setSpentOn] = useState(
    editing?.spent_on ?? trip.start_date,
  )
  const [category, setCategory] = useState<ExpenseCategory | ''>(
    editing?.category ?? '',
  )
  const [amount, setAmount] = useState(
    editing ? String(editing.amount) : '',
  )
  const [currency, setCurrency] = useState(
    editing?.currency ?? (hasForeign ? trip.local_currency! : 'JPY'),
  )
  const [payer, setPayer] = useState(editing?.payer_id ?? userId)
  const [memo, setMemo] = useState(editing?.memo ?? '')
  const [logId, setLogId] = useState(editing?.log_id ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const amtNum = Number(amount) || 0

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (amtNum <= 0) {
      setError('金額は0より大きい値を入力してください。')
      return
    }
    const input: ExpenseInput = {
      spent_on: spentOn,
      category: category || null,
      amount: amtNum,
      currency,
      payer_id: payer,
      memo: memo.trim() || null,
      log_id: logId || null,
    }
    setBusy(true)
    try {
      if (editing) await updateExpense(editing.id, input)
      else await createExpense(trip.id, userId, input)
      onSaved()
    } catch (err) {
      setError(errMsg(err))
      setBusy(false)
    }
  }

  async function remove() {
    if (!editing) return
    setBusy(true)
    try {
      await deleteExpense(editing.id)
      onSaved()
    } catch (err) {
      setError(errMsg(err))
      setBusy(false)
    }
  }

  return (
    <Modal title={editing ? '支出を編集' : '支出を追加'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <AmountField
          trip={trip}
          label="金額"
          required
          amount={amount}
          currency={currency}
          onAmount={setAmount}
          onCurrency={setCurrency}
        />

        {/* カテゴリ */}
        <div>
          <span className="block text-sm font-medium text-muted mb-2">
            カテゴリ
          </span>
          <div className="grid grid-cols-3 gap-2">
            {EXPENSE_CATEGORIES.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setCategory(category === c.key ? '' : c.key)}
                className={`rounded-xl py-2 text-sm flex items-center justify-center gap-1 transition ${
                  category === c.key
                    ? 'bg-accent/10 ring-2 ring-accent text-accent'
                    : 'bg-surface2 text-muted'
                }`}
              >
                <c.icon className="w-4 h-4" />
                {c.key}
              </button>
            ))}
          </div>
        </div>

        {/* 日付 */}
        <label className="block">
          <span className="block text-sm font-medium text-muted mb-1">日付</span>
          <input
            type="date"
            value={spentOn}
            onChange={(e) => setSpentOn(e.target.value)}
            className={modalInputCls}
          />
        </label>

        {/* 支払者 */}
        <label className="block">
          <span className="block text-sm font-medium text-muted mb-1">
            支払った人
          </span>
          <select
            value={payer}
            onChange={(e) => setPayer(e.target.value)}
            className={modalInputCls}
          >
            {members.map((m) => (
              <option key={m.user_id} value={m.user_id}>
                {m.emoji} {m.display_name}
                {m.user_id === userId ? '（自分）' : ''}
              </option>
            ))}
          </select>
        </label>

        {/* 訪問記録との紐づけ（LOG-07） */}
        {logs.length > 0 && (
          <label className="block">
            <span className="block text-sm font-medium text-muted mb-1">
              訪問記録（任意）
            </span>
            <select
              value={logId}
              onChange={(e) => setLogId(e.target.value)}
              className={modalInputCls}
            >
              <option value="">紐づけない</option>
              {logs.map((l) => (
                <option key={l.id} value={l.id}>
                  {fmtDateTime(l.visited_at)} {l.place_name}
                </option>
              ))}
            </select>
          </label>
        )}

        {/* メモ */}
        <label className="block">
          <span className="block text-sm font-medium text-muted mb-1">
            メモ（任意）
          </span>
          <textarea
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            rows={2}
            className={modalInputCls}
          />
        </label>

        {error && <p className="text-sm text-danger">{error}</p>}

        <div className="flex gap-2 pt-1">
          {editing && (
            <button
              type="button"
              onClick={remove}
              disabled={busy}
              className="rounded-xl border border-border text-danger px-4 py-3 flex items-center justify-center"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          )}
          <button
            type="submit"
            disabled={busy}
            className="flex-1 rounded-xl bg-accent text-white font-medium py-3 flex items-center justify-center disabled:opacity-60"
          >
            {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : '保存'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
