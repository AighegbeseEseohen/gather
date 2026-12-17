import { Link } from "react-router-dom";
import { fmt } from "../format";
import { stagger } from "../hooks/useScrollReveal";
import type { Category, GatherEvent } from "../types";
import { EventCover } from "./EventCover";
import { SourceBadge } from "./SourceBadge";

interface Props {
  event: GatherEvent;
  categories: Category[];
  revealIndex?: number;
}

export function EventCard({ event, categories, revealIndex }: Props) {
  const category = categories.find((c) => c.slug === event.category);
  return (
    <Link
      to={`/events/${event.id}`}
      className="card"
      {...(revealIndex !== undefined ? { "data-reveal": "", style: stagger(revealIndex % 6) } : {})}
    >
      <div className="card-art">
        <EventCover event={event} category={category} size="card" />
        <div className="date-stamp">
          <span className="date-month">{fmt.month(event.start_time)}</span>
          <span className="date-day">{fmt.day(event.start_time)}</span>
        </div>
        <SourceBadge event={event} />
      </div>
      <div className="card-body">
        <p className="card-when">
          {fmt.weekday(event.start_time)} · {fmt.time(event.start_time)}
        </p>
        <h3 className="card-title">{event.title}</h3>
        <p className="card-where">
          {event.venue || event.city}
          {event.venue && event.city ? `, ${event.city}` : ""}
        </p>
        <div className="card-foot">
          <span className={event.is_free ? "price free" : "price"}>{fmt.price(event.price_text, event.is_free)}</span>
          {event.distance_km != null && (
            <span className="distance">
              {event.location_approximate ? "~" : ""}
              {fmt.distance(event.distance_km)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
