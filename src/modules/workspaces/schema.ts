import { z } from "zod"

export const createWorkspaceSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .optional(),
  locale: z.enum(["fa", "en"]).default("fa"),
})

export const inviteMemberSchema = z.object({
  email: z
    .string()
    .trim()
    .email()
    .max(254)
    .transform((value) => value.toLowerCase()),
  role: z.enum(["admin", "member", "viewer"]),
})

export const updateMemberSchema = z.object({
  role: z.enum(["admin", "member", "viewer"]),
  status: z.enum(["active", "suspended"]),
})

export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>
export type InviteMemberInput = z.infer<typeof inviteMemberSchema>
export type UpdateMemberInput = z.infer<typeof updateMemberSchema>
