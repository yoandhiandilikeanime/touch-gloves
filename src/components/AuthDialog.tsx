import { useRef, useState, type FormEvent } from "react";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { AuthError } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import Modal from "./Modal";

export type AuthTab = "sign-in" | "create-account";

const fieldClass = "mt-1.5 h-11 rounded-lg border-zinc-800 dark:bg-background";

function authErrorMessage(error: AuthError) {
  switch (error.code) {
    case "invalid_credentials":
      return "Email or password is incorrect. Try again.";
    case "email_address_not_authorized":
      return "Confirmation email is unavailable for this address. An app administrator needs to configure email delivery.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Too many requests. Wait before requesting another confirmation email.";
    default:
      return error.message;
  }
}

export default function AuthDialog({ initialTab, onClose }: { initialTab: AuthTab; onClose: () => void }) {
  const [tab, setTab] = useState<AuthTab>(initialTab);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [confirmationEmail, setConfirmationEmail] = useState("");
  const [resent, setResent] = useState(false);
  const submitting = useRef(false);

  function changeTab(next: AuthTab) {
    if (submitting.current) return;
    setTab(next);
    setError("");
    setConfirmationEmail("");
    setResent(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>, mode: AuthTab) {
    event.preventDefault();
    if (submitting.current) return;
    if (!supabase) {
      setError("Sign in is unavailable right now.");
      return;
    }
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get("email") ?? "").trim();
    const password = String(fields.get("password") ?? "");
    const fullName = String(fields.get("fullName") ?? "").trim();

    setError("");
    setConfirmationEmail("");
    setResent(false);
    if (mode === "create-account" && (!fullName || fullName.length > 90 || password.length < 6)) {
      setError("Enter a display name and a password with at least 6 characters.");
      return;
    }

    submitting.current = true;
    setPending(true);
    try {
      const result = mode === "create-account"
        ? await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName }, emailRedirectTo: window.location.origin },
        })
        : await supabase.auth.signInWithPassword({ email, password });
      if (result.error) {
        if (mode === "sign-in" && result.error.code === "email_not_confirmed") {
          setTab("create-account");
          setConfirmationEmail(email);
        } else {
          setError(authErrorMessage(result.error));
        }
      } else if (result.data.session) {
        onClose();
      } else if (mode === "create-account") {
        setConfirmationEmail(email);
      } else {
        setError("Sign in did not complete. Please try again.");
      }
    } catch {
      setError("Could not reach Touch Gloves. Check your connection and try again.");
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  async function resendConfirmation() {
    if (!supabase || submitting.current || !confirmationEmail) return;
    submitting.current = true;
    setPending(true);
    setError("");
    setResent(false);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: confirmationEmail,
        options: { emailRedirectTo: window.location.origin },
      });
      if (error) setError(authErrorMessage(error));
      else setResent(true);
    } catch {
      setError("Could not request a confirmation email. Check your connection and try again.");
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  function renderForm(mode: AuthTab) {
    const creating = mode === "create-account";
    return (
      <form onSubmit={(event) => void submit(event, mode)} aria-busy={pending}>
        <fieldset disabled={pending} className="grid gap-4 pt-4 text-sm">
          {creating && (
            <Label className="block leading-normal">
              Display Name
              <Input className={fieldClass} name="fullName" autoComplete="name" maxLength={90} required />
            </Label>
          )}
          <Label className="block leading-normal">
            Email
            <Input className={fieldClass} type="email" name="email" autoComplete={creating ? "email" : "username"} required />
          </Label>
          <Label className="block leading-normal">
            Password
            <Input className={fieldClass} type="password" name="password" autoComplete={creating ? "new-password" : "current-password"} minLength={creating ? 6 : undefined} required />
            {creating && <span className="mt-1 block text-xs text-muted-foreground">At least 6 characters.</span>}
          </Label>
          {error && <p role="alert">{error}</p>}
          <Button type="submit" className="primary-cta w-full" disabled={pending}>
            {pending && <LoaderCircle className="animate-spin" aria-hidden="true" />}
            {pending ? (creating ? "Creating account…" : "Signing in…") : creating ? "Create Account" : "Sign In"}
          </Button>
        </fieldset>
      </form>
    );
  }

  return (
    <Modal title="Touch Gloves" onClose={() => { if (!submitting.current) onClose(); }}>
      <Tabs value={tab} onValueChange={(value) => changeTab(value as AuthTab)}>
        <TabsList variant="line" className="grid h-auto w-full grid-cols-2 rounded-none border-b border-zinc-800/80 p-0" aria-label="Account access">
          <TabsTrigger className="min-h-11" value="sign-in" disabled={pending}>Sign In</TabsTrigger>
          <TabsTrigger className="min-h-11" value="create-account" disabled={pending}>Create Account</TabsTrigger>
        </TabsList>
        <TabsContent value="sign-in">{renderForm("sign-in")}</TabsContent>
        <TabsContent value="create-account">
          {confirmationEmail ? (
            <div className="space-y-3 pt-4 text-sm">
              <div role="status">
                <p className="font-semibold">Check your inbox</p>
                <p className="mt-1 wrap-break-word text-muted-foreground">
                  Look for a confirmation email at {confirmationEmail}, including in spam. Open the link, then return here to sign in.
                </p>
              </div>
              {error && <p role="alert">{error}</p>}
              {resent && <p role="status">Confirmation requested again. Check your inbox in a moment.</p>}
              <Button type="button" className="primary-cta w-full" disabled={pending} onClick={() => void resendConfirmation()}>
                {pending && <LoaderCircle className="animate-spin" aria-hidden="true" />}
                {pending ? "Requesting email…" : "Resend confirmation"}
              </Button>
              <Button type="button" variant="outline" className="w-full rounded-xl" disabled={pending} onClick={() => changeTab("sign-in")}>Back to Sign In</Button>
            </div>
          ) : renderForm("create-account")}
        </TabsContent>
      </Tabs>
    </Modal>
  );
}
