import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import type { Trip } from '@/types'
import type { TripStats } from '@/lib/trips'
import {
  dateRange,
  nights,
  yen,
  countryFlag,
  tripStatusText,
} from '@/utils/format'

/**
 * 旅行一覧の1件。featured（次に行く・いま行っている旅行）だけ大きく見せ、
 * ほかは線で区切った行にする。
 */
export default function TripCard({
  trip,
  stats,
  featured = false,
}: {
  trip: Trip
  stats?: TripStats
  featured?: boolean
}) {
  const overseas = Boolean(trip.local_currency)
  const n = nights(trip.start_date, trip.end_date)
  const status = tripStatusText(trip.start_date, trip.end_date)
  const when = `${dateRange(trip.start_date, trip.end_date)}（${
    n === 0 ? '日帰り' : `${n}泊${n + 1}日`
  }）`
  const total = stats?.totalJpy ?? 0
  const logCount = stats?.logCount ?? 0

  // 0件・0円は書かない。その旅行について言えることだけ並べる
  const facts = [
    logCount > 0 && `記録 ${logCount}件`,
    total > 0 && `支出 ${yen(total)}`,
    trip.budget != null && `予算 ${yen(trip.budget)}`,
  ].filter(Boolean)

  if (featured) {
    return (
      <Link
        to={`/trips/${trip.id}`}
        className="block rounded-xl border border-border bg-surface p-4 active:bg-surface2 transition"
      >
        <p className="text-sm font-medium text-accent">{status}</p>
        <h2 className="mt-1 text-2xl font-semibold line-clamp-2">
          {trip.title}
        </h2>
        <p className="mt-2 text-sm">{when}</p>
        {trip.destination && (
          <p className="text-sm text-muted">
            {overseas && `${countryFlag(trip.default_country)} `}
            {trip.destination}
          </p>
        )}
        {facts.length > 0 && (
          <p className="mt-3 pt-3 border-t border-border text-sm text-muted tabular-nums">
            {facts.join('・')}
          </p>
        )}
      </Link>
    )
  }

  return (
    <Link
      to={`/trips/${trip.id}`}
      className="flex items-center gap-3 py-4 active:bg-surface2 transition"
    >
      <div className="flex-1 min-w-0">
        <h2 className="text-base font-medium line-clamp-1">
          {overseas && `${countryFlag(trip.default_country)} `}
          {trip.title}
        </h2>
        <p className="text-sm text-muted">{when}</p>
        <p className="text-xs text-subtle tabular-nums">
          {[trip.destination, status, ...facts].filter(Boolean).join('・')}
        </p>
      </div>
      <ChevronRight className="w-4 h-4 shrink-0 text-subtle" />
    </Link>
  )
}
