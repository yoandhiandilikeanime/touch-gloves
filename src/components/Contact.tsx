import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import type { ContactInfo } from "@/data/mockData";

const fieldClass = "mt-1.5 min-h-10 w-full rounded-lg border border-zinc-800 bg-background px-3 py-2 text-foreground shadow-none";

export function readContact(form: FormData): ContactInfo {
  return {
    instagram: String(form.get("instagram") ?? "").trim().replace(/^@/, ""),
    phone: String(form.get("phone") ?? "").trim(),
    facebook: String(form.get("facebook") ?? "").trim(),
  };
}

function facebookUrl(value?: string) {
  if (!value) return undefined;

  try {
    const url = new URL(value);
    const validHost = url.hostname === "facebook.com" || url.hostname.endsWith(".facebook.com");
    if (url.protocol === "https:" && validHost && !url.username && !url.password) return url.href;
  } catch {
    return undefined;
  }
}

export function contactError(contact: ContactInfo) {
  if (contact.instagram && !/^[a-z\d._]{1,30}$/i.test(contact.instagram)) {
    return "Enter an Instagram handle, such as @yourhandle.";
  }
  if (contact.phone) {
    const digits = contact.phone.replace(/\D/g, "");
    if (!/^\+?[\d ().-]+$/.test(contact.phone) || digits.length < 7 || digits.length > 15) {
      return "Enter a valid phone number for text or calls.";
    }
  }
  if (contact.facebook && !facebookUrl(contact.facebook)) {
    return "Enter a link beginning with https://www.facebook.com/.";
  }
}

export function ContactFields({ contact }: { contact: ContactInfo }) {
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 font-semibold">Contact info</legend>
      <Label className="block leading-normal">
        Instagram handle
        <Input className={fieldClass} name="instagram" defaultValue={contact.instagram} placeholder="@yourhandle" maxLength={31} />
      </Label>
      <Label className="block leading-normal">
        Phone / SMS
        <Input className={fieldClass} name="phone" type="tel" defaultValue={contact.phone} placeholder="+1 514 555 0100" />
      </Label>
      <Label className="block leading-normal">
        Facebook link
        <Input className={fieldClass} name="facebook" type="url" defaultValue={contact.facebook} placeholder="https://www.facebook.com/…" />
      </Label>
    </fieldset>
  );
}

export function hasContact(contact?: ContactInfo) {
  return Boolean(contact?.instagram || contact?.phone || contact?.facebook);
}

export function ContactLinks({ contact }: { contact: ContactInfo }) {
  const phone = contact.phone?.replace(/[^+\d]/g, "");
  const facebook = facebookUrl(contact.facebook);

  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {contact.instagram && (
        <Button asChild variant="outline" className="contact-link"><a href={`https://instagram.com/${encodeURIComponent(contact.instagram)}`} target="_blank" rel="noreferrer">Instagram DM</a></Button>
      )}
      {phone && <Button asChild variant="outline" className="contact-link"><a href={`sms:${phone}`}>Text</a></Button>}
      {phone && <Button asChild variant="outline" className="contact-link"><a href={`tel:${phone}`}>Call</a></Button>}
      {facebook && <Button asChild variant="outline" className="contact-link"><a href={facebook} target="_blank" rel="noreferrer">Facebook</a></Button>}
    </div>
  );
}

export function ContactDisclosure({ contact }: { contact?: ContactInfo }) {
  if (!contact || !hasContact(contact)) return null;

  return (
    <details>
      <summary className="contact-link cursor-pointer">View Contact</summary>
      <ContactLinks contact={contact} />
    </details>
  );
}
