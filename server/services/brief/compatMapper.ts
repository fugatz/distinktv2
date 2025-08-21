import { ExtractedField } from '@shared/schema';

type EF<T> = ExtractedField<T>;

export function foldStructuredIntoLegacy(fields: any): any {
  const out = { ...fields };

  // 1) Budget: keep old fields working, ensure nullable handling
  if (out.budget) {
    if (out.budget.min === undefined) out.budget.min = null;
    if (out.budget.max === undefined) out.budget.max = null;
  }

  // 2) Timeline: preserve your existing text timeline, but if we have milestones
  if (out.timelineMilestones?.value?.length && !out.timeline?.value) {
    const lines = out.timelineMilestones.value
      .map((m: {name:string; date:string|null}) => `${m.name}${m.date ? ` – ${m.date}` : ""}`);
    out.timeline = ensureEF(lines.join(" | "), out.timelineMilestones);
  }

  // 3) Deliverables: preserve string list for legacy UI
  if (!out.deliverables?.value?.length && out.deliverablesStructured?.value?.length) {
    const strs = out.deliverablesStructured.value.map((d: any) => {
      const parts = [];
      if (d.count != null) parts.push(`${d.count} x`);
      if (d.duration) parts.push(d.duration);
      const label = d.notes || d.type || "deliverable";
      parts.push(label);
      if (d.channel) parts.push(d.channel);
      return parts.join(" ").replace(/\s+/g, " ").trim();
    });
    out.deliverables = ensureEF(strs, out.deliverablesStructured);
  }

  // 4) Location: if structured exists, also seed legacy single location if missing
  if (out.locations?.value?.length && !out.location?.value) {
    out.location = ensureEF(out.locations.value.join(", "), out.locations);
  }

  // 5) Creative direction: seed legacy text if we only have arrays
  if (!out.creativeDirection?.value && out.creativeTone?.value?.length) {
    out.creativeDirection = ensureEF(out.creativeTone.value.join(", "), out.creativeTone);
  }

  return out;
}

function ensureEF<T>(value: T, from?: EF<any>): EF<T> {
  return {
    value,
    confidence: from?.confidence ?? "medium",
    confidenceScore: from?.confidenceScore ?? 0.6,
    evidence: from?.evidence
  };
}

// Helper function to convert duration seconds to human readable format
export function toSeconds(duration: string): number {
  if (!duration) return 0;
  
  // Handle formats like ":15", "1:30", "30s", etc
  if (duration.includes(':')) {
    const parts = duration.split(':').map(p => parseInt(p.replace(/[^\d]/g, '')) || 0);
    if (parts.length === 2) {
      return parts[0] * 60 + parts[1]; // minutes:seconds
    }
  }
  
  // Handle "30s", "90sec" formats
  const numMatch = duration.match(/(\d+)/);
  return numMatch ? parseInt(numMatch[1]) : 0;
}