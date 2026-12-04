"use client";

import { FileText } from "lucide-react";
import Image from "next/image";
import type { EvidenceDocument, SourceRef } from "@/lib/api/schemas";
import { cn } from "@/lib/utils";
import { useEvidence } from "./EvidenceDrawer";

export interface EvidenceThumbnailsProps {
  source: SourceRef;
  documents: EvidenceDocument[];
  /** What the record is, e.g. "the 3 Sep 2022 front collision record"; names the list. */
  context: string;
  className?: string;
}

/** Document previews on a record; each opens the evidence drawer for the record with its documents. */
export function EvidenceThumbnails({
  source,
  documents,
  context,
  className,
}: EvidenceThumbnailsProps) {
  const { open } = useEvidence();
  if (documents.length === 0) return null;
  return (
    <ul aria-label={`Documents for ${context}`} className={cn("flex flex-wrap gap-2", className)}>
      {documents.map((doc) => (
        <li key={doc.id}>
          <button
            type="button"
            onClick={() => open(source, documents)}
            // The drawer lists all of the record's documents, so the name says so.
            aria-label={`View documents, including ${doc.title}`}
            title={doc.title}
            className="group flex size-16 items-center justify-center overflow-hidden rounded-lg border border-border bg-canvas transition-colors duration-150 hover:border-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            {doc.thumbnail_url ? (
              <Image
                src={doc.thumbnail_url}
                alt=""
                width={64}
                height={64}
                unoptimized
                className="size-full object-cover transition-opacity duration-150 group-hover:opacity-90"
              />
            ) : (
              <FileText aria-hidden="true" className="size-6 text-ink-400" />
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}
