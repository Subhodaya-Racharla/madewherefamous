import { Mail, MessageCircle } from "lucide-react";

export const metadata = { title: "Contact — MadeWhereFamous" };

export default function ContactPage() {
  const wa = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER; // e.g. 919876543210
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  return (
    <div className="px-4">
      <h1 className="font-display text-[28px] font-semibold">Contact us</h1>
      <p className="mt-1 text-sm text-muted">Questions about an order, bulk orders or gifting? Reach us here.</p>
      <div className="mt-6 space-y-3">
        {wa && (
          <a href={`https://wa.me/${wa}`} className="flex items-center gap-3 rounded-2xl bg-leaf p-4 font-bold text-white">
            <MessageCircle /> Chat on WhatsApp
          </a>
        )}
        {email && (
          <a href={`mailto:${email}`} className="flex items-center gap-3 rounded-2xl bg-white p-4 font-bold shadow-sm">
            <Mail className="text-brand" /> {email}
          </a>
        )}
        {!wa && !email && <p className="rounded-xl bg-sand p-4 text-sm text-muted">Contact details coming soon.</p>}
      </div>
    </div>
  );
}
