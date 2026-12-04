import type { Metadata } from "next";
import { SiteShell } from "@/components/layout/SiteShell";
import { SearchProgressView } from "@/components/search/SearchProgressView";

export const metadata: Metadata = {
  title: "Checking vehicle",
  robots: { index: false, follow: false },
};

export default async function SearchPage({ params }: { params: Promise<{ searchId: string }> }) {
  const { searchId } = await params;
  return (
    <SiteShell>
      <SearchProgressView searchId={searchId} />
    </SiteShell>
  );
}
