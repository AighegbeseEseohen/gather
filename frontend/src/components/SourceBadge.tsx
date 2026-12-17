import type { GatherEvent } from "../types";

export function SourceBadge({ event }: { event: GatherEvent }) {
  if (event.verified) return <span className="badge badge-verified">Verified</span>;
  if (event.source === "seed") return <span className="badge badge-sample">Sample</span>;
  return (
    <span className="badge badge-ai" title="Found on the web by Gather's AI. Confirm details with the organizer.">
      AI-found
    </span>
  );
}
