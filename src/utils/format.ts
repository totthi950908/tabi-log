import { format, parseISO } from 'date-fns'
import { ja } from 'date-fns/locale'

/** 国コード（例 'JP'）→ 国旗絵文字（🇯🇵）。画像もライブラリも不要。 */
export function countryFlag(code: string | null | undefined): string {
  if (!code || code.length !== 2) return '🏳️'
  const cc = code.toUpperCase()
  const base = 0x1f1e6 // Regional Indicator 'A'
  return (
    String.fromCodePoint(base + cc.charCodeAt(0) - 65) +
    String.fromCodePoint(base + cc.charCodeAt(1) - 65)
  )
}

/** 円を「¥12,300」形式に。 */
export function yen(n: number): string {
  return '¥' + Math.round(n).toLocaleString('ja-JP')
}

/** 数値をカンマ区切りに。 */
export function num(n: number): string {
  return n.toLocaleString('ja-JP')
}

/** '2026-09-13' → '2026年9月13日(土)' */
export function jpDate(iso: string): string {
  return format(parseISO(iso), 'yyyy年M月d日(E)', { locale: ja })
}

/** ' 2026-09-13' → '9/13' */
export function shortDate(iso: string): string {
  return format(parseISO(iso), 'M/d', { locale: ja })
}

/** 開始日〜終了日を「9/13〜9/15」形式に。同日なら1つだけ。 */
export function dateRange(start: string, end: string): string {
  if (start === end) return shortDate(start)
  return `${shortDate(start)}〜${shortDate(end)}`
}

/** 予算との差を言葉にする（TRIP-06）。予算が無い旅行では空文字。 */
export function budgetDiffText(total: number, budget: number | null): string {
  if (budget == null || budget <= 0) return ''
  const diff = budget - total
  if (diff === 0) return '予算ちょうど'
  return diff > 0 ? `予算の残り ${yen(diff)}` : `予算を ${yen(-diff)} 超過`
}

/** 日付＋時刻の timestamptz を 'M/d(E) HH:mm' に（端末のローカル時刻）。 */
export function fmtDateTime(iso: string | null | undefined): string {
  if (!iso) return ''
  return format(parseISO(iso), 'M/d(E) HH:mm', { locale: ja })
}

/** timestamptz を 'M/d(E)' に。 */
export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return ''
  return format(parseISO(iso), 'M/d(E)', { locale: ja })
}

/** datetime-local の入力値（ローカル時刻）→ 保存用 ISO（UTC）。 */
export function localInputToIso(v: string): string | null {
  if (!v) return null
  return new Date(v).toISOString()
}

/** 保存された ISO → datetime-local の入力値（ローカル時刻 'yyyy-MM-ddTHH:mm'）。 */
export function isoToLocalInput(iso: string | null | undefined): string {
  if (!iso) return ''
  return format(parseISO(iso), "yyyy-MM-dd'T'HH:mm")
}

/** 開始日〜終了日を1日ずつの日付文字列（'yyyy-MM-dd'）配列に。 */
export function eachDay(start: string, end: string): string[] {
  const days: string[] = []
  const s = parseISO(start)
  const e = parseISO(end)
  for (let d = s; d.getTime() <= e.getTime(); d = new Date(d.getTime() + 86400000)) {
    days.push(format(d, 'yyyy-MM-dd'))
  }
  return days
}

export type TripStatus = 'upcoming' | 'ongoing' | 'past'

/** 今日を基準に、計画中(upcoming)・旅行中(ongoing)・完了(past) を判定。 */
export function tripStatus(start: string, end: string): TripStatus {
  const today = format(new Date(), 'yyyy-MM-dd')
  if (end < today) return 'past'
  if (start > today) return 'upcoming'
  return 'ongoing'
}

/** 一覧に出す状態の文言（TRIP-05）。終わった旅行は「おわった」タブで分かるので空にする。 */
export function tripStatusText(start: string, end: string): string {
  const today = parseISO(format(new Date(), 'yyyy-MM-dd')).getTime()
  // 夏時間のある地域でもずれないよう日数は四捨五入する
  const diff = Math.round((parseISO(start).getTime() - today) / 86400000)
  switch (tripStatus(start, end)) {
    case 'upcoming':
      return `出発まであと${diff}日`
    case 'ongoing':
      return `旅行中・${1 - diff}日目`
    default:
      return ''
  }
}

/** 泊数（終了日−開始日）。同日は0泊。 */
export function nights(start: string, end: string): number {
  const s = parseISO(start).getTime()
  const e = parseISO(end).getTime()
  return Math.max(0, Math.round((e - s) / 86400000))
}
