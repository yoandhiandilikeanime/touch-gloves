import { useCallback, useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { readFighterData } from "./fighterData";
import { supabase, supabaseConfigured, supabaseSetupError } from "./supabase";

export function useFighterData() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!supabaseConfigured);
  const [snapshot, setSnapshot] = useState<Awaited<ReturnType<typeof readFighterData>> | null>(null);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);
  const request = useRef(0);
  const writing = useRef(false);
  const viewerId = user?.id ?? null;

  useEffect(() => {
    if (!supabase) {
      if (supabaseSetupError) setLoadError(supabaseSetupError);
      return;
    }
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setAuthReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const refresh = useCallback(async () => {
    if (!supabase) return;
    const version = ++request.current;
    try {
      const result = await readFighterData(viewerId);
      if (request.current === version) {
        setSnapshot(result);
        setLoadError("");
      }
    } catch (error) {
      if (request.current === version) {
        setLoadError(error instanceof Error ? error.message : "Could not load Touch Gloves.");
      }
    }
  }, [viewerId]);

  useEffect(() => {
    if (!supabase || !authReady) return;
    void refresh();
    return () => { request.current++; };
  }, [authReady, refresh]);

  async function mutate(write: () => Promise<unknown>) {
    if (writing.current) return false;
    writing.current = true;
    setBusy(true);
    setActionError("");
    try {
      await write();
      await refresh();
      return true;
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not save the change.");
      return false;
    } finally {
      writing.current = false;
      setBusy(false);
    }
  }

  return { user, authReady, snapshot, loadError, actionError, setActionError, busy, mutate, refresh };
}
