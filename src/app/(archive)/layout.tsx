import type { ReactNode } from "react";

import { FamilyShell } from "@/components/family-shell";
import { getFamilyArchive } from "@/lib/archive";

export const dynamic = "force-dynamic";

export default async function ArchiveLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const archive = await getFamilyArchive();
  return (
    <>
      <FamilyShell initialArchive={archive} />
      {children}
    </>
  );
}
