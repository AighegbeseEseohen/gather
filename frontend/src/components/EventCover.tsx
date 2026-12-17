import { useState } from "react";
import type { Category, GatherEvent, Photo } from "../types";
import { EventArt } from "./EventArt";

type Candidate = { kind: "event"; src: string } | { kind: "stock"; src: string; photo: Photo };

interface Props {
  event: GatherEvent;
  category?: Category;
  size: "card" | "hero";
}

/**
 * Picks the best picture for an event, in this order:
 *   1. the event's own flyer/banner (found on its web page)
 *   2. a stock photo for its category (different events get different photos)
 *   3. the generated pattern cover
 * If an image fails to load, it moves on to the next option.
 */
export function EventCover({ event, category, size }: Props) {
  const candidates: Candidate[] = [];
  if (event.image_url) candidates.push({ kind: "event", src: event.image_url });
  const photos = category?.photos ?? [];
  if (photos.length) {
    const photo = photos[event.id % photos.length];
    candidates.push({ kind: "stock", src: size === "card" ? photo.small_url : photo.url, photo });
  }

  const [index, setIndex] = useState(0);
  const current = candidates[index];
  const label = category?.name.split(" ")[0];

  if (!current) {
    return <EventArt category={event.category} seed={event.id} label={size === "card" ? label : undefined} />;
  }

  const onError = () => setIndex((i) => i + 1);

  return (
    <div className={`cover cover-${size} cover-${current.kind}`}>
      {current.kind === "event" ? (
        // The event's own flyer is shown whole and unedited (no crop, no tint).
        // Flyers are often portrait, so a blurred copy fills the space around it.
        <>
          <img className="cover-backdrop" src={current.src} alt="" aria-hidden="true" referrerPolicy="no-referrer" />
          <img className="cover-flyer" src={current.src} alt={`${event.title} flyer`} referrerPolicy="no-referrer" onError={onError} />
        </>
      ) : (
        <img
          className="cover-img"
          src={current.src}
          alt={current.kind === "stock" ? current.photo.alt : `${event.title} flyer`}
          loading={size === "card" ? "lazy" : "eager"}
          referrerPolicy="no-referrer"
          onError={onError}
        />
      )}
      {size === "card" && label && current.kind === "stock" && <span className="cover-tag">{label}</span>}
      {current.kind === "stock" && <PhotoCredit photo={current.photo} compact={size === "card"} />}
    </div>
  );
}

function PhotoCredit({ photo, compact }: { photo: Photo; compact: boolean }) {
  if (!photo.photographer) return null;
  if (compact) {
    // Cards are links themselves, so no nested links here; full credit is on the event page
    return <span className="credit">Photo: {photo.photographer}</span>;
  }
  return (
    <span className="credit">
      Photo by{" "}
      <a href={photo.photographer_url} target="_blank" rel="noreferrer">
        {photo.photographer}
      </a>{" "}
      on{" "}
      <a href={photo.photo_page_url || "https://unsplash.com/?utm_source=gather&utm_medium=referral"} target="_blank" rel="noreferrer">
        Unsplash
      </a>
    </span>
  );
}
