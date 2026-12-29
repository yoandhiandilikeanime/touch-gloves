import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import Modal from "./Modal";

export default function AuthDialog({ onClose }: { onClose: () => void }) {
  const [signUp, setSignUp] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || pending) return;
    const fields = new FormData(event.currentTarget);
    const credentials = { email: String(fields.get("email")).trim(), password: String(fields.get("password")) };
    setPending(true);
    setError("");
    setMessage("");
    try {
      const result = signUp
        ? await supabase.auth.signUp({ ...credentials, options: { emailRedirectTo: window.location.origin } })
        : await supabase.auth.signInWithPassword(credentials);
      if (result.error) setError(result.error.message);
      else if (result.data.session) onClose();
      else setMessage("Check your email to confirm your account, then sign in.");
    } catch {
      setError("Could not reach Supabase. Try again.");
    } finally {
      setPending(false);
    }
  }

  const field = "mt-1 block w-full rounded-md border border-[var(--line)] bg-[var(--background)] p-2";
  return (
    <Modal title={signUp ? "Sign up" : "Sign in"} onClose={onClose}>
      <form className="grid gap-3 text-sm" onSubmit={submit}>
        <Label className="block leading-normal">Email<Input className={field} type="email" name="email" autoComplete="email" required /></Label>
        <Label className="block leading-normal">Password<Input className={field} type="password" name="password" autoComplete={signUp ? "new-password" : "current-password"} minLength={signUp ? 6 : undefined} required /></Label>
        {error && <p role="alert">{error}</p>}
        {message && <p role="status">{message}</p>}
        <Button className="action" disabled={pending}>{pending ? "Please wait…" : signUp ? "Create account" : "Sign in"}</Button>
        <Button variant="outline" className="contact-link justify-center" type="button" disabled={pending} onClick={() => {
          setSignUp(!signUp);
          setMessage("");
          setError("");
        }}>{signUp ? "Already have an account? Sign in" : "New to Touch Gloves? Sign up"}</Button>
      </form>
    </Modal>
  );
}
