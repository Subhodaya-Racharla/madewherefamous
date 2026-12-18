import { LoginButton } from "./login-button";
import { EmailLogin } from "./email-login";
import { isSupabaseConfigured } from "@/lib/supabase/server";

export const metadata = { title: "Log in — MadeWhereFamous", robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  const safeNext = typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : "/";
  return (
    <div className="px-6 pt-16 text-center">
      <p className="font-display text-[34px] font-semibold leading-tight">
        Made<span className="italic text-brand">Where</span>Famous
      </p>
      <p className="mx-auto mt-2 max-w-xs text-sm text-muted">Log in to order famous foods from the towns that made them famous.</p>
      <div className="mx-auto mt-10 max-w-sm">
        {isSupabaseConfigured ? (
          <>
            <EmailLogin next={safeNext} />
            {process.env.NEXT_PUBLIC_GOOGLE_LOGIN === "on" && (
              <>
                <p className="my-4 text-xs font-bold uppercase tracking-widest text-muted">or</p>
                <LoginButton next={safeNext} />
              </>
            )}
          </>
        ) : (
          <p className="rounded-xl bg-turmeric/15 p-3 text-sm">Login switches on once Supabase is connected.</p>
        )}
        <p className="mt-4 text-xs text-muted">No password needed. Phone number login is coming soon.</p>
      </div>
    </div>
  );
}
