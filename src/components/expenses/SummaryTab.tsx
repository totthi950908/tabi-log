import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import type { Trip, ExpenseJpy, TripMember } from '@/types'
import { listExpenses, listMembers } from '@/lib/expenses'
import { errMsg } from '@/utils/error'
import { yen, budgetDiffText } from '@/utils/format'
import { EXPENSE_CATEGORIES } from './ExpenseForm'
import RateNotice from './RateNotice'

export default function SummaryTab({ trip }: { trip: Trip }) {
  const [expenses, setExpenses] = useState<ExpenseJpy[]>([])
  const [members, setMembers] = useState<TripMember[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([listExpenses(trip.id), listMembers(trip.id)])
      .then(([e, m]) => {
        setExpenses(e)
        setMembers(m)
      })
      .catch((err) => setError(errMsg(err)))
      .finally(() => setLoading(false))
  }, [trip.id])

  if (loading)
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="w-6 h-6 animate-spin text-muted" />
      </div>
    )
  if (error) return <p className="text-sm text-danger">{error}</p>

  const total = expenses.reduce((s, e) => s + e.amount_jpy, 0)

  if (total === 0) {
    return (
      <p className="border-y border-border py-6 text-sm text-muted">
        支出を登録すると、カテゴリ別と支払者別の合計が出ます。
      </p>
    )
  }

  // カテゴリ別
  const byCat = EXPENSE_CATEGORIES.map((c) => ({
    label: c.key,
    icon: c.icon,
    total: expenses
      .filter((e) => (e.category ?? 'その他') === c.key)
      .reduce((s, e) => s + e.amount_jpy, 0),
  })).filter((x) => x.total > 0)
  byCat.sort((a, b) => b.total - a.total)

  // 支払者別
  const byPayer = members
    .map((m) => ({
      ...m,
      total: expenses
        .filter((e) => e.payer_id === m.user_id)
        .reduce((s, e) => s + e.amount_jpy, 0),
    }))
    .filter((x) => x.total > 0)
    .sort((a, b) => b.total - a.total)

  const budgetPct =
    trip.budget && trip.budget > 0
      ? Math.min(100, Math.round((total / trip.budget) * 100))
      : null

  return (
    <div className="space-y-8">
      <RateNotice trip={trip} />

      {/* 総額と予算消化 */}
      <section>
        <p className="text-sm text-muted">総額（{expenses.length}件）</p>
        <p className="text-3xl font-semibold tabular-nums">{yen(total)}</p>
        {trip.budget != null && trip.budget > 0 && (
          <>
            <div className="mt-2 h-1.5 bg-surface2">
              <div
                className={`h-full ${
                  total > trip.budget ? 'bg-danger' : 'bg-accent'
                }`}
                style={{ width: `${budgetPct}%` }}
              />
            </div>
            <p className="mt-1 flex justify-between text-sm text-muted tabular-nums">
              <span>予算 {yen(trip.budget)}</span>
              <span className={total > trip.budget ? 'text-danger' : ''}>
                {budgetDiffText(total, trip.budget)}
              </span>
            </p>
          </>
        )}
      </section>

      {/* カテゴリ別 */}
      <section>
        <h3 className="font-semibold text-lg mb-3">カテゴリ別の内訳</h3>
        <div className="space-y-4">
          {byCat.map((c) => {
            const pct = Math.round((c.total / total) * 100)
            return (
              <div key={c.label}>
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2">
                    <c.icon className="w-4 h-4 text-muted" />
                    {c.label}
                  </span>
                  <span className="tabular-nums">
                    {yen(c.total)}
                    <span className="inline-block w-12 text-right text-muted">
                      {pct}%
                    </span>
                  </span>
                </div>
                <div className="mt-1 h-1.5 bg-surface2">
                  <div className="h-full bg-accent" style={{ width: `${pct}%` }} />
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* 支払者別 */}
      {byPayer.length > 0 && (
        <section>
          <h3 className="font-semibold text-lg mb-2">誰がいくら払ったか</h3>
          <div className="border-y border-border divide-y divide-border">
            {byPayer.map((p) => (
              <div key={p.user_id} className="flex items-center gap-3 py-3">
                <div className="w-8 h-8 rounded-full bg-surface2 flex items-center justify-center">
                  {p.emoji}
                </div>
                <span className="flex-1 text-sm">{p.display_name}</span>
                <span className="font-medium tabular-nums">{yen(p.total)}</span>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-subtle">
            精算額（誰が誰にいくら返すか）は計算していません。
          </p>
        </section>
      )}
    </div>
  )
}
