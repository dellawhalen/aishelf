import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getWorkspaceUserAccess } from "@/lib/workspace-auth";
import { getRequestedBrandId, isPublicDemoEnabled } from "@/lib/workspace-authorization";

export const LOCAL_ORGANIZATION_ID = "local-org";
export const LOCAL_BRAND_ID = "local-brand";
export const NAMED_COLLECTIVE_BRAND_ID = "named-collective-demo";

export async function ensureLocalWorkspace() {
  await prisma.organization.upsert({
    where: { id: LOCAL_ORGANIZATION_ID },
    update: {},
    create: {
      id: LOCAL_ORGANIZATION_ID,
      name: "AIShelf Local Workspace",
      brands: {
        create: { id: LOCAL_BRAND_ID, name: "Your brand" },
      },
    },
  });
  await prisma.brand.upsert({
    where: { id: LOCAL_BRAND_ID },
    update: {},
    create: {
      id: LOCAL_BRAND_ID,
      organizationId: LOCAL_ORGANIZATION_ID,
      name: "Your brand",
    },
  });
  if (!isPublicDemoEnabled(process.env.AISHELF_PUBLIC_DEMO)) return null;

  const existingBrand = await prisma.brand.findFirst({
    where: {
      organizationId: LOCAL_ORGANIZATION_ID,
      name: { equals: "NAMED COLLECTIVE", mode: "insensitive" },
    },
    select: { id: true },
  });
  if (existingBrand) return existingBrand.id;

  const demoBrand = await prisma.brand.upsert({
    where: { id: NAMED_COLLECTIVE_BRAND_ID },
    update: {},
    create: {
      id: NAMED_COLLECTIVE_BRAND_ID,
      organizationId: LOCAL_ORGANIZATION_ID,
      name: "NAMED COLLECTIVE",
    },
    select: { id: true, organizationId: true, name: true },
  });
  if (
    demoBrand.organizationId !== LOCAL_ORGANIZATION_ID ||
    demoBrand.name.toLocaleLowerCase() !== "named collective"
  ) {
    throw new Error("The reserved NAMED COLLECTIVE demo brand ID is already in use.");
  }
  return demoBrand.id;
}

export async function getWorkspaceBrandAccess(request: Request) {
  const access = await getWorkspaceUserAccess(request);
  if (!access.authorized) {
    return {
      authorized: false as const,
      response: NextResponse.json({ error: access.message }, { status: access.status }),
    };
  }

  const namedCollectiveBrandId = await ensureLocalWorkspace();
  const requestedBrandId = getRequestedBrandId(
    request.headers.get("x-aishelf-brand-id"),
    access.publicDemo,
    namedCollectiveBrandId ?? NAMED_COLLECTIVE_BRAND_ID,
    LOCAL_BRAND_ID,
  );
  let brand = await prisma.brand.findFirst({
    where: { id: requestedBrandId, organizationId: LOCAL_ORGANIZATION_ID },
    select: { id: true },
  });
  if (!brand && !access.publicDemo) {
    brand = await prisma.brand.findFirst({
      where: { organizationId: LOCAL_ORGANIZATION_ID },
      orderBy: { createdAt: "asc" },
      select: { id: true },
    });
  }
  if (!brand) {
    return {
      authorized: false as const,
      response: NextResponse.json({ error: "The local workspace brand could not be found." }, { status: 404 }),
    };
  }
  return {
    authorized: true as const,
    brandId: brand.id,
    userId: access.userId,
    publicDemo: access.publicDemo,
  };
}
