import { useEffect, useState } from 'react'
import {
  useParams,
  useNavigate,
  useSearchParams,
  Link,
} from 'react-router-dom'
import { ChevronLeft, Pencil, Trash2, Loader2 } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { getTrip, deleteTrip, getMyRole } from '@/lib/trips'
import type { Trip, Role } from '@/types'
import { jpDate, nights, yen, countryFlag } from '@/utils/format'
import { countryName } from '@/data/countries'
import { errMsg } from '@/utils/error'
import ItineraryTab from '@/components/itinerary/ItineraryTab'
import LogsTab from '@/components/logs/LogsTab'
import ExpensesTab from '@/components/expenses/ExpensesTab'
import SummaryTab from '@/components/expenses/SummaryTab'
import MembersTab from '@/components/members/MembersTab'

type TabKey = 'plan' | 'logs' | 'expenses' | 'summary' | 'members'

const TABS: { key: TabKey; label: string }[] = [
  { key: 'plan', label: 'しおり' },
  { key: 'logs', label: '記録' },
  { key: 'expenses', label: '支出' },
  { key: 'summary', label: '集計' },
  { key: 'members', label: '仲間' },
]

export default function TripDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as TabKey) || 'plan'

  const [trip, setTrip] = useState<Trip | null>(null)
  const [role, setRole] = useState<Role | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [confirmDel, setConfirmDel] = useState(false)

  function load() {
    if (!id) return
    getTrip(id)
      .then((t) => setTrip(t))
      .catch((e) => setError(errMsg(e)))
      .finally(() => setLoading(false))
    if (user) getMyRole(id, user.id).then(setRole)
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, user])

  async function handleDelete() {
    if (!id) return
    await deleteTrip(id)
    navigate('/')
  }

  if (loading) {
    return (
      <div className="flex justify-center pt-20">
        <Loader2 className="w-6 h-6 animate-spin text-muted" />
      </div>
    )
  }

  if (error || !trip) {
    return (
      <div className="max-w-md mx-auto px-4 pt-safe-top">
        <Link to="/" className="flex items-center gap-1 text-sm text-muted">
          <ChevronLeft className="w-4 h-4" /> ホームへ
        </Link>
        <p className="mt-6 text-sm text-danger">
          {error ?? '旅行が見つかりませんでした。'}
        </p>
      </div>
    )
  }

  const isOwner = trip.owner_id === user?.id
  const overseas = Boolean(trip.local_currency)
  const n = nights(trip.start_date, trip.end_date)

  return (
    <div className="max-w-md mx-auto pb-nav-safe">
      {/* 操作 */}
      <div className="pt-safe-top px-4 flex items-center justify-between">
        <button
          onClick={() => navigate('/')}
          className="-ml-2 w-10 h-10 flex items-center justify-center"
          aria-label="ホームへ戻る"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        {isOwner && (
          <div className="flex -mr-2 text-muted">
            <Link
              to={`/trips/${trip.id}/edit`}
              className="w-10 h-10 flex items-center justify-center"
              aria-label="旅行を編集"
            >
              <Pencil className="w-5 h-5" />
            </Link>
            <button
              onClick={() => setConfirmDel(true)}
              className="w-10 h-10 flex items-center justify-center"
              aria-label="旅行を削除"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>

      {/* 基本情報 */}
      <div className="px-4 mt-2">
        <h1 className="text-2xl font-semibold">{trip.title}</h1>
        <p className="mt-2 text-sm">
          {jpDate(trip.start_date)} 〜 {jpDate(trip.end_date)}{' '}
          <span className="inline-block">
            {n === 0 ? '日帰り' : `${n}泊${n + 1}日`}
          </span>
        </p>
        {(overseas || trip.destination) && (
          <p className="text-sm text-muted">
            {[
              overseas &&
                `${countryFlag(trip.default_country)} ${countryName(trip.default_country)}`,
              trip.destination,
            ]
              .filter(Boolean)
              .join('・')}
          </p>
        )}
        {(trip.budget != null || overseas) && (
          <p className="text-sm text-muted tabular-nums">
            {[
              trip.budget != null && `予算 ${yen(trip.budget)}`,
              overseas && `1 ${trip.local_currency} = ${trip.exchange_rate} 円`,
            ]
              .filter(Boolean)
              .join('・')}
          </p>
        )}
        {trip.memo && (
          <p className="mt-2 text-sm text-muted whitespace-pre-wrap">
            {trip.memo}
          </p>
        )}
      </div>

      {/* タブ */}
      <div className="mt-6 px-4 border-b border-border flex">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setParams({ tab: key })}
            className={`flex-1 -mb-px py-3 text-sm border-b-2 transition ${
              tab === key
                ? 'border-accent text-accent font-medium'
                : 'border-transparent text-muted'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* タブ中身 */}
      <div className="px-4 mt-6">
        {tab === 'plan' ? (
          <ItineraryTab
            trip={trip}
            userId={user?.id ?? ''}
            canEdit={role === 'owner' || role === 'editor'}
          />
        ) : tab === 'logs' ? (
          <LogsTab
            trip={trip}
            userId={user?.id ?? ''}
            isOwner={isOwner}
            canEdit={role === 'owner' || role === 'editor'}
          />
        ) : tab === 'expenses' ? (
          <ExpensesTab
            trip={trip}
            userId={user?.id ?? ''}
            isOwner={isOwner}
            canEdit={role === 'owner' || role === 'editor'}
          />
        ) : tab === 'summary' ? (
          <SummaryTab trip={trip} />
        ) : (
          <MembersTab
            trip={trip}
            userId={user?.id ?? ''}
            isOwner={isOwner}
            onOwnerChanged={load}
          />
        )}
      </div>

      {/* 削除確認 */}
      {confirmDel && (
        <ConfirmDialog
          title="この旅行を削除しますか？"
          message="記録・支出・メンバーもすべて削除され、元に戻せません。"
          onCancel={() => setConfirmDel(false)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  )
}

function ConfirmDialog({
  title,
  message,
  onCancel,
  onConfirm,
}: {
  title: string
  message: string
  onCancel: () => void
  onConfirm: () => void
}) {
  const [busy, setBusy] = useState(false)
  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-4"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-surface p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="font-semibold">{title}</h3>
        <p className="mt-2 text-sm text-muted leading-relaxed">{message}</p>
        <div className="mt-6 flex gap-2">
          <button
            onClick={onCancel}
            className="flex-1 rounded-xl border border-border py-3 text-sm font-medium"
          >
            キャンセル
          </button>
          <button
            onClick={() => {
              setBusy(true)
              onConfirm()
            }}
            disabled={busy}
            className="flex-1 rounded-xl bg-danger text-white py-3 text-sm font-medium flex items-center justify-center disabled:opacity-60"
          >
            {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : '削除する'}
          </button>
        </div>
      </div>
    </div>
  )
}
