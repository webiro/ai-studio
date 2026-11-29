"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"

type HealthStatus = "checking" | "healthy" | "unavailable"

type HealthContextValue = {
  status: HealthStatus
  latency: number | null
  checkedAt: string | null
  refresh: () => void
}

const HealthContext = createContext<HealthContextValue | null>(null)

type HealthResponse = {
  status?: string
  timestamp?: string
}

export function HealthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<HealthStatus>("checking")
  const [latency, setLatency] = useState<number | null>(null)
  const [checkedAt, setCheckedAt] = useState<string | null>(null)
  const controllerRef = useRef<AbortController | null>(null)

  const refresh = useCallback(() => {
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller
    setStatus("checking")

    async function check() {
      const startedAt = performance.now()

      try {
        const response = await fetch("/api/health", {
          cache: "no-store",
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error("Health check failed")
        }

        const data = (await response.json()) as HealthResponse

        if (data.status !== "ok") {
          throw new Error("Health check returned an invalid status")
        }

        if (!controller.signal.aborted) {
          setLatency(Math.round(performance.now() - startedAt))
          setCheckedAt(data.timestamp ?? new Date().toISOString())
          setStatus("healthy")
        }
      } catch {
        if (!controller.signal.aborted) {
          setLatency(null)
          setStatus("unavailable")
        }
      }
    }

    void check()
  }, [])

  useEffect(() => {
    const initialCheck = window.setTimeout(refresh, 0)
    const interval = window.setInterval(refresh, 60_000)

    return () => {
      window.clearTimeout(initialCheck)
      window.clearInterval(interval)
      controllerRef.current?.abort()
    }
  }, [refresh])

  const value = useMemo<HealthContextValue>(
    () => ({ status, latency, checkedAt, refresh }),
    [status, latency, checkedAt, refresh],
  )

  return (
    <HealthContext.Provider value={value}>{children}</HealthContext.Provider>
  )
}

export function useHealth(): HealthContextValue {
  const context = useContext(HealthContext)

  if (!context) {
    throw new Error("useHealth must be used within HealthProvider")
  }

  return context
}
