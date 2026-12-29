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
  const nameMetadata: unknown = user?.user_metadata.full_name;
  const signupName = typeof nameMetadata === "string" ? Array.from(nameMetadata.trim()).slice(0, 90).join("") : "";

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
      let result = await readFighterData(viewerId);
      if (request.current !== version) return;

      // Wait for an authenticated session so this also works after email confirmation.
      const profile = result.fighters.find(({ id }) => id === viewerId);
      if (viewerId && signupName && profile?.identity.name === "") {
        const { error } = await supabase.from("profiles")
          .update({ name: signupName })
          .eq("id", viewerId)
          .eq("name", "");
        if (request.current !== version) return;
        if (error) setActionError("Your account is signed in. You can set your display name in Edit Profile.");
        else result = await readFighterData(viewerId);
      }
      if (request.current === version) {
        setSnapshot(result);
        setLoadError("");
      }
    } catch (error) {
      if (request.current === version) {
        setLoadError(error instanceof Error ? error.message : "Could not load Touch Gloves.");
      }
    }
  }, [viewerId, signupName]);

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

  async function signOut() {
    if (!supabase || writing.current) return false;
    writing.current = true;
    setBusy(true);
    setActionError("");
    try {
      const { error } = await supabase.auth.signOut({ scope: "local" });
      if (error) throw error;
      setUser(null);
      return true;
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not sign out. Please try again.");
      return false;
    } finally {
      writing.current = false;
      setBusy(false);
    }
  }

  return { signOut, user, authReady, snapshot, loadError, actionError, setActionError, busy, mutate, refresh };
}
