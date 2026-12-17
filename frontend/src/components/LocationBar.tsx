import type { NgState, SearchLocation } from "../types";

interface Props {
  location: SearchLocation;
  states: NgState[];
  radiusKm: number;
  status: "idle" | "locating" | "denied" | "unavailable";
  onUseMyLocation: () => void;
  onPickState: (state: string) => void;
  onRadius: (km: number) => void;
}

const RADII = [5, 10, 25, 50, 100];

export function LocationBar({ location, states, radiusKm, status, onUseMyLocation, onPickState, onRadius }: Props) {
  const nearMe = location.kind === "coords";

  return (
    <div className="locbar">
      <button
        type="button"
        className={nearMe ? "loc-btn active" : "loc-btn"}
        onClick={onUseMyLocation}
        disabled={status === "locating"}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
        </svg>
        {status === "locating" ? "Finding you…" : nearMe ? `Near ${location.label}` : "Use my location"}
      </button>

      {nearMe && (
        <label className="loc-field">
          <span>Within</span>
          <select value={radiusKm} onChange={(e) => onRadius(Number(e.target.value))}>
            {RADII.map((r) => (
              <option key={r} value={r}>
                {r} km
              </option>
            ))}
          </select>
        </label>
      )}

      <span className="loc-or">or</span>

      <label className="loc-field">
        <span>State</span>
        <select
          value={location.kind === "state" ? location.state : ""}
          onChange={(e) => e.target.value && onPickState(e.target.value)}
        >
          {nearMe && <option value="">Pick a state</option>}
          {states.map((s) => (
            <option key={s.name} value={s.name}>
              {s.name === "FCT" ? "FCT (Abuja)" : s.name}
            </option>
          ))}
        </select>
      </label>

      {status === "denied" && (
        <p className="loc-note">Location is blocked in your browser, so pick a state instead.</p>
      )}
      {status === "unavailable" && <p className="loc-note">Couldn't get your location. Pick a state instead.</p>}
    </div>
  );
}
