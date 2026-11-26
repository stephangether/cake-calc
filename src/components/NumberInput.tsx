import { useState, type InputHTMLAttributes } from 'react'
import { formatInput, parseNumber } from '../domain/format'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> & {
  value: number
  onValueChange: (value: number) => void
}

/**
 * Zahlenfeld, das Dezimalkomma akzeptiert und den getippten Text behält,
 * solange das Feld fokussiert ist (z. B. „2," beim Eintippen von „2,5").
 */
export function NumberInput({ value, onValueChange, onFocus, onBlur, ...rest }: Props) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <input
      {...rest}
      type="text"
      inputMode="decimal"
      className={`num ${rest.className ?? ''}`.trim()}
      value={draft ?? formatInput(value)}
      onFocus={(e) => {
        setDraft(formatInput(value))
        onFocus?.(e)
      }}
      onBlur={(e) => {
        setDraft(null)
        onBlur?.(e)
      }}
      onChange={(e) => {
        setDraft(e.target.value)
        onValueChange(parseNumber(e.target.value))
      }}
    />
  )
}
