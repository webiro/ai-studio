import type { SVGProps } from "react"

export function BrandMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" {...props}>
      <rect width="40" height="40" rx="11" fill="currentColor" />
      <path
        d="M9 13h5.8l5.2 11.4L25.2 13H31l-8.1 17h-5.8L9 13Z"
        fill="var(--sidebar-primary-foreground)"
      />
      <circle cx="30.5" cy="10.5" r="3.2" fill="var(--secondary)" />
    </svg>
  )
}
