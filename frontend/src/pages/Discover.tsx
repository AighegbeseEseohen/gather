import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api";
import { Chips } from "../components/Chips";
import { EventCard } from "../components/EventCard";
import { LocationBar } from "../components/LocationBar";
import { useSearchLocation } from "../hooks/useSearchLocation";
import { NG_STATES } from "../states";
import type { Category, GatherEvent, When } from "../types";

const WHEN_OPTIONS: { value: When; label: string }[] = [
  { value: "any", label: "Anytime" },
  { value: "today", label: "Today" },
  { value: "weekend", label: "This weekend" },
  { value: "week", label: "Next 7 days" },
  { value: "month", label: "Next 30 days" },
];

const WHENS: When[] = ["any", "today", "weekend", "week", "month"];

/**
 * The search page. Filters live in the URL (/discover?category=music&state=Lagos&when=weekend)
 * so landing-page links open it pre-filtered and searches can be shared.
 */
export function Discover() {
  const [params, setParams] = useSearchParams();
  const { location, setLocation, useMyLocation, status, ready } = useSearchLocation({
    initialState: params.get("state"),
    askNow: params.get("near") === "1",
  });
  const [categories, setCategories] = useState<Category[]>([]);
  const [category, setCategory] = useState<string>(params.get("category") ?? "all");
  const [when, setWhen] = useState<When>(WHENS.find((w) => w === params.get("when")) ?? "any");
  const [radiusKm, setRadiusKm] = useState(Number(params.get("radius")) || 25);
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [debouncedQuery, setDebouncedQuery] = useState(query);

  // Keep the URL in sync with the filters (but not while we're still finding the
  // user's location, or we'd overwrite ?near=1 with the old state)
  useEffect(() => {
    if (!ready || status === "locating") return;
    const next = new URLSearchParams();
    if (category !== "all") next.set("category", category);
    if (when !== "any") next.set("when", when);
    if (debouncedQuery.trim()) next.set("q", debouncedQuery.trim());
    if (location.kind === "state") next.set("state", location.state);
    else {
      next.set("near", "1");
      if (radiusKm !== 25) next.set("radius", String(radiusKm));
    }
    if (next.toString() !== params.toString()) setParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, status, category, when, debouncedQuery, location, radiusKm]);

  // The URL can also change while this page is open (e.g. clicking "Near me" or a
  // footer link while already on Discover). Apply those changes to the filters.
  const firstParamsRun = useRef(true);
  useEffect(() => {
    if (firstParamsRun.current) {
      firstParamsRun.current = false; // initial values were already read above
      return;
    }
    const c = params.get("category") ?? "all";
    if (c !== category) setCategory(c);
    const w = WHENS.find((x) => x === params.get("when")) ?? "any";
    if (w !== when) setWhen(w);
    const q = params.get("q") ?? "";
    if (q !== debouncedQuery) {
      setQuery(q);
      setDebouncedQuery(q);
    }
    const st = params.get("state");
    if (params.get("near") === "1") {
      if (location.kind !== "coords" && status !== "locating") useMyLocation();
    } else if (st && (location.kind !== "state" || location.state !== st)) {
      setLocation({ kind: "state", state: st });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const [events, setEvents] = useState<GatherEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.categories().then(setCategories).catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), 350);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    if (!ready) return;
    const ctrl = new AbortController();
    setLoading(true);
    setError(null);
    api
      .events({ location, radiusKm, category: category === "all" ? null : category, when, q: debouncedQuery }, ctrl.signal)
      .then((res) => setEvents(res.events))
      .catch((e: Error) => {
        if (e.name !== "AbortError") setError(e.message);
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
  }, [ready, location, radiusKm, category, when, debouncedQuery]);

  const categoryOptions = useMemo(
    () => [{ value: "all", label: "All" }, ...categories.map((c) => ({ value: c.slug, label: c.name }))],
    [categories],
  );

  const placeLabel =
    location.kind === "coords"
      ? `within ${radiusKm} km of ${location.label}`
      : `in ${location.state === "FCT" ? "Abuja (FCT)" : `${location.state} State`}`;

  return (
    <>
      <section className="hero hero-compact">
        <div className="hero-inner">
          <h1>
            Discover <em>what's on.</em>
          </h1>
          <div className="search">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path fill="currentColor" d="M10 3a7 7 0 0 1 5.6 11.2l4.6 4.6-1.4 1.4-4.6-4.6A7 7 0 1 1 10 3Zm0 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z" />
            </svg>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search concerts, meetups, venues…"
              aria-label="Search events"
            />
          </div>
          <LocationBar
            location={location}
            states={NG_STATES}
            radiusKm={radiusKm}
            status={status}
            onUseMyLocation={useMyLocation}
            onPickState={(s) => setLocation({ kind: "state", state: s })}
            onRadius={setRadiusKm}
          />
        </div>
      </section>

      <main className="container">
        <Chips ariaLabel="Category" options={categoryOptions} value={category} onChange={setCategory} />
        <Chips ariaLabel="Date" options={WHEN_OPTIONS} value={when} onChange={setWhen} variant="ghost" />

        <div className="results-head">
          <h2>
            {category === "all" ? "Events" : categories.find((c) => c.slug === category)?.name} <em>{placeLabel}</em>
          </h2>
          {!loading && !error && <span className="count">{events.length} found</span>}
        </div>

        {error && (
          <div className="notice error">
            Couldn't reach the Gather API, so there are no events to show. Double-click{" "}
            <strong>start-backend.bat</strong> in the gather folder, keep its window open until it says{" "}
            <em>Application startup complete</em>, then refresh this page.
          </div>
        )}

        {loading ? (
          <div className="grid">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="card skeleton" />
            ))}
          </div>
        ) : events.length === 0 && !error ? (
          <div className="empty">
            <h3>Nothing here yet</h3>
            <p>
              {location.kind === "coords"
                ? "Try a wider radius, another category, or pick a nearby state."
                : "Try another category or date. Gather's AI refreshes events every few hours."}
            </p>
            {location.kind === "coords" && radiusKm < 100 && (
              <button type="button" className="btn" onClick={() => setRadiusKm(100)}>
                Search within 100 km
              </button>
            )}
          </div>
        ) : (
          <div className="grid">
            {events.map((ev, i) => (
              <EventCard key={ev.id} event={ev} categories={categories} revealIndex={i} />
            ))}
          </div>
        )}
      </main>
    </>
  );
}
