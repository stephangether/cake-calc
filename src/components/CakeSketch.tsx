import type { Tier } from '../domain/types'

const WIDTH = 280
const MAX_HEIGHT = 150

/** Maßstabsgetreue Seitenansicht der Stockwerke. */
export function CakeSketch({ tiers }: { tiers: Tier[] }) {
  const boxes = tiers
    .map((t) => ({
      w: t.shape === 'rect' ? Math.max(t.length, t.width) : t.diameter,
      h: t.height,
      rect: t.shape === 'rect',
    }))
    .filter((b) => b.w > 0 && b.h > 0)
  if (!boxes.length) return null

  const maxW = Math.max(...boxes.map((b) => b.w))
  const totalH = boxes.reduce((s, b) => s + b.h, 0)
  const k = Math.min(WIDTH / maxW, MAX_HEIGHT / totalH)
  const height = totalH * k
  // von unten nach oben stapeln
  const tops = boxes.map((_, i) => height + 2 - boxes.slice(0, i + 1).reduce((s, b) => s + b.h * k, 0))

  return (
    <svg
      className="sketch"
      viewBox={`0 0 ${WIDTH + 20} ${(height + 10).toFixed(1)}`}
      role="img"
      aria-label={`Skizze: ${boxes.length} Stockwerk${boxes.length > 1 ? 'e' : ''}, maßstabsgetreu`}
    >
      {boxes.map((b, i) => {
        const w = b.w * k
        const h = b.h * k
        return (
          <rect
            key={i}
            x={(WIDTH - w) / 2 + 10}
            y={tops[i]}
            width={w}
            height={h}
            rx={b.rect ? 2 : 6}
            fill="#fff"
            fillOpacity={0.92}
            stroke="rgba(0,0,0,.28)"
            strokeWidth={1.2}
          />
        )
      })}
      <line x1={0} x2={WIDTH + 20} y1={height + 3} y2={height + 3} stroke="#fff" strokeOpacity={0.6} strokeWidth={2} />
    </svg>
  )
}
