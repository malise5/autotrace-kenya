import { AlertTriangle, Clock, ShieldAlert, ShieldCheck, type LucideIcon } from "lucide-react";
import type { VerificationStatus } from "@/lib/api/schemas";
import { cn } from "@/lib/utils";

const CONFIG: Record<VerificationStatus, { label: string; Icon: LucideIcon; tone: string }> = {
  verified: { label: "Verified", Icon: ShieldCheck, tone: "bg-verified-bg text-verified" },
  unverified: { label: "Unverified", Icon: ShieldAlert, tone: "bg-neutral-bg text-neutral" },
  pending_review: { label: "Pending review", Icon: Clock, tone: "bg-warning-bg text-warning" },
  disputed: { label: "Disputed", Icon: AlertTriangle, tone: "bg-critical-bg text-critical" },
};

const SIZES = {
  sm: "h-6 gap-1 px-2 text-xs [&>svg]:size-3.5",
  md: "h-8 gap-1.5 px-3 text-sm [&>svg]:size-4",
} as const;

export function VerificationBadge({
  status,
  size = "md",
}: {
  status: VerificationStatus;
  size?: keyof typeof SIZES;
}) {
  const { label, Icon, tone } = CONFIG[status];
  return (
    <span
      className={cn(
        "inline-flex w-fit shrink-0 items-center rounded-lg font-medium whitespace-nowrap",
        SIZES[size],
        tone,
      )}
    >
      <Icon aria-hidden="true" />
      {label}
    </span>
  );
}
