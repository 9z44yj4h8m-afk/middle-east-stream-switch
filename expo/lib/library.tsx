import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, type ReactNode, use, useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  type Channel,
  LoadError,
  type LoadErrorCode,
  loadChannels,
  parseSubscription,
  type Subscription,
} from "./playlist";
import { fetchList } from "./relay";
import { clearVault, readVault, writeVault } from "./vault";

const FAVOURITES_KEY = "almoghani.player.favourites";
const LAST_KEY = "almoghani.player.last";

export type LibraryStatus = "boot" | "empty" | "loading" | "ready" | "error";

interface Library {
  status: LibraryStatus;
  error: LoadErrorCode | null;
  subscription: Subscription | null;
  channels: readonly Channel[];
  favourites: ReadonlySet<string>;
  lastId: string | null;
  /** Loads the channels of a new subscription and keeps it only when they arrive. Returns why it failed, or null. */
  connect: (subscription: Subscription) => Promise<LoadErrorCode | null>;
  reload: () => Promise<LoadErrorCode | null>;
  remove: () => Promise<void>;
  toggleFavourite: (id: string) => void;
  markWatched: (id: string) => void;
}

const LibraryContext = createContext<Library | null>(null);

async function fetchText(url: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60_000);
  try {
    const response = await fetchList(url, controller.signal);
    if (!response.ok) {
      // The site's relay says why it failed; a provider answering directly has refused.
      const reason = response.headers.get("x-relay-error");
      throw new LoadError(reason === "network" || reason === "invalid" || reason === "locked" ? reason : "refused");
    }
    return await response.text();
  } catch (error) {
    if (error instanceof LoadError) throw error;
    throw new LoadError("network");
  } finally {
    clearTimeout(timer);
  }
}

async function load(subscription: Subscription): Promise<Channel[] | LoadErrorCode> {
  try {
    return await loadChannels(subscription, fetchText);
  } catch (error) {
    return error instanceof LoadError ? error.code : "network";
  }
}

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<LibraryStatus>("boot");
  const [error, setError] = useState<LoadErrorCode | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [channels, setChannels] = useState<readonly Channel[]>([]);
  const [favourites, setFavourites] = useState<ReadonlySet<string>>(new Set());
  const [lastId, setLastId] = useState<string | null>(null);
  const current = useRef<Subscription | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const [saved, savedFavourites, savedLast] = await Promise.all([
        readVault(),
        AsyncStorage.getItem(FAVOURITES_KEY).catch(() => null),
        AsyncStorage.getItem(LAST_KEY).catch(() => null),
      ]);
      if (!active) return;
      try {
        const ids: unknown = savedFavourites ? JSON.parse(savedFavourites) : [];
        if (Array.isArray(ids)) setFavourites(new Set(ids.filter((id): id is string => typeof id === "string")));
      } catch {
        // Unreadable favourites start empty.
      }
      setLastId(savedLast);
      const sub = parseSubscription(saved);
      if (!sub) {
        setStatus("empty");
        return;
      }
      current.current = sub;
      setSubscription(sub);
      setStatus("loading");
      const result = await load(sub);
      if (!active || current.current !== sub) return;
      if (typeof result === "string") {
        setError(result);
        setStatus("error");
      } else {
        setChannels(result);
        setStatus("ready");
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const connect = useCallback(async (next: Subscription) => {
    const result = await load(next);
    if (typeof result === "string") return result;
    current.current = next;
    setSubscription(next);
    setChannels(result);
    setError(null);
    setStatus("ready");
    await writeVault(JSON.stringify(next));
    return null;
  }, []);

  const reload = useCallback(async () => {
    const sub = current.current;
    if (!sub) return null;
    setStatus((value) => (value === "error" ? "loading" : value));
    const result = await load(sub);
    if (current.current !== sub) return null;
    if (typeof result === "string") {
      setError(result);
      setStatus((value) => (value === "loading" ? "error" : value));
      return result;
    }
    setChannels(result);
    setError(null);
    setStatus("ready");
    return null;
  }, []);

  const remove = useCallback(async () => {
    current.current = null;
    setSubscription(null);
    setChannels([]);
    setFavourites(new Set());
    setLastId(null);
    setError(null);
    setStatus("empty");
    await Promise.all([clearVault(), AsyncStorage.multiRemove([FAVOURITES_KEY, LAST_KEY]).catch(() => undefined)]);
  }, []);

  const toggleFavourite = useCallback((id: string) => {
    setFavourites((before) => {
      const next = new Set(before);
      if (!next.delete(id)) next.add(id);
      AsyncStorage.setItem(FAVOURITES_KEY, JSON.stringify([...next])).catch(() => undefined);
      return next;
    });
  }, []);

  const markWatched = useCallback((id: string) => {
    setLastId(id);
    AsyncStorage.setItem(LAST_KEY, id).catch(() => undefined);
  }, []);

  const value = useMemo<Library>(
    () => ({ status, error, subscription, channels, favourites, lastId, connect, reload, remove, toggleFavourite, markWatched }),
    [status, error, subscription, channels, favourites, lastId, connect, reload, remove, toggleFavourite, markWatched],
  );

  return <LibraryContext value={value}>{children}</LibraryContext>;
}

export function useLibrary(): Library {
  const library = use(LibraryContext);
  if (!library) throw new Error("useLibrary needs LibraryProvider");
  return library;
}
