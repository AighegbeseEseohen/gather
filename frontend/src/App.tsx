import { useEffect } from "react";
import { Link, NavLink, Route, Routes, useLocation } from "react-router-dom";
import { useScrollReveal } from "./hooks/useScrollReveal";
import { PAST_HIGHLIGHTS, commonsPage } from "./pastHighlights";
import { Discover } from "./pages/Discover";
import { EventDetail } from "./pages/EventDetail";
import { Landing } from "./pages/Landing";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export function App() {
  useScrollReveal();
  const { pathname } = useLocation();
  return (
    <>
      <ScrollToTop />
      <header className="topbar">
        <Link to="/" className="logo" aria-label="Gather home">
          <svg viewBox="0 0 64 64" width="30" height="30" aria-hidden="true">
            <circle cx="32" cy="32" r="14" fill="none" stroke="#2FA37A" strokeWidth="6" />
            <circle cx="32" cy="32" r="4" fill="#F7C8C0" />
          </svg>
          Gather
        </Link>
        <nav>
          <NavLink to="/discover">Discover</NavLink>
          <Link to="/discover?near=1" className="nav-cta">
            Near me
          </Link>
        </nav>
      </header>
      <div className="page" key={pathname}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/discover" element={<Discover />} />
        <Route path="/events/:id" element={<EventDetail />} />
        <Route
          path="*"
          element={
            <main className="container">
              <h2>Page not found</h2>
              <Link to="/">Go home</Link>
            </main>
          }
        />
      </Routes>
      </div>
      <footer className="footer">
        <div className="footer-inner">
          <div>
            <span className="footer-logo">Gather</span>
            <p>Events across Nigeria, found by AI and refreshed every few hours.</p>
          </div>
          <div className="footer-links">
            <h4>Explore</h4>
            <Link to="/discover">All events</Link>
            <Link to="/discover?when=weekend">This weekend</Link>
            <Link to="/discover?near=1">Near me</Link>
          </div>
          <div className="footer-links">
            <h4>Cities</h4>
            <Link to="/discover?state=Lagos">Lagos</Link>
            <Link to="/discover?state=FCT">Abuja</Link>
            <Link to="/discover?state=Rivers">Port Harcourt</Link>
          </div>
        </div>
        <p className="footer-fine">
          AI-found events can change. Always confirm details with the organizer. Past-event photos on the home page:{" "}
          {PAST_HIGHLIGHTS.map((h, i) => (
            <span key={h.file}>
              {i > 0 && ", "}
              <a href={commonsPage(h.file)} target="_blank" rel="noreferrer">
                {h.title}
              </a>
            </span>
          ))}{" "}
          via Wikimedia Commons.
        </p>
      </footer>
    </>
  );
}
