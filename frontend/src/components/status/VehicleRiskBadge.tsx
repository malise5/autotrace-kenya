import {
  AlertTriangle,
  HelpCircle,
  OctagonAlert,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import type { FullReport } from "@/lib/api/schemas";
import { cn } from "@/lib/utils";

type RiskLevel = FullReport["risk"]["level"];

const CONFIG: Record<RiskLevel, { label: string; Icon: LucideIcon; tone: string }> = {
  low: { label: "Low risk", Icon: ShieldCheck, tone: "bg-verified-bg text-verified" },
  medium: { label: "Medium risk", Icon: AlertTriangle, tone: "bg-warning-bg text-warning" },
  high: { label: "High risk", Icon: OctagonAlert, tone: "bg-critical-bg text-critical" },
  insufficient_data: {
    label: "Insufficient data",
    Icon: HelpCircle,
    tone: "bg-neutral-bg text-neutral",
  },
};

const SIZES = {
  sm: "h-6 gap-1 px-2 text-xs [&>svg]:size-3.5",
  lg: "h-10 gap-2 px-4 text-base font-semibold [&>svg]:size-5",
} as const;

export function VehicleRiskBadge({
  level,
  size = "sm",
}: {
  level: RiskLevel;
  size?: keyof typeof SIZES;
}) {
  const { label, Icon, tone } = CONFIG[level];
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
