import { cn } from "@/lib/utils";

/**
 * Neutral side-profile drawing used in place of a vehicle photo. It depicts no specific vehicle,
 * so it is always captioned "Illustration".
 */
export function VehicleSilhouette({ className }: { className?: string }) {
  return (
    <figure className={cn("flex flex-col items-center gap-1", className)}>
      <svg
        viewBox="0 0 240 96"
        role="img"
        aria-label="Vehicle illustration, not a photo of this vehicle"
        className="h-auto w-full text-ink-400"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Body */}
        <path d="M14 66 V56 Q14 50 22 48 L58 42 L86 22 Q90 19 96 19 H154 Q162 19 168 24 L190 42 L214 46 Q226 48 226 58 V66" />
        {/* Sills between the wheels */}
        <path d="M14 66 H40 M80 66 H162 M202 66 H226" />
        {/* Wheel arches */}
        <path d="M40 66 A20 20 0 0 1 80 66 M162 66 A20 20 0 0 1 202 66" />
        {/* Windows */}
        <path
          d="M70 42 L92 26 H122 V42 Z M130 26 H156 Q160 26 163 29 L176 42 H130 Z"
          strokeWidth="2"
        />
        {/* Wheels */}
        <circle cx="60" cy="68" r="14" />
        <circle cx="60" cy="68" r="5" />
        <circle cx="182" cy="68" r="14" />
        <circle cx="182" cy="68" r="5" />
        {/* Ground */}
        <path d="M6 84 H234" strokeWidth="1.5" strokeDasharray="2 6" />
      </svg>
      <figcaption className="text-[10px] font-medium tracking-wider text-ink-600 uppercase sm:text-xs">
        Illustration
      </figcaption>
    </figure>
  );
}
