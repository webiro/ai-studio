"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { CircleCheckIcon } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { authClient } from "@/lib/auth/client"
import type { Dictionary } from "@/i18n"
import type { Locale } from "@/i18n/config"
import { cn } from "@/lib/utils"

type AuthMode = "sign-in" | "sign-up" | "forgot-password" | "reset-password"
type AuthErrorKey =
  | "invalidCredentials"
  | "emailNotVerified"
  | "accountDisabled"
  | "genericError"
  | "passwordMismatch"
  | "passwordTooShort"
  | "invalidToken"

type AuthFormProps = {
  mode: AuthMode
  locale: Locale
  dictionary: Dictionary
  token?: string
  verified?: boolean
  redirectTo?: string
}

const inputClassName =
  "border-input bg-background text-foreground h-10 w-full rounded-lg border px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"

export function AuthForm({
  mode,
  locale,
  dictionary,
  token,
  verified = false,
  redirectTo,
}: AuthFormProps) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [errorKey, setErrorKey] = useState<AuthErrorKey | null>(null)
  const [success, setSuccess] = useState<
    "verification" | "reset-sent" | "reset-success" | null
  >(null)
  const [email, setEmail] = useState("")

  const copy = dictionary.auth
  const signInHref = `/${locale}/sign-in`
  const signUpHref = `/${locale}/sign-up`
  const workspaceHref = `/${locale}/workspace`

  const titles: Record<AuthMode, string> = {
    "sign-in": copy.signInTitle,
    "sign-up": copy.signUpTitle,
    "forgot-password": copy.forgotTitle,
    "reset-password": copy.resetTitle,
  }

  const descriptions: Record<AuthMode, string> = {
    "sign-in": copy.signInDescription,
    "sign-up": copy.signUpDescription,
    "forgot-password": copy.forgotDescription,
    "reset-password": copy.resetDescription,
  }

  function resolveError(error: unknown): AuthErrorKey {
    if (typeof error === "object" && error !== null) {
      const code = "code" in error ? String(error.code) : ""
      const message = "message" in error ? String(error.message) : ""
      const value = `${code} ${message}`.toUpperCase()

      if (value.includes("EMAIL_NOT_VERIFIED")) return "emailNotVerified"
      if (value.includes("ACCOUNT_DISABLED")) return "accountDisabled"
      if (value.includes("INVALID_TOKEN")) return "invalidToken"
      if (
        value.includes("INVALID_EMAIL_OR_PASSWORD") ||
        value.includes("INVALID_EMAIL") ||
        value.includes("INVALID_PASSWORD")
      ) {
        return "invalidCredentials"
      }
    }

    return "genericError"
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorKey(null)

    const formData = new FormData(event.currentTarget)
    const emailValue = String(formData.get("email") ?? "").trim()
    const password = String(formData.get("password") ?? "")
    const confirmPassword = String(formData.get("confirmPassword") ?? "")

    if (mode === "reset-password") {
      if (!token) {
        setErrorKey("invalidToken")
        return
      }

      if (password.length < 12) {
        setErrorKey("passwordTooShort")
        return
      }

      if (password !== confirmPassword) {
        setErrorKey("passwordMismatch")
        return
      }
    }

    setPending(true)

    try {
      if (mode === "sign-in") {
        const result = await authClient.signIn.email({
          email: emailValue,
          password,
          callbackURL: redirectTo ?? workspaceHref,
        })

        if (result.error) {
          setErrorKey(resolveError(result.error))
          return
        }

        router.replace(redirectTo ?? workspaceHref)
        router.refresh()
        return
      }

      if (mode === "sign-up") {
        if (password.length < 12) {
          setErrorKey("passwordTooShort")
          return
        }

        const result = await authClient.signUp.email({
          name: String(formData.get("name") ?? "").trim(),
          email: emailValue,
          password,
          callbackURL: `${signInHref}?verified=1`,
        })

        if (result.error) {
          setErrorKey(resolveError(result.error))
          return
        }

        setEmail(emailValue)
        setSuccess("verification")
        return
      }

      if (mode === "forgot-password") {
        const result = await authClient.requestPasswordReset({
          email: emailValue,
          redirectTo: `/${locale}/reset-password`,
        })

        if (result.error) {
          setErrorKey(resolveError(result.error))
          return
        }

        setEmail(emailValue)
        setSuccess("reset-sent")
        return
      }

      const result = await authClient.resetPassword({
        newPassword: password,
        token,
      })

      if (result.error) {
        setErrorKey(resolveError(result.error))
        return
      }

      setSuccess("reset-success")
    } catch {
      setErrorKey("genericError")
    } finally {
      setPending(false)
    }
  }

  async function resendVerification() {
    setPending(true)
    setErrorKey(null)

    try {
      const result = await authClient.sendVerificationEmail({
        email,
        callbackURL: `${signInHref}?verified=1`,
      })

      if (result.error) {
        setErrorKey(resolveError(result.error))
      }
    } catch {
      setErrorKey("genericError")
    } finally {
      setPending(false)
    }
  }

  if (success) {
    const successCopy = {
      verification: {
        title: copy.verificationTitle,
        description: copy.verificationDescription,
      },
      "reset-sent": {
        title: copy.resetSentTitle,
        description: copy.resetSentDescription,
      },
      "reset-success": {
        title: copy.resetSuccessTitle,
        description: copy.resetSuccessDescription,
      },
    }[success]

    return (
      <Card>
        <CardHeader>
          <CircleCheckIcon className="text-success mb-2 size-8" />
          <CardTitle>{successCopy.title}</CardTitle>
          <CardDescription>{successCopy.description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {errorKey ? (
            <p role="alert" className="text-destructive text-sm">
              {copy[errorKey]}
            </p>
          ) : null}
          {success === "verification" ? (
            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={pending}
              onClick={resendVerification}
            >
              {pending ? dictionary.common.loading : copy.resendVerification}
            </Button>
          ) : null}
          <Link href={signInHref} className={cn(buttonVariants(), "w-full")}>
            {copy.backToSignIn}
          </Link>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{titles[mode]}</CardTitle>
        <CardDescription>{descriptions[mode]}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {mode === "sign-in" && verified ? (
          <div
            role="status"
            className="border-success/30 bg-success/10 text-success flex items-start gap-2 rounded-lg border p-3 text-sm"
          >
            <CircleCheckIcon className="mt-0.5 size-4 shrink-0" />
            <div>
              <p className="font-medium">{copy.verifiedTitle}</p>
              <p>{copy.verifiedDescription}</p>
            </div>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {mode === "sign-up" ? (
            <div className="space-y-2">
              <label htmlFor="name" className="text-sm font-medium">
                {copy.name}
              </label>
              <input
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                required
                maxLength={120}
                className={inputClassName}
              />
            </div>
          ) : null}

          {mode !== "reset-password" ? (
            <div className="space-y-2">
              <label htmlFor="email" className="text-sm font-medium">
                {copy.email}
              </label>
              <input
                id="email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                required
                maxLength={254}
                dir="ltr"
                className={inputClassName}
              />
            </div>
          ) : null}

          {mode !== "forgot-password" ? (
            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-medium">
                {mode === "reset-password" ? copy.newPassword : copy.password}
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete={
                  mode === "sign-in" ? "current-password" : "new-password"
                }
                required
                minLength={mode === "sign-in" ? undefined : 12}
                maxLength={128}
                dir="ltr"
                aria-invalid={Boolean(errorKey)}
                className={cn(inputClassName, errorKey && "border-destructive")}
              />
            </div>
          ) : null}

          {mode === "sign-up" || mode === "reset-password" ? (
            <div className="space-y-2">
              <label htmlFor="confirmPassword" className="text-sm font-medium">
                {copy.confirmPassword}
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={128}
                dir="ltr"
                className={inputClassName}
              />
            </div>
          ) : null}

          {errorKey ? (
            <p role="alert" className="text-destructive text-sm">
              {copy[errorKey]}
            </p>
          ) : null}

          <Button type="submit" className="w-full" disabled={pending}>
            {pending
              ? dictionary.common.loading
              : mode === "sign-in"
                ? copy.signIn
                : mode === "sign-up"
                  ? copy.signUp
                  : mode === "forgot-password"
                    ? copy.sendResetLink
                    : copy.resetPassword}
          </Button>
        </form>

        <div className="text-muted-foreground space-y-2 text-center text-sm">
          {mode === "sign-in" ? (
            <>
              <p>
                <Link
                  href={`/${locale}/forgot-password`}
                  className="text-foreground hover:text-primary underline-offset-4 hover:underline"
                >
                  {copy.forgotPassword}
                </Link>
              </p>
              <p>
                {copy.noAccount}{" "}
                <Link
                  href={signUpHref}
                  className="text-primary font-medium underline-offset-4 hover:underline"
                >
                  {copy.signUp}
                </Link>
              </p>
            </>
          ) : null}

          {mode === "sign-up" ? (
            <p>
              {copy.haveAccount}{" "}
              <Link
                href={signInHref}
                className="text-primary font-medium underline-offset-4 hover:underline"
              >
                {copy.signIn}
              </Link>
            </p>
          ) : null}

          {mode === "forgot-password" || mode === "reset-password" ? (
            <p>
              <Link
                href={signInHref}
                className="text-primary font-medium underline-offset-4 hover:underline"
              >
                {copy.backToSignIn}
              </Link>
            </p>
          ) : null}
        </div>

        <p className="text-muted-foreground flex items-center justify-center gap-2 border-t pt-4 text-xs">
          <span className="bg-success size-1.5 rounded-full" />
          {copy.secureSession}
        </p>
      </CardContent>
    </Card>
  )
}
