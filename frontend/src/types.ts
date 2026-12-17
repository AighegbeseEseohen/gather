export interface GatherEvent {
  id: number;
  title: string;
  description: string;
  category: string;
  state: string;
  city: string;
  venue: string;
  address: string;
  latitude: number;
  longitude: number;
  location_approximate: boolean;
  start_time: string; // ISO, Nigerian local time
  end_time: string | null;
  price_text: string;
  is_free: boolean;
  organizer: string;
  source_url: string;
  image_url: string; // the event's own flyer/banner, "" if none found
  source: "ai" | "seed" | string;
  verified: boolean;
  distance_km: number | null;
}

/** A stock photo for a category (from Unsplash), with photographer credit. */
export interface Photo {
  url: string;
  small_url: string;
  alt: string;
  photographer: string;
  photographer_url: string;
  photo_page_url: string;
}

export interface Category {
  slug: string;
  name: string;
  photos: Photo[];
}

export interface NgState {
  name: string;
  city: string;
  latitude: number;
  longitude: number;
}

export type When = "any" | "today" | "weekend" | "week" | "month";

/** Where the user is searching from: their GPS position, or a state they picked. */
export type SearchLocation =
  | { kind: "coords"; lat: number; lng: number; label: string }
  | { kind: "state"; state: string };

export interface EventFilters {
  location: SearchLocation;
  radiusKm: number;
  category: string | null;
  when: When;
  q: string;
}
