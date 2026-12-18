"use client";
import { useState } from "react";
import { Loader2, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function EmailLogin({ next }: { next: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    const { error } = await createClient().auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (error) {
      setError(error.message);
      setState("error");
    } else setState("sent");
  }

  if (state === "sent") {
    return (
      <div className="rounded-2xl bg-leaf/10 p-4 text-sm">
        <p className="font-bold text-leaf">Check your email</p>
        <p className="mt-1 text-muted">
          We sent a login link to <b className="text-ink">{email}</b>. Open it on this phone to continue.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={send} className="space-y-3">
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@example.com"
        autoComplete="email"
        className="w-full rounded-2xl border border-line bg-white px-4 py-3.5 text-[15px] outline-none focus:border-brand"
      />
      <button
        disabled={state === "sending"}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand py-3.5 font-bold text-white shadow-lg shadow-brand/20 disabled:opacity-60"
      >
        {state === "sending" ? <Loader2 className="animate-spin" size={18} /> : <Mail size={18} />}
        Send login link
      </button>
      {state === "error" && <p className="text-sm text-brand-dark">{error}</p>}
    </form>
  );
}
