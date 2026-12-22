import { FamilyShell } from "@/components/family-shell";
import { getFamilyArchive } from "@/lib/archive";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const archive = await getFamilyArchive();
  return <FamilyShell initialArchive={archive} />;
}
