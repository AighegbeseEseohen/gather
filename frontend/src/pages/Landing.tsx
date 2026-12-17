import { FormEvent, MouseEvent, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";
import { CountUp } from "../components/CountUp";
import { EventArt } from "../components/EventArt";
import { EventCard } from "../components/EventCard";
import { Marquee } from "../components/Marquee";
import { stagger } from "../hooks/useScrollReveal";
import { useSearchLocation } from "../hooks/useSearchLocation";
import { PAST_HIGHLIGHTS, commonsImage } from "../pastHighlights";
import type { Category, GatherEvent } from "../types";
import abujaImg from "../assets/cities/abuja.jpg";
import enuguImg from "../assets/cities/enugu.jpg";
import ibadanImg from "../assets/cities/ibadan.jpg";
import kanoImg from "../assets/cities/kano.jpg";
import lagosImg from "../assets/cities/lagos.jpg";
import portHarcourtImg from "../assets/cities/port-harcourt.jpg";

type Stats = Awaited<ReturnType<typeof api.stats>>;

const CITIES = [
  { state: "Lagos", name: "Lagos", tagline: "Never sleeps", image: lagosImg },
  { state: "FCT", name: "Abuja", tagline: "The capital after dark", image: abujaImg },
  { state: "Rivers", name: "Port Harcourt", tagline: "Garden City energy", image: portHarcourtImg },
  { state: "Oyo", name: "Ibadan", tagline: "Old city, new scenes", image: ibadanImg },
  { state: "Enugu", name: "Enugu", tagline: "Coal City culture", image: enuguImg },
  { state: "Kano", name: "Kano", tagline: "Centre of commerce", image: kanoImg },
];

const STEPS = [
  { title: "Share your location", body: "Or pick your state. Gather shows what's on within the distance you choose." },
  { title: "Pick your vibe", body: "Concerts, tech meetups, owambes, church programmes, food fests: twelve categories to filter by." },
  { title: "Show up", body: "Get the date, venue, price and directions, plus a link to the organizer's page for tickets." },
];

/** Three upcoming events for the hero, each from a different category,
 *  preferring events that have their own flyer. */
function pickFeatured(events: GatherEvent[]): GatherEvent[] {
  const withFlyerFirst = [...events].sort((a, b) => Number(!!b.image_url) - Number(!!a.image_url));
  const seen = new Set<string>();
  const out: GatherEvent[] = [];
  for (const ev of withFlyerFirst) {
    if (seen.has(ev.category)) continue;
    seen.add(ev.category);
    out.push(ev);
    if (out.length === 3) break;
  }
  return out;
}

export function Landing() {
  const navigate = useNavigate();
  // Uses the saved location (or Lagos) without prompting; the prompt happens on Discover
  const { location } = useSearchLocation({ autoPrompt: false });
  const [query, setQuery] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [featured, setFeatured] = useState<GatherEvent[]>([]);
  const [brokenPhotos, setBrokenPhotos] = useState<string[]>([]);
  const [soon, setSoon] = useState<GatherEvent[]>([]);
  const [soonIsWeekend, setSoonIsWeekend] = useState(true);

  const placeName =
    location.kind === "coords" ? location.label : location.state === "FCT" ? "Abuja" : location.state;

  useEffect(() => {
    api.categories().then(setCategories).catch(() => {});
    api.stats().then(setStats).catch(() => {});
  }, []);

  useEffect(() => {
    const base = { location, radiusKm: 50, category: null, q: "" };
    api
      .events({ ...base, when: "any" })
      .then((r) => setFeatured(pickFeatured(r.events)))
      .catch(() => {});
    api
      .events({ ...base, when: "weekend" })
      .then(async (r) => {
        if (r.events.length >= 3) {
          setSoon(r.events.slice(0, 8));
          setSoonIsWeekend(true);
        } else {
          // Quiet weekend: show the next 30 days instead
          const month = await api.events({ ...base, when: "month" });
          setSoon(month.events.slice(0, 8));
          setSoonIsWeekend(false);
        }
      })
      .catch(() => {});
  }, [location]);

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    navigate(query.trim() ? `/discover?q=${encodeURIComponent(query.trim())}` : "/discover");
  };

  const collageRef = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const onHeroMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      collageRef.current?.style.setProperty("--mx", x.toFixed(3));
      collageRef.current?.style.setProperty("--my", y.toFixed(3));
    });
  };
  const onHeroLeave = () => {
    collageRef.current?.style.setProperty("--mx", "0");
    collageRef.current?.style.setProperty("--my", "0");
  };
  const tickerItems = useMemo(() => {
    const titles = [...featured, ...soon].map((e) => e.title.split(" — ")[0]);
    const unique = Array.from(new Set(titles));
    return unique.length >= 4 ? unique.slice(0, 12) : categories.map((c) => c.name);
  }, [featured, soon, categories]);

  const locationParam = location.kind === "coords" ? "near=1" : `state=${encodeURIComponent(location.state)}`;

  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="hero landing-hero" onMouseMove={onHeroMove} onMouseLeave={onHeroLeave}>
        <div className="blob blob-jade" aria-hidden="true" />
        <div className="blob blob-blush" aria-hidden="true" />
        <div className="hero-inner landing-hero-inner">
          <div className="landing-copy">
            <p className="eyebrow intro" style={stagger(0)}>Events across Nigeria, found for you</p>
            <h1 className="intro-title">
              <span className="line"><span style={stagger(1)}>Every event in{"\u00a0"}your{"\u00a0"}city.</span></span>
              <span className="line"><em style={stagger(2)}>All in one place.</em></span>
            </h1>
            <p className="lede intro" style={stagger(4)}>
              Gather searches the web for concerts, meetups, owambes and everything in between, then shows you what's
              happening near you.
            </p>
            <form className="search intro" style={stagger(5)} onSubmit={onSearch}>
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                <path fill="currentColor" d="M10 3a7 7 0 0 1 5.6 11.2l4.6 4.6-1.4 1.4-4.6-4.6A7 7 0 1 1 10 3Zm0 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z" />
              </svg>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search concerts, meetups, venues…"
                aria-label="Search events"
              />
              <button type="submit" className="btn btn-jade">Search</button>
            </form>
            <div className="hero-actions intro" style={stagger(6)}>
              <Link to="/discover?near=1" className="loc-btn pulse-btn">
                <span className="pulse" aria-hidden="true" />
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                  <path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
                </svg>
                Events near me
              </Link>
              {stats && stats.upcoming_events > 0 && (
                <span className="hero-stat">
                  <strong><CountUp value={stats.upcoming_events} /></strong> upcoming events in{" "}
                  <strong><CountUp value={Object.keys(stats.by_state).length} /></strong> states
                </span>
              )}
            </div>
          </div>

          <div className="collage" aria-hidden="true" ref={collageRef}>
            {PAST_HIGHLIGHTS.map((h, i) => (
              <div key={h.title} className={`collage-card collage-${i}`}>
                <div className="collage-float">
                  <div className="collage-art">
                    {brokenPhotos.includes(h.file) ? (
                      <EventArt category={h.category} seed={i + 3} />
                    ) : (
                      <img
                        className="collage-photo"
                        src={commonsImage(h.file)}
                        alt=""
                        referrerPolicy="no-referrer"
                        onError={() => setBrokenPhotos((b) => [...b, h.file])}
                      />
                    )}
                  </div>
                  <div className="collage-body">
                    <span className="collage-date">Past event · {h.when}</span>
                    <span className="collage-title">{h.title}</span>
                    <span className="collage-place">{h.place}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Marquee items={tickerItems} />

      {/* ---------- Categories ---------- */}
      <section className="container section" id="categories">
        <div className="section-head" data-reveal>
          <div>
            <p className="eyebrow dark">Browse by vibe</p>
            <h2 className="section-title">What are you in the mood for?</h2>
          </div>
        </div>
        <div className="cat-grid">
          {categories.map((c, i) => {
            const photo = c.photos[0];
            const count = stats?.by_category[c.slug] ?? 0;
            return (
              <Link key={c.slug} to={`/discover?category=${c.slug}&${locationParam}`} className="cat-tile" data-reveal="scale" style={stagger(i % 4)}>
                {photo ? (
                  <img src={photo.small_url} alt={photo.alt} loading="lazy" referrerPolicy="no-referrer" />
                ) : (
                  <EventArt category={c.slug} seed={i + 1} />
                )}
                <span className="cat-name">{c.name}</span>
                {count > 0 && <span className="cat-count">{count} upcoming</span>}
              </Link>
            );
          })}
        </div>
      </section>

      {/* ---------- This weekend ---------- */}
      {soon.length > 0 && (
        <section className="section soon">
          <div className="container">
            <div className="section-head" data-reveal>
              <div>
                <p className="eyebrow dark">{soonIsWeekend ? "This weekend" : "Coming up"}</p>
                <h2 className="section-title">
                  {soonIsWeekend ? "Your weekend in " : "Next few weeks in "}
                  <em>{placeName}</em>
                </h2>
              </div>
              <Link to={`/discover?when=${soonIsWeekend ? "weekend" : "month"}&${locationParam}`} className="see-all">
                See all →
              </Link>
            </div>
            <div className="rail">
              {soon.map((ev, i) => (
                <div className="rail-item" key={ev.id} data-reveal="left" style={stagger(i)}>
                  <EventCard event={ev} categories={categories} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ---------- Cities ---------- */}
      <section className="container section">
        <div className="section-head" data-reveal>
          <div>
            <p className="eyebrow dark">Browse by city</p>
            <h2 className="section-title">Where's the party?</h2>
          </div>
        </div>
        <div className="city-grid">
          {CITIES.map((city, i) => {
            return (
            <Link
              key={city.state}
              to={`/discover?state=${encodeURIComponent(city.state)}`}
              className={`city-tile city-${i % 3} has-photo`}
              data-reveal
              style={stagger(i % 3)}
            >
              <img className="city-photo" src={city.image} alt={`${city.name} city`} loading="lazy" />
              <span className="city-name">{city.name}</span>
              <span className="city-tag">{city.tagline}</span>
              <span className="city-count">
                {stats?.by_state[city.state] ? `${stats.by_state[city.state]} events →` : "Explore →"}
              </span>
            </Link>
            );
          })}
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <section className="section how" id="how">
        <div className="container">
          <p className="eyebrow" data-reveal>How Gather works</p>
          <h2 className="section-title light" data-reveal style={stagger(1)}>
            The whole city's plans, <em>in one place.</em>
          </h2>
          <div className="steps">
            {STEPS.map((s, i) => (
              <div className="step" key={s.title} data-reveal style={stagger(i + 1)}>
                <span className="step-num">0{i + 1}</span>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </div>
            ))}
          </div>
          <p className="how-note" data-reveal style={stagger(2)}>
            Behind the scenes, Gather's AI scans event pages and listings every few hours, so new events show up without
            anyone posting them. AI-found events are labelled, so you always know to confirm with the organizer.
          </p>
        </div>
      </section>

      {/* ---------- Final CTA ---------- */}
      <section className="container section">
        <div className="cta-band" data-reveal="scale">
          <h2>
            Your next night out is <em>closer than you think.</em>
          </h2>
          <Link to="/discover?near=1" className="btn btn-light btn-shine">
            Find events near me
          </Link>
        </div>
      </section>
    </>
  );
}
