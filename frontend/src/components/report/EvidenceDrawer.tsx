"use client";

import { ExternalLink, FileText, FlaskConical, Loader2, RotateCw } from "lucide-react";
import Image from "next/image";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { VerificationBadge } from "@/components/status/VerificationBadge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useEvidenceUrl } from "@/lib/api/queries";
import type { EvidenceDocument, SourceRef, VerificationStatus } from "@/lib/api/schemas";
import { formatDate, formatDateTime } from "@/lib/format";
import { useMediaQuery } from "@/lib/use-media-query";
import { cn } from "@/lib/utils";
import { CopyButton } from "./CopyButton";
import { isDemoSource } from "./report-utils";

export const VERIFICATION_EXPLANATIONS: Readonly<Record<VerificationStatus, string>> = {
  verified: "This record has been checked against the source's own documents and confirmed.",
  unverified:
    "This record came from the source but has not yet been checked against its documents, so treat it as a lead rather than a fact.",
  pending_review:
    "This record is waiting for a reviewer to check it against the source's documents.",
  disputed:
    "This record has been challenged and is under investigation, so do not rely on it on its own.",
};

const DOCUMENT_KINDS: Readonly<Record<EvidenceDocument["kind"], string>> = {
  photo: "Photo",
  auction_sheet: "Auction sheet",
  inspection_report: "Inspection report",
  invoice: "Invoice",
  certificate: "Certificate",
  other: "Document",
};

interface EvidenceState {
  source: SourceRef;
  documents: EvidenceDocument[] | undefined;
}

interface EvidenceContextValue {
  open(source: SourceRef, documents?: EvidenceDocument[]): void;
}

const EvidenceContext = createContext<EvidenceContextValue | null>(null);

export function useEvidence(): EvidenceContextValue {
  const value = useContext(EvidenceContext);
  if (!value) throw new Error("useEvidence must be used inside <EvidenceProvider>");
  return value;
}

/** Owns the single evidence drawer for a report; records open it through `useEvidence().open`. */
export function EvidenceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<EvidenceState | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  // The drawer is opened from many buttons rather than a single Radix trigger, so remember the
  // control that opened it and give focus back to it on close.
  const returnFocusTo = useRef<HTMLElement | null>(null);
  const open = useCallback((source: SourceRef, documents?: EvidenceDocument[]) => {
    returnFocusTo.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setState({ source, documents });
    setIsOpen(true);
  }, []);
  const value = useMemo(() => ({ open }), [open]);
  const restoreFocus = useCallback((event: Event) => {
    const target = returnFocusTo.current;
    returnFocusTo.current = null;
    if (target?.isConnected) {
      event.preventDefault();
      target.focus();
    }
  }, []);

  return (
    <EvidenceContext.Provider value={value}>
      {children}
      <EvidenceDrawer
        state={state}
        open={isOpen}
        onOpenChange={setIsOpen}
        onCloseAutoFocus={restoreFocus}
      />
    </EvidenceContext.Provider>
  );
}

function EvidenceDrawer({
  state,
  open,
  onOpenChange,
  onCloseAutoFocus,
}: {
  state: EvidenceState | null;
  open: boolean;
  onOpenChange(open: boolean): void;
  onCloseAutoFocus(event: Event): void;
}) {
  const isDesktop = useMediaQuery("(min-width: 768px)", true);
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={isDesktop ? "right" : "bottom"}
        onCloseAutoFocus={onCloseAutoFocus}
        className={cn(
          "gap-0 overflow-y-auto",
          isDesktop ? "w-full sm:max-w-md" : "max-h-[85dvh] rounded-t-xl",
        )}
      >
        {state && <EvidenceBody source={state.source} documents={state.documents} enabled={open} />}
      </SheetContent>
    </Sheet>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 py-3">
      <dt className="text-xs font-medium tracking-wide text-ink-600 uppercase">{label}</dt>
      <dd className="text-sm text-ink-900">{children}</dd>
    </div>
  );
}

function EvidenceBody({
  source,
  documents,
  enabled,
}: {
  source: SourceRef;
  documents: EvidenceDocument[] | undefined;
  enabled: boolean;
}) {
  const count = source.evidence_count;
  return (
    <>
      <SheetHeader className="border-b border-border px-5 pt-5 pr-12 pb-4">
        <SheetTitle className="text-lg font-semibold text-navy-900">Source record</SheetTitle>
        <SheetDescription className="text-ink-600">
          Where this record came from and how far it has been checked.
        </SheetDescription>
      </SheetHeader>

      <div className="flex flex-col gap-5 px-5 py-4">
        {isDemoSource(source) && (
          <p className="flex items-start gap-2 rounded-lg bg-demo-bg px-3 py-2 text-sm text-demo">
            <FlaskConical aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>
              This record comes from a DEMO source. It is fictional and exists only for
              demonstration.
            </span>
          </p>
        )}

        <dl className="divide-y divide-border">
          <Field label="Source organization">
            <span className="font-medium">{source.organization}</span>
          </Field>
          <Field label="Record date">
            <span className="tabular">{formatDate(source.record_date)}</span>
          </Field>
          <Field label="Retrieved">
            <span className="tabular">{formatDateTime(source.retrieved_at)}</span>
          </Field>
          <Field label="Verification status">
            <span className="flex flex-col gap-2">
              <VerificationBadge status={source.verification_status} size="sm" />
              <span className="text-ink-600">
                {VERIFICATION_EXPLANATIONS[source.verification_status]}
              </span>
            </span>
          </Field>
          <Field label="Evidence available">
            <span className="tabular">
              {count === 0 ? "No documents" : `${count} ${count === 1 ? "document" : "documents"}`}
            </span>
          </Field>
          <Field label="Source reference">
            <span className="flex items-center gap-1">
              <span className="min-w-0 font-mono text-sm break-all">{source.source_reference}</span>
              <CopyButton value={source.source_reference} label="Copy source reference" />
            </span>
          </Field>
          <Field label="Record ID · Provider ID">
            <span className="font-mono text-xs break-all text-ink-600">
              {source.source_record_id} · {source.provider_id}
            </span>
          </Field>
        </dl>

        <DocumentList documents={documents} evidenceCount={count} enabled={enabled} />
      </div>
    </>
  );
}

function DocumentRow({ doc, enabled }: { doc: EvidenceDocument; enabled: boolean }) {
  const evidenceUrl = useEvidenceUrl(doc.id, enabled);
  const href = evidenceUrl.data?.url;
  const failed = evidenceUrl.isError && !href;
  const actionClass = "h-10 shrink-0 px-3";

  return (
    <li className="flex flex-col gap-2 rounded-lg border border-border p-2">
      <div className="flex items-center gap-3">
        <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-canvas">
          {doc.thumbnail_url ? (
            <Image
              src={doc.thumbnail_url}
              alt=""
              width={64}
              height={64}
              unoptimized
              className="size-full object-cover"
            />
          ) : (
            <FileText aria-hidden="true" className="size-6 text-ink-400" />
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="text-sm font-medium text-ink-900">{doc.title}</p>
          <p className="text-xs text-ink-600">{DOCUMENT_KINDS[doc.kind]}</p>
        </div>
        {href ? (
          <Button asChild variant="outline" className={actionClass}>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open document: ${doc.title}`}
            >
              <ExternalLink aria-hidden="true" />
              <span className="hidden sm:inline">Open document</span>
            </a>
          </Button>
        ) : failed ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => void evidenceUrl.refetch()}
            disabled={evidenceUrl.isFetching}
            aria-label={`Retry loading document: ${doc.title}`}
            className={actionClass}
          >
            <RotateCw aria-hidden="true" />
            <span className="hidden sm:inline">Retry</span>
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            disabled
            aria-label={`Preparing document: ${doc.title}`}
            className={actionClass}
          >
            <Loader2 aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
            <span className="hidden sm:inline">Open document</span>
          </Button>
        )}
      </div>
      {failed && (
        <p role="alert" className="px-1 text-sm text-critical">
          We couldn&apos;t open this document. Check your connection and retry.
        </p>
      )}
    </li>
  );
}

function DocumentList({
  documents,
  evidenceCount,
  enabled,
}: {
  documents: EvidenceDocument[] | undefined;
  evidenceCount: number;
  enabled: boolean;
}) {
  if (!documents || documents.length === 0) {
    if (evidenceCount === 0) return null;
    return (
      <p className="text-sm text-ink-600">
        The source holds documents for this record, but they are not available to view online.
      </p>
    );
  }

  return (
    <section aria-labelledby="evidence-documents-heading" className="flex flex-col gap-3">
      <h3 id="evidence-documents-heading" className="text-sm font-semibold text-navy-900">
        Documents
      </h3>
      <ul className="flex flex-col gap-3">
        {documents.map((doc) => (
          <DocumentRow key={doc.id} doc={doc} enabled={enabled} />
        ))}
      </ul>
    </section>
  );
}
