export const PUBLIC_DEMO_USER_ID = "public-demo-visitor";

export function isPublicDemoEnabled(value: string | undefined) {
  return value === "1";
}

export function hasAuthSessionCookie(cookieHeader: string | null | undefined) {
  return Boolean(cookieHeader?.split(";").some((cookie) =>
    /^(?:__Secure-)?authjs\.session-token(?:\.\d+)?=/.test(cookie.trim())
  ));
}

export function isDevelopmentAuthBypassEnabled(nodeEnvironment: string | undefined, bypassValue: string | undefined) {
  return nodeEnvironment === "development" && bypassValue === "1";
}

export function getRequestedBrandId(
  requestedBrandId: string | null | undefined,
  publicDemo: boolean,
  publicBrandId: string,
  defaultBrandId: string,
) {
  if (publicDemo) return publicBrandId;
  return requestedBrandId?.trim() || defaultBrandId;
}

export function isWorkspaceUserAllowed(userId: string | null, allowedUserIds: string | undefined) {
  if (!userId || !allowedUserIds?.trim()) return false;
  return allowedUserIds.split(",").some((allowedId) => allowedId.trim() === userId);
}

export function isAllowedGithubAccount(
  provider: string | null | undefined,
  accountId: string | null | undefined,
  allowedUserIds: string | undefined,
) {
  return provider === "github"
    && Boolean(accountId && /^\d+$/.test(accountId))
    && isWorkspaceUserAllowed(accountId ?? null, allowedUserIds);
}
