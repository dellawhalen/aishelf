import { auth } from "@/auth";
import {
  hasAuthSessionCookie,
  isDevelopmentAuthBypassEnabled,
  isPublicDemoEnabled,
  isWorkspaceUserAllowed,
  PUBLIC_DEMO_USER_ID,
} from "@/lib/workspace-authorization";

export type WorkspaceUserAccess =
  | { authorized: true; userId: string; publicDemo: boolean }
  | { authorized: false; status: 401 | 403 | 503; message: string };

export async function getWorkspaceUserAccess(request?: Request): Promise<WorkspaceUserAccess> {
  if (isDevelopmentAuthBypassEnabled(process.env.NODE_ENV, process.env.AISHELF_TEST_AUTH_BYPASS)) {
    return { authorized: true, userId: "functional-test-user", publicDemo: false };
  }

  if (isPublicDemoEnabled(process.env.AISHELF_PUBLIC_DEMO)) {
    const shouldResolveSession = request
      ? hasAuthSessionCookie(request.headers.get("cookie"))
      : true;
    if (shouldResolveSession) {
      const session = await auth();
      const userId = session?.user?.id ?? null;
      if (userId && isWorkspaceUserAllowed(userId, process.env.AISHELF_ALLOWED_USER_IDS)) {
        return { authorized: true, userId, publicDemo: false };
      }
    }
    return { authorized: true, userId: PUBLIC_DEMO_USER_ID, publicDemo: true };
  }

  const allowedUserIds = process.env.AISHELF_ALLOWED_USER_IDS;
  if (!allowedUserIds?.trim()) {
    return { authorized: false, status: 503, message: "AIShelf workspace access is not configured." };
  }

  const session = await auth();
  const userId = session?.user?.id ?? null;
  if (!userId) {
    return { authorized: false, status: 401, message: "Sign in to access AIShelf." };
  }

  if (!isWorkspaceUserAllowed(userId, allowedUserIds)) {
    return { authorized: false, status: 403, message: "This account is not authorized to access this AIShelf workspace." };
  }

  return { authorized: true, userId, publicDemo: false };
}
