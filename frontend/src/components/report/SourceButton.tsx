"use client";

import { FileSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { EvidenceDocument, SourceRef } from "@/lib/api/schemas";
import { cn } from "@/lib/utils";
import { useEvidence } from "./EvidenceDrawer";

export interface SourceButtonProps {
  source: SourceRef;
  documents?: EvidenceDocument[];
  /**
   * What the record is, e.g. "the 30 Jan 2023 mileage reading". Gives each button in a list a
   * distinct accessible name; without it the name falls back to the source organization.
   */
  context?: string;
  className?: string;
}

/** Small "Source" affordance on a record; opens the evidence drawer for its `SourceRef`. */
export function SourceButton({ source, documents, context, className }: SourceButtonProps) {
  const { open } = useEvidence();
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => open(source, documents)}
      aria-label={context ? `View source for ${context}` : `Source: ${source.organization}`}
      className={cn("h-8 gap-1.5 px-2.5 text-xs text-ink-900", className)}
    >
      <FileSearch aria-hidden="true" />
      Source
    </Button>
  );
}
