import type { SVGProps } from "react"

export function KnowledgeGraph(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 440 280" fill="none" aria-hidden="true" {...props}>
      <g stroke="var(--border)" strokeWidth="1.5">
        <path d="M92 74 204 128 332 66" />
        <path d="M92 74 118 206 204 128" />
        <path d="M118 206 284 224 204 128" />
        <path d="M284 224 332 66 204 128" />
        <path d="M204 128 356 158 332 66" />
        <path d="M118 206 356 158" />
      </g>

      <g fill="var(--card)" stroke="var(--border)" strokeWidth="1.5">
        <circle cx="92" cy="74" r="24" />
        <circle cx="118" cy="206" r="20" />
        <circle cx="284" cy="224" r="26" />
        <circle cx="332" cy="66" r="20" />
        <circle cx="356" cy="158" r="18" />
      </g>

      <g
        stroke="var(--muted-foreground)"
        strokeWidth="1.5"
        strokeLinecap="round"
      >
        <path d="M83 68h18M83 75h18M83 82h12" />
        <path d="m110 200 8 12 8-12M118 212v-1" />
        <path d="M276 216h16M276 223h16M276 230h10" />
        <path d="m325 61 7-4 7 4v8l-7 4-7-4v-8Z" />
        <path d="M350 158h12M356 152v12" />
      </g>

      <circle
        cx="204"
        cy="128"
        r="46"
        fill="var(--primary)"
        fillOpacity="0.12"
        stroke="var(--primary)"
        strokeWidth="1.5"
        className="node-breathe"
      />
      <circle cx="204" cy="128" r="34" fill="var(--primary)" />
      <g
        stroke="var(--primary-foreground)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M193 116h18l5 6v20h-23v-20l5-6h18" />
        <path d="M193 122h22M193 130h22M193 136h22" />
      </g>

      <g fill="var(--secondary)">
        <circle cx="92" cy="74" r="4" />
        <circle cx="118" cy="206" r="4" />
        <circle cx="284" cy="224" r="4" />
        <circle cx="332" cy="66" r="4" />
        <circle cx="356" cy="158" r="4" />
      </g>
    </svg>
  )
}
