import type { TierShape } from '../domain/types'

interface Props {
  id: string
  value: TierShape
  onChange: (shape: TierShape) => void
}

export function ShapeSelect({ id, value, onChange }: Props) {
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value as TierShape)}>
      <option value="round">rund</option>
      <option value="rect">eckig</option>
      <option value="sheet">Blech</option>
    </select>
  )
}
