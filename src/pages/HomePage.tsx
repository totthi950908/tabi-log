import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Loader2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'
import { listTrips, getTripStats, type TripStats } from '@/lib/trips'
import type { Profile, Trip } from '@/types'
import TripCard from '@/components/TripCard'
import { errMsg } from '@/utils/error'
import { tripStatus } from '@/utils/format'

type Segment = 'upcoming' | 'past'

export default function HomePage() {
  const { user } = useAuth()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [trips, setTrips] = useState<Trip[]>([])
  const [stats, setStats] = useState<Record<string, TripStats>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [segment, setSegment] = useState<Segment>('upcoming')

  // これから（計画中・旅行中）は開始日が近い順、おわった（完了）は新しい順
  const { upcoming, past } = useMemo(() => {
    const up: Trip[] = []
    const pa: Trip[] = []
    for (const t of trips) {
      if (tripStatus(t.start_date, t.end_date) === 'past') pa.push(t)
      else up.push(t)
    }
    up.sort((a, b) => a.start_date.localeCompare(b.start_date))
    pa.sort((a, b) => b.start_date.localeCompare(a.start_date))
    return { upcoming: up, past: pa }
  }, [trips])

  const shown = segment === 'upcoming' ? upcoming : past
  const rest = segment === 'upcoming' ? shown.slice(1) : shown

  useEffect(() => {
    if (!user) return
    supabase
      .from('profiles')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data }) => data && setProfile(data as Profile))

    Promise.all([listTrips(), getTripStats()])
      .then(([t, s]) => {
        setTrips(t)
        setStats(s)
      })
      .catch((e) => setError(errMsg(e)))
      .finally(() => setLoading(false))
  }, [user])

  return (
    <div className="max-w-md mx-auto px-4 pt-safe-top pb-nav-safe">
      {/* ヘッダー */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">旅行</h1>
        <Link
          to="/settings"
          className="w-10 h-10 rounded-full bg-surface2 flex items-center justify-center text-xl"
          aria-label={`${profile?.display_name ?? 'たびびと'}さんの設定`}
        >
          {profile?.emoji ?? '🧳'}
        </Link>
      </div>

      {/* これから / おわった の切替 */}
      <div className="mt-3 flex rounded-xl bg-surface2 p-1">
        <SegBtn
          active={segment === 'upcoming'}
          onClick={() => setSegment('upcoming')}
        >
          これから{upcoming.length > 0 && `（${upcoming.length}）`}
        </SegBtn>
        <SegBtn active={segment === 'past'} onClick={() => setSegment('past')}>
          おわった{past.length > 0 && `（${past.length}）`}
        </SegBtn>
      </div>

      {loading ? (
        <div className="flex justify-center pt-16">
          <Loader2 className="w-6 h-6 animate-spin text-muted" />
        </div>
      ) : error ? (
        <p className="mt-6 text-sm text-danger">{error}</p>
      ) : trips.length === 0 ? (
        <EmptyState />
      ) : shown.length === 0 ? (
        <p className="mt-10 text-center text-sm text-muted">
          {segment === 'upcoming'
            ? 'これからの旅行はまだありません。'
            : 'おわった旅行はまだありません。'}
        </p>
      ) : (
        <div className="mt-6">
          {/* 次の旅行だけ大きく、残りは行で並べる */}
          {segment === 'upcoming' && (
            <TripCard trip={shown[0]} stats={stats[shown[0].id]} featured />
          )}
          {rest.length > 0 && (
            <div
              className={`border-b border-border divide-y divide-border ${
                segment === 'upcoming' ? 'mt-4' : 'border-t'
              }`}
            >
              {rest.map((t) => (
                <TripCard key={t.id} trip={t} stats={stats[t.id]} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* 新規作成 FAB */}
      <Link
        to="/trips/new"
        className="fixed bottom-24 right-5 z-40 w-14 h-14 rounded-full bg-accent text-white flex items-center justify-center shadow-md active:scale-95 transition"
        aria-label="新しい旅行"
      >
        <Plus className="w-7 h-7" />
      </Link>
    </div>
  )
}

function SegBtn({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 rounded-lg py-2 text-sm font-medium transition ${
        active ? 'bg-surface text-ink shadow-sm' : 'text-muted'
      }`}
    >
      {children}
    </button>
  )
}

function EmptyState() {
  return (
    <div className="mt-8">
      <p className="text-lg font-medium">まだ旅行がありません</p>
      <p className="mt-1 text-sm text-muted">
        右下の＋から、行き先と日程を登録できます。
      </p>
    </div>
  )
}
