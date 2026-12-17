import type { Category, EventFilters, GatherEvent, NgState } from "./types";

const BASE = import.meta.env.VITE_API_URL ?? "";

async function get<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { signal });
  if (!res.ok) {
    let detail = res.statusText;
    try {
      detail = (await res.json()).detail ?? detail;
    } catch {
      /* not JSON */
    }
    throw new Error(typeof detail === "string" ? detail : "Request failed");
  }
  return res.json() as Promise<T>;
}

// Categories (and their photos) rarely change, so fetch them once per page load
let categoriesPromise: Promise<Category[]> | null = null;

export const api = {
  categories: () => {
    categoriesPromise ??= get<Category[]>("/api/categories").catch((e) => {
      categoriesPromise = null; // allow a retry next time
      throw e;
    });
    return categoriesPromise;
  },
  states: () => get<NgState[]>("/api/states"),
  locate: (lat: number, lng: number) =>
    get<{ state: string; city: string }>(`/api/locate?lat=${lat}&lng=${lng}`),
  stats: () =>
    get<{ upcoming_events: number; by_category: Record<string, number>; by_state: Record<string, number>; last_refresh: string | null }>(
      "/api/stats",
    ),
  event: (id: string | number) => get<GatherEvent>(`/api/events/${id}`),

  events: (f: EventFilters, signal?: AbortSignal) => {
    const p = new URLSearchParams();
    if (f.location.kind === "coords") {
      p.set("lat", f.location.lat.toFixed(5));
      p.set("lng", f.location.lng.toFixed(5));
      p.set("radius_km", String(f.radiusKm));
    } else {
      p.set("state", f.location.state);
    }
    if (f.category) p.set("category", f.category);
    if (f.when !== "any") p.set("when", f.when);
    if (f.q.trim()) p.set("q", f.q.trim());
    return get<{ count: number; events: GatherEvent[] }>(`/api/events?${p}`, signal);
  },
};
