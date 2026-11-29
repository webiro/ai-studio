"use client"

import { useSyncExternalStore } from "react"
import { useTheme } from "next-themes"
import { CheckIcon, MonitorIcon, MoonIcon, SunIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { Dictionary } from "@/i18n"

const themeOptions = [
  { value: "light", icon: SunIcon, key: "light" },
  { value: "dark", icon: MoonIcon, key: "dark" },
  { value: "system", icon: MonitorIcon, key: "system" },
] as const

const subscribe = () => () => {}
const getSnapshot = () => true
const getServerSnapshot = () => false

export function ThemeToggle({ dictionary }: { dictionary: Dictionary }) {
  const { theme, setTheme } = useTheme()
  const mounted = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  )

  const ActiveIcon = mounted
    ? (themeOptions.find((option) => option.value === theme)?.icon ??
      MonitorIcon)
    : MonitorIcon

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={dictionary.common.theme}
            title={dictionary.common.theme}
          />
        }
      >
        <ActiveIcon className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        {themeOptions.map((option) => {
          const Icon = option.icon
          const selected = mounted && theme === option.value

          return (
            <DropdownMenuItem
              key={option.value}
              onClick={() => setTheme(option.value)}
            >
              <Icon className="size-4" />
              <span>{dictionary.common[option.key]}</span>
              {selected ? <CheckIcon className="ms-auto size-4" /> : null}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
