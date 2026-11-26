import { useId, type ReactElement, type ReactNode } from 'react'

/** Beschriftetes Formularfeld; `children` bekommt die passende id. */
export function Field({
  label,
  children,
  className,
}: {
  label: ReactNode
  children: (id: string) => ReactElement
  className?: string
}) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id}>{label}</label>
      {children(id)}
    </div>
  )
}
