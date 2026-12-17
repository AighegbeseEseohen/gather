/**
 * An endless scrolling ticker. The list is rendered twice and slid left by
 * exactly half its width, so the loop is seamless. Hovering pauses it.
 */
export function Marquee({ items, speed = 40 }: { items: string[]; speed?: number }) {
  if (items.length === 0) return null;
  // Repeat short lists so one copy is wider than the screen
  const base = items.length < 8 ? [...items, ...items, ...items] : items;
  const duration = `${Math.max(20, base.join("").length / (speed / 10))}s`;

  return (
    <div className="marquee" aria-hidden="true">
      <div className="marquee-track" style={{ animationDuration: duration }}>
        {[0, 1].map((copy) => (
          <div className="marquee-group" key={copy}>
            {base.map((text, i) => (
              <span className="marquee-item" key={i}>
                {text}
                <svg viewBox="0 0 24 24" width="14" height="14" className="marquee-star">
                  <path fill="currentColor" d="M12 0c.8 6.4 5.6 11.2 12 12-6.4.8-11.2 5.6-12 12-.8-6.4-5.6-11.2-12-12C6.4 11.2 11.2 6.4 12 0Z" />
                </svg>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
