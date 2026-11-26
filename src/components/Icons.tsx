import type { SVGProps } from 'react'

const base: SVGProps<SVGSVGElement> = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
}

export const CakeIcon = () => (
  <svg {...base}>
    <path d="M4 20h16M5 20v-6h14v6M7 14v-4h10v4M12 10V7" />
    <path d="M12 3.5c.8.9.8 1.7 0 2.5-.8-.8-.8-1.6 0-2.5z" />
    <path d="M5 16.5c1.2 1 2.3 1 3.5 0s2.3-1 3.5 0 2.3 1 3.5 0 2.3-1 3.5 0" />
  </svg>
)

export const BookIcon = () => (
  <svg {...base}>
    <path d="M6 4h12v16H6.5A2.5 2.5 0 0 1 4 17.5v-11A2.5 2.5 0 0 1 6.5 4z" />
    <path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H18M8 8h6M8 11h4" />
  </svg>
)

export const BasketIcon = () => (
  <svg {...base}>
    <path d="M3.5 9.5h17l-1.6 9.1a1.8 1.8 0 0 1-1.8 1.4H6.9a1.8 1.8 0 0 1-1.8-1.4z" />
    <path d="M8.5 9.5 11 4M15.5 9.5 13 4M9 13.5v3M12 13.5v3M15 13.5v3" />
  </svg>
)

export const SaveIcon = () => (
  <svg {...base}>
    <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14" />
  </svg>
)

export const ChevronLeftIcon = () => (
  <svg {...base} strokeWidth={2.4}>
    <path d="M15 5l-7 7 7 7" />
  </svg>
)

export const PrinterIcon = () => (
  <svg {...base}>
    <path d="M7 9V4h10v5M7 17H5a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-2" />
    <path d="M7 14h10v6H7z" />
  </svg>
)

export const OvenIcon = () => (
  <svg {...base}>
    <rect x="3.5" y="4" width="17" height="16" rx="2" />
    <path d="M3.5 8.5h17M7 6.3h.01M10 6.3h.01" />
    <rect x="7" y="11.5" width="10" height="5.5" rx="1" />
  </svg>
)
