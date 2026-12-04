import type { Metadata } from "next";
import { DemoBanner } from "@/components/layout/DemoBanner";
import {
  VerificationError,
  VerificationNotFound,
  VerificationResult,
} from "@/components/report/VerificationResult";
import { ApiError, apiFetch } from "@/lib/api/client";
import {
  VerificationResultSchema,
  type VerificationResult as Verification,
} from "@/lib/api/schemas";

type Props = { params: Promise<{ reportId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { reportId } = await params;
  return {
    title: `Verify report ${reportId}`,
    robots: { index: false, follow: false },
  };
}

type Lookup = { kind: "found"; result: Verification } | { kind: "not_found" } | { kind: "error" };

async function lookup(reportId: string): Promise<Lookup> {
  try {
    const result = await apiFetch(
      `/verify/${encodeURIComponent(reportId)}`,
      VerificationResultSchema,
      {
        cache: "no-store",
      },
    );
    return { kind: "found", result };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return { kind: "not_found" };
    return { kind: "error" };
  }
}

/**
 * Public check behind the QR code on a printed report. Rendered on the server so it works from any
 * phone camera, without JavaScript, and can be shared as a plain link.
 */
export default async function VerifyPage({ params }: Props) {
  const { reportId } = await params;
  const found = await lookup(reportId);
  if (found.kind === "not_found") return <VerificationNotFound reportId={reportId} />;
  if (found.kind === "error") return <VerificationError reportId={reportId} />;
  return (
    <>
      {found.result.is_demo && <DemoBanner />}
      <VerificationResult result={found.result} />
    </>
  );
}
