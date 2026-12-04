import { QRCodeSVG } from "qrcode.react";
import { siteUrl } from "@/lib/site";
import { cn } from "@/lib/utils";

/** Public page where anyone can confirm that AutoTrace issued a report. */
export const verificationUrl = (reportId: string) =>
  `${siteUrl()}/verify/${encodeURIComponent(reportId)}`;

/** QR code to the report's verification page, with the URL printed for readers without a scanner. */
export function ReportQrCode({ reportId, className }: { reportId: string; className?: string }) {
  const url = verificationUrl(reportId);
  return (
    <figure
      data-qr
      className={cn("flex w-fit max-w-full flex-col items-start gap-1.5 @xl:items-end", className)}
    >
      <QRCodeSVG
        value={url}
        size={96}
        level="M"
        marginSize={0}
        bgColor="#FFFFFF"
        fgColor="#0F172A"
        role="img"
        aria-label={`QR code linking to ${url}`}
      />
      <figcaption className="font-mono text-[0.625rem] leading-tight break-all text-ink-600">
        {url}
      </figcaption>
    </figure>
  );
}
