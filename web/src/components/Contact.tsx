import type { ReactNode } from "react";
import { showPhone, waLink } from "../phone";
import { useStore } from "../store";
import { instagramHandles } from "../data";

export function useContact() {
  return useStore().delivery.contact;
}

// "WhatsApp us" wherever buyers might need help. Until the owner adds her number in Settings,
// it renders as plain text so the demo still shows where it goes.
export function WhatsAppUs({ text, children = "WhatsApp us", className = "" }: { text?: string; children?: ReactNode; className?: string }) {
  const { whatsapp } = useContact();
  const href = whatsapp ? waLink(whatsapp, text) : null;
  if (!href) return <span className={`wa-link wa-link--pending ${className}`} title="The shop's WhatsApp number goes here">{children}</span>;
  return <a className={`wa-link ${className}`} href={href} target="_blank" rel="noreferrer">{children}</a>;
}

export function ContactLines() {
  const contact = useContact();
  const { whatsapp, phone, tiktok } = contact;
  const instagram = instagramHandles(contact);
  if (!whatsapp && !phone && !instagram.length && !tiktok) return <p className="muted">Questions about an order? WhatsApp or call us. (Contact details to come.)</p>;
  return (
    <p className="contact-lines">
      {whatsapp && <WhatsAppUs>WhatsApp {showPhone(whatsapp)}</WhatsAppUs>}
      {phone && <a href={`tel:${phone}`}>Call {showPhone(phone)}</a>}
      {instagram.map((h) => <a key={h} href={`https://instagram.com/${h}`} target="_blank" rel="noreferrer">Instagram @{h}</a>)}
      {tiktok && <a href={`https://www.tiktok.com/@${tiktok}`} target="_blank" rel="noreferrer">TikTok @{tiktok}</a>}
    </p>
  );
}
