export function isAccountActive(
  user: { isActive?: unknown } | null | undefined,
) {
  return user?.isActive === true
}
