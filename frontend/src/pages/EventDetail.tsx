import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import { EventCover } from "../components/EventCover";
import { SourceBadge } from "../components/SourceBadge";
import { fmt } from "../format";
import type { Category, GatherEvent } from "../types";

export function EventDetail() {
  const { id } = useParams();
  const [event, setEvent] = useState<GatherEvent | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    api.categories().then(setCategories).catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    if (!id) return;
    api.event(id).then(setEvent).catch((e: Error) => setError(e.message));
  }, [id]);

  if (error) {
    return (
      <main className="container detail">
        <Link to="/" className="back">← All events</Link>
        <div className="notice error">{error}</div>
      </main>
    );
  }
  if (!event) return <main className="container detail"><div className="card skeleton tall" /></main>;

  const { latitude: lat, longitude: lng } = event;
  const d = 0.01;
  const mapSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${lng - d},${lat - d},${lng + d},${lat + d}&layer=mapnik&marker=${lat},${lng}`;
  const directions = event.location_approximate
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${event.venue} ${event.city} ${event.state} Nigeria`)}`
    : `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

  return (
    <main className="container detail">
      <Link to="/" className="back">← All events</Link>

      <div className="detail-art">
        <EventCover
          key={event.id}
          event={event}
          category={categories.find((c) => c.slug === event.category)}
          size="hero"
        />
        <SourceBadge event={event} />
      </div>

      <div className="detail-grid">
        <article>
          <p className="eyebrow dark">{categories.find((c) => c.slug === event.category)?.name ?? event.category}</p>
          <h1 className="detail-title">{event.title}</h1>
          {event.organizer && <p className="muted">By {event.organizer}</p>}
          {event.description && <p className="detail-desc">{event.description}</p>}

          {event.source === "ai" && !event.verified && (
            <div className="notice">
              Gather's AI found this event on the web. Dates, prices and venues can change, so confirm with the organizer
              before you go.
            </div>
          )}
          {event.source === "seed" && <div className="notice">This is a sample event for testing.</div>}
        </article>

        <aside className="detail-side">
          <div className="info-block">
            <h4>When</h4>
            <p>{fmt.long(event.start_time)}</p>
            <p className="muted">
              {fmt.time(event.start_time)}
              {event.end_time ? ` – ${fmt.time(event.end_time)}` : ""} (WAT)
            </p>
          </div>
          <div className="info-block">
            <h4>Where</h4>
            <p>{event.venue || "Venue to be confirmed"}</p>
            <p className="muted">{event.address || `${event.city}, ${event.state}`}</p>
            {event.location_approximate && <p className="muted small">Map shows the city centre, not the exact venue.</p>}
          </div>
          <div className="info-block">
            <h4>Price</h4>
            <p className={event.is_free ? "price free" : "price"}>{fmt.price(event.price_text, event.is_free)}</p>
          </div>
          <div className="actions">
            {event.source_url && (
              <a className="btn" href={event.source_url} target="_blank" rel="noreferrer">
                Get tickets / details ↗
              </a>
            )}
            <a className="btn btn-ghost" href={directions} target="_blank" rel="noreferrer">
              Directions ↗
            </a>
          </div>
          <iframe className="map" title="Event location" src={mapSrc} loading="lazy" />
        </aside>
      </div>
    </main>
  );
}
