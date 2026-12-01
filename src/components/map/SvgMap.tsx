type SvgMapData = {
  viewBox: string
  locations: { id: string; name: string; path: string }[]
}

/**
 * 汎用の塗りつぶし地図。visited に含まれる id のロケーションを塗る。
 */
export default function SvgMap({
  map,
  visited,
}: {
  map: SvgMapData
  visited: Set<string>
}) {
  return (
    <svg
      viewBox={map.viewBox}
      className="w-full h-auto"
      xmlns="http://www.w3.org/2000/svg"
    >
      {map.locations.map((loc) => {
        const on = visited.has(loc.id)
        return (
          <path
            key={loc.id}
            d={loc.path}
            className={on ? 'fill-accent' : 'fill-border'}
            stroke="#ffffff"
            strokeWidth={0.5}
          >
            <title>{loc.name}</title>
          </path>
        )
      })}
    </svg>
  )
}
