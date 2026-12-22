import type { ReactNode } from 'react'

/** Erklärtext, der erst auf Antippen erscheint. */
export function Help({ summary, children }: { summary: string; children: ReactNode }) {
  return (
    <details className="help">
      <summary>{summary}</summary>
      <p className="hint">{children}</p>
    </details>
  )
}
