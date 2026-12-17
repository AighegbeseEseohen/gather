import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import type { SearchLocation } from "../types";

const STORAGE_KEY = "gather.location";
const DEFAULT: SearchLocation = { kind: "state", state: "Lagos" };

type Status = "idle" | "locating" | "denied" | "unavailable";

function load(): SearchLocation | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SearchLocation) : null;
  } catch {
    return null;
  }
}

function save(loc: SearchLocation) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(loc));
  } catch {
    /* storage blocked; fine */
  }
}

/**
 * Where to search from. Tries the browser's location first; if the user
 * says no (or the device can't), falls back to a state they pick.
 */
interface Options {
  /** Start in this state (e.g. from a link like /discover?state=Lagos) */
  initialState?: string | null;
  /** Ask for the browser location straight away */
  askNow?: boolean;
  /** On a first visit with nothing saved, ask for location automatically */
  autoPrompt?: boolean;
}

export function useSearchLocation({ initialState, askNow = false, autoPrompt = true }: Options = {}) {
  const saved = load();
  const start: SearchLocation | null = initialState ? { kind: "state", state: initialState } : saved;
  const [location, setLocationState] = useState<SearchLocation>(start ?? DEFAULT);
  const [status, setStatus] = useState<Status>("idle");
  const [ready, setReady] = useState<boolean>(start !== null && !askNow);

  const setLocation = useCallback((loc: SearchLocation) => {
    setLocationState(loc);
    save(loc);
  }, []);

  const useMyLocation = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setStatus("unavailable");
      setReady(true);
      return;
    }
    setStatus("locating");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        let label = "your location";
        try {
          const found = await api.locate(lat, lng);
          label = found.state === "FCT" ? "Abuja" : found.state;
        } catch {
          /* label stays generic */
        }
        setLocation({ kind: "coords", lat, lng, label });
        setStatus("idle");
        setReady(true);
      },
      (err) => {
        setStatus(err.code === err.PERMISSION_DENIED ? "denied" : "unavailable");
        setReady(true);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 10 * 60 * 1000 },
    );
  }, [setLocation]);

  useEffect(() => {
    if (askNow || (autoPrompt && !start)) useMyLocation();
    else if (!start) setReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { location, setLocation, useMyLocation, status, ready };
}
