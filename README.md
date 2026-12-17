# Gather

Find events near you across Nigeria, filtered by category and date.
Events are found on the web by Google Gemini (with Google Search) on a schedule and cached in MySQL.

- **Frontend:** React + TypeScript (Vite), oxblood and jade theme
- **Backend:** Python + FastAPI + SQLAlchemy
- **Database:** MySQL
- **AI:** Google Gemini with Google Search grounding, refreshed every few hours by APScheduler
- **Pictures:** each event's own flyer (from its web page), else an Unsplash photo for its category

```
gather/
├── backend/
│   ├── app/
│   │   ├── main.py            # FastAPI app + scheduler start-up
│   │   ├── config.py          # settings from .env
│   │   ├── database.py        # SQLAlchemy engine/session
│   │   ├── models.py          # Event, RefreshRun tables
│   │   ├── schemas.py         # API response shapes
│   │   ├── constants.py       # categories + 36 states & FCT with coordinates
│   │   ├── timeutil.py        # WAT time + date filters (today, weekend…)
│   │   ├── routers/
│   │   │   ├── events.py      # GET /api/events (near-me / state / category / date / search)
│   │   │   ├── meta.py        # categories, states, /api/locate
│   │   │   └── admin.py       # trigger AI refresh, view refresh log
│   │   ├── services/
│   │   │   ├── geo.py         # Haversine distance, bounding box, nearest state
│   │   │   ├── ai_finder.py   # Gemini prompt, JSON parsing, validation
│   │   │   └── event_store.py # de-duplicate + save events
│   │   └── jobs/refresh.py    # the scheduled AI refresh
│   ├── scripts/seed.py        # sample events for testing
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    └── src/
        ├── pages/Landing.tsx      # front page (/)
        ├── pages/Discover.tsx     # search + filters (/discover), filters kept in the URL
        ├── pages/EventDetail.tsx  # one event (/events/:id)
        ├── components/        # LocationBar, Chips, EventCard, EventArt, SourceBadge
        ├── hooks/useSearchLocation.ts   # browser location with state fallback
        ├── api.ts, types.ts, format.ts
        └── index.css
```

## Quick start on Windows

You need **Python 3.11+** (tick "Add python.exe to PATH" when installing), **Node.js LTS** and **MySQL** running.

1. Unzip the project somewhere simple, like `Documents\gather`. Don't run it from inside the zip.
2. Double-click **`start-gather.bat`**. It opens two windows:
   - **Gather API** sets up Python and installs packages. The first time, Notepad opens `backend\.env`: put your MySQL password in place of `YOUR_PASSWORD`, add your `GEMINI_API_KEY`, then **save and close Notepad**. The `gather` database is created for you.
   - **Gather website** installs the website packages and opens your browser at http://localhost:5173 when it's ready.
3. **Keep both windows open** while you use the app. Closing them stops Gather.

On the first run the API takes a few minutes to install. If the page says it can't load events, wait for the API window to say `Application startup complete`, then refresh.

You can also start each part on its own with `start-backend.bat` and `start-frontend.bat`.

### If something goes wrong

| What you see | What it means / fix |
|---|---|
| `localhost refused to connect` | The website isn't running. Run `start-frontend.bat` and keep its window open. |
| "Couldn't load events… Is the API running?" | The API window is closed or still installing. Start `start-backend.bat`, wait for `Application startup complete`, refresh. |
| "Can't connect to MySQL" | Start the MySQL service (Win+R → `services.msc` → MySQL → Start) and check the password in `backend\.env`. If the password contains `@ : / #`, write them as `%40 %3A %2F %23`. |
| `running scripts is disabled on this system` | That's PowerShell blocking `npm`. Use the `.bat` files, or run the commands in **Command Prompt** instead of PowerShell. |
| `Port 5173 is in use` | An old copy is still running. Close the other "Gather website" window, or restart your computer. |

## Manual setup (any OS)

### 1. Set up MySQL

Just have MySQL running. The `gather` database is created automatically on first start.

### 2. Run the backend

```bash
cd backend
python -m venv venv
# Windows: venv\Scripts\activate     macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # Windows: copy .env.example .env
```

Edit `.env`:
- `DATABASE_URL`: your MySQL username and password
- `GEMINI_API_KEY`: a free key from https://aistudio.google.com/apikey
- `UNSPLASH_ACCESS_KEY` (optional): a free key from https://unsplash.com/developers for category photos

```bash
python -m scripts.seed                  # optional: sample events to test with
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Tables are created automatically. API docs: http://localhost:8000/docs

The first AI refresh starts about 20 seconds after the server starts. After that it runs every `REFRESH_INTERVAL_HOURS`.
You can also run it by hand:

```bash
python -m app.jobs.refresh              # states in REFRESH_STATES
python -m app.jobs.refresh Lagos FCT    # specific states
```

### 3. Run the frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Vite forwards `/api` to the backend on port 8000.

## API

| Method | Path | What it does |
|---|---|---|
| GET | `/api/events?lat=6.45&lng=3.42&radius_km=25` | Events near a point, with `distance_km` |
| GET | `/api/events?state=Lagos` | Events in a state |
| | `&category=tech&when=weekend&q=jazz&sort=distance` | Optional filters (combine freely) |
| GET | `/api/events/{id}` | One event |
| GET | `/api/categories`, `/api/states` | Reference lists |
| GET | `/api/locate?lat=..&lng=..` | Best-guess state for coordinates |
| GET | `/api/stats` | Upcoming event counts by category and state (landing page) |
| POST | `/api/admin/refresh` (header `X-Admin-Token`) | Run the AI refresh now |
| GET | `/api/admin/refresh-runs` (header `X-Admin-Token`) | What each refresh found |

`when` can be `today`, `weekend`, `week` or `month`.

## Pages

- `/` is the landing page. It has a hero with a search box and a collage of real upcoming events, then categories (with photos and counts), this weekend near you, cities, how it works, and a final call to action.
- `/discover` is the search page. Filters are kept in the URL, so links like
  `/discover?category=music&state=Lagos&when=weekend` or `/discover?near=1` open it pre-filtered.
- `/events/:id` is a single event.

## Motion

The animations use only CSS and a few small hooks, with no animation library.

- **Hero:** headline lines slide up out of a mask, and the rest rises in order. Jade and blush glows drift in the background. The event collage pops in, floats, and follows the mouse at different depths (`onHeroMove` in `Landing.tsx` sets `--mx`/`--my`).
- **Ticker:** an endless band of real upcoming event titles (`components/Marquee.tsx`) that pauses on hover.
- **Scroll reveal:** any element with `data-reveal` (`""`, `"left"` or `"scale"`) animates in the first time it scrolls into view, staggered with `style={stagger(i)}`. This is handled by `hooks/useScrollReveal.ts`, which runs once in `App`.
- **Counters** count up (`components/CountUp.tsx`). Step lines draw across, city rings orbit, the call-to-action glow wanders and its button has a sheen. Pages fade in on navigation.
- **Reduced motion:** if a device has "reduce motion" turned on, all of this is switched off and everything simply shows.

## How near-me search works

1. The browser asks for the user's location (`navigator.geolocation`).
2. The backend first keeps events inside a square around that point. This is a cheap SQL `BETWEEN` on the indexed latitude/longitude columns.
3. Then it computes the exact distance with the Haversine formula and drops anything outside the circle.
4. If the user blocks location, they pick a state instead.

## How the AI finder works

- For each state, Gemini searches the web and returns a JSON list of upcoming events.
- Every event is validated: it must have a real date that isn't in the past, a known category, and coordinates near the state. Bad coordinates fall back to the state's main city and are marked approximate.
- A fingerprint (title + date + state) stops the same event being saved twice.
- AI events show an **AI-found** badge and a note to confirm with the organizer. AI can be wrong, so check before relying on it.
- On the free tier, keep `REFRESH_STATES` short and `REFRESH_DELAY_SECONDS` around 8 to stay within rate limits.

## How pictures work

Each event card shows the first of these that loads:

1. **The event's own picture.** After Gemini finds an event, the backend opens the event's page and reads its `og:image` tag. This is the flyer or banner a site shows when its link is shared. The backend checks that the image actually loads and isn't a tiny logo. It only fetches public web addresses, never localhost or private networks.
2. **A category photo.** Six Unsplash photos per category ("afrobeats concert crowd", "nigerian food jollof", and so on), saved in MySQL and refreshed monthly. Different events get different photos, and the photographer is credited as Unsplash requires. Fetch them by hand with `python -m app.jobs.photos`.
3. **The patterned cover**, if there's no Unsplash key or the image fails to load.

Want different category photos? Edit `QUERIES` in `app/services/category_photos.py`.

**City tiles** on the landing page use your own photos, bundled in `frontend/src/assets/cities/`. To change one, replace the `.jpg` with the same name.

**Already ran the app before?** The new `image_url` column is added to your existing `events` table automatically on start-up.

## Ideas for next steps

- Organizer accounts so events can be posted and marked **Verified**
- Save/like events
- A map view of results
- Move the distance math into MySQL with `ST_Distance_Sphere` and a spatial index
