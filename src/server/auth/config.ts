import { drizzleAdapter } from "@better-auth/drizzle-adapter"
import { APIError, betterAuth } from "better-auth"
import { nextCookies } from "better-auth/next-js"
import { getDb } from "@/server/db/client"
import * as schema from "@/server/db/schema"
import { sendAuthEmail } from "./mailer"
import { isAccountActive } from "./policy"

const appUrl = process.env.APP_URL ?? "http://localhost:3000"
const productionAppUrl = process.env.PRODUCTION_APP_URL
const authSecret = process.env.AUTH_SECRET

if (!authSecret || authSecret.length < 32) {
  throw new Error("AUTH_SECRET must be configured with at least 32 characters.")
}

const trustedOrigins = [appUrl, productionAppUrl].filter(
  (origin): origin is string => Boolean(origin),
)

function getUserLocale(user: object) {
  return "locale" in user && user.locale === "en" ? "en" : "fa"
}

function isUserActive(user: object | null | undefined) {
  return isAccountActive(user)
}

export const auth = betterAuth({
  baseURL: appUrl,
  secret: authSecret,
  trustedOrigins,
  database: drizzleAdapter(getDb(), {
    provider: "pg",
    schema: {
      ...schema,
      user: schema.users,
      session: schema.sessions,
      account: schema.accounts,
      verification: schema.verifications,
    },
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: 12,
    maxPasswordLength: 128,
    resetPasswordTokenExpiresIn: 60 * 60,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      const locale = getUserLocale(user)
      await sendAuthEmail({
        to: user.email,
        subject:
          locale === "en"
            ? "Reset your Webiro password"
            : "بازنشانی گذرواژهٔ وبیرو",
        text:
          locale === "en"
            ? `Reset your password using this link:\n${url}\n\nIf you did not request this, ignore this email.`
            : `برای بازنشانی گذرواژه از این پیوند استفاده کنید:\n${url}\n\nاگر این درخواست را نداده‌اید، این ایمیل را نادیده بگیرید.`,
      })
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    expiresIn: 60 * 60,
    sendVerificationEmail: async ({ user, url }) => {
      const locale = getUserLocale(user)
      await sendAuthEmail({
        to: user.email,
        subject:
          locale === "en" ? "Verify your Webiro email" : "تأیید ایمیل وبیرو",
        text:
          locale === "en"
            ? `Verify your email using this link:\n${url}\n\nIf you did not create this account, ignore this email.`
            : `برای تأیید ایمیل خود از این پیوند استفاده کنید:\n${url}\n\nاگر این حساب را ایجاد نکرده‌اید، این ایمیل را نادیده بگیرید.`,
      })
    },
  },
  user: {
    additionalFields: {
      locale: {
        type: "string",
        defaultValue: "fa",
        input: false,
      },
      timezone: {
        type: "string",
        defaultValue: "Asia/Tehran",
        input: false,
      },
      displayName: {
        type: "string",
        required: false,
        input: false,
      },
      isActive: {
        type: "boolean",
        defaultValue: true,
        input: false,
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
    cookieCache: {
      enabled: true,
      maxAge: 60 * 5,
    },
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 30,
  },
  advanced: {
    useSecureCookies:
      process.env.APP_ENV === "production" || appUrl.startsWith("https://"),
  },
  databaseHooks: {
    session: {
      create: {
        before: async (session, context) => {
          const user = await context?.context.internalAdapter.findUserById(
            session.userId,
          )

          if (!isUserActive(user)) {
            throw new APIError("FORBIDDEN", {
              code: "ACCOUNT_DISABLED",
              message: "ACCOUNT_DISABLED",
            })
          }
        },
      },
    },
  },
  plugins: [nextCookies()],
})

export type Auth = typeof auth
