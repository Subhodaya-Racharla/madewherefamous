"use client";
import { useState } from "react";
import { Loader2, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function EmailLogin({ next }: { next: string }) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    setError("");
    setBusy(true);
    const { error } = await createClient().auth.signInWithOtp({
      email: email.trim(),
      // the email's link also works; the code works once the email template shows {{ .Token }}
      options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    setBusy(false);
    if (error) setError(error.message);
    else {
      setStep("code");
      setCode("");
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const { error } = await createClient().auth.verifyOtp({ email: email.trim(), token: code.trim(), type: "email" });
    if (error) {
      setBusy(false);
      setError("That code didn't work. Check it, or send a new one.");
      return;
    }
    // full reload so the header and server pages see the new login
    window.location.href = next;
  }

  const input =
    "w-full rounded-2xl border border-line bg-white px-4 py-3.5 text-[15px] outline-none focus:border-brand";
  const button =
    "flex w-full items-center justify-center gap-2 rounded-2xl bg-brand py-3.5 font-bold text-white shadow-lg shadow-brand/20 disabled:opacity-60";

  if (step === "code") {
    return (
      <form onSubmit={verify} className="space-y-3 text-left">
        <p className="text-sm text-muted">
          We emailed <b className="text-ink">{email}</b>. Enter the code from the email, or just tap the
          login link in it. Check spam too.
        </p>
        <input
          inputMode="numeric"
          autoComplete="one-time-code"
          required
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 8))}
          placeholder="Enter code"
          className={`${input} text-center text-2xl font-bold tracking-[0.4em]`}
        />
        <button disabled={busy || code.length < 6} className={button}>
          {busy && <Loader2 className="animate-spin" size={18} />}
          Verify & log in
        </button>
        {error && <p className="text-sm text-brand-dark">{error}</p>}
        <div className="flex justify-between text-sm font-bold">
          <button type="button" onClick={() => setStep("email")} className="text-muted">
            Change email
          </button>
          <button type="button" onClick={() => sendCode()} disabled={busy} className="text-brand">
            Resend code
          </button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={sendCode} className="space-y-3">
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@example.com"
        autoComplete="email"
        className={input}
      />
      <button disabled={busy} className={button}>
        {busy ? <Loader2 className="animate-spin" size={18} /> : <Mail size={18} />}
        Send code
      </button>
      {error && <p className="text-sm text-brand-dark">{error}</p>}
    </form>
  );
}
