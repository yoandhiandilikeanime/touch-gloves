import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState, type FormEvent } from "react";
import {
  controlRatings, disciplines, reliabilityOptions, sessionTypes,
  type ContactInfo, type Session, type SessionReview,
} from "@/data/mockData";
import { ContactFields, contactError, hasContact, readContact } from "./Contact";

import Modal from "./Modal";
import { montrealDateTime, montrealTimeInput } from "@/lib/fighterData";

const fieldClass = "mt-1.5 min-h-10 w-full rounded-lg border border-zinc-800 bg-background px-3 py-2 text-foreground shadow-none";

function approximateCoordinates(address: string, sessions: Session[]): Session["coordinates"] {
  const place = address.toLowerCase();
  let center: Session["coordinates"] = [45.515, -73.565];
  if (place.includes("longueuil")) center = [45.53, -73.49];
  if (place.includes("chambly")) center = [45.435, -73.31];

  const nearby = sessions.filter((session) => session.approximateLocation &&
    Math.abs(session.coordinates[0] - center[0]) < 0.05 &&
    Math.abs(session.coordinates[1] - center[1]) < 0.05
  ).length;

  const angle = nearby * 2.4;
  const distance = 0.007 * Math.sqrt(nearby + 1);
  return [center[0] + Math.sin(angle) * distance, center[1] + Math.cos(angle) * distance];
}

export function PostSessionDialog({ sessions, contact, initial, onPost, onClose }: {
  sessions: Session[];
  contact: ContactInfo;
  initial?: Session;
  onPost: (session: Session) => Promise<boolean>;
  onClose: () => void;
}) {
  const [error, setError] = useState("");

  const [pending, setPending] = useState(false);
  const originalTime = montrealTimeInput(initial?.dateTime);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError("");
    const fields = new FormData(event.currentTarget);
    const text = (name: string) => String(fields.get(name) ?? "").trim();
    const title = text("title");
    const gym = text("gym");
    const address = text("address");
    const hostContact = readContact(fields);
    const invalidContact = contactError(hostContact);

    if (!title || !gym || !address) {
      setError("Enter a title, gym name, and address.");
      return;
    }
    if (invalidContact || !hasContact(hostContact)) {
      setError(invalidContact ?? "Add at least one way to contact the host.");
      return;
    }

    const lat = text("latitude");
    const lng = text("longitude");
    if (Boolean(lat) !== Boolean(lng)) {
      setError("Enter both coordinates or leave both blank.");
      return;
    }

    let dateTime: string;
    try {
      dateTime = initial?.dateTime && initial.date === text("date") && originalTime === text("time")
        ? initial.dateTime
        : montrealDateTime(text("date"), text("time"));
    } catch {
      setError("Choose a valid Montréal date and time.");
      return;
    }

    const time = new Intl.DateTimeFormat("en-CA", {
      hour: "numeric", minute: "2-digit", hour12: true, timeZone: "UTC",
    }).format(new Date(`2000-01-01T${text("time")}:00Z`)).toUpperCase();

    setPending(true);
    try {
      await onPost({
        id: initial?.id ?? crypto.randomUUID(),
        hostId: initial?.hostId,
        title,
        type: sessionTypes[Number(fields.get("type"))],
        discipline: disciplines[Number(fields.get("discipline"))],
        gym,
        address,
        coordinates: lat && lng ? [Number(lat), Number(lng)] : initial?.approximateLocation && initial.address === address ? initial.coordinates : approximateCoordinates(address, sessions),
        approximateLocation: !lat,
        date: text("date"),
        dateTime,
        time,
        fee: Number(fields.get("fee")),
        notes: text("notes"),
        contact: hostContact,
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal title={initial ? "Edit Session" : "Post Session"} onClose={() => { if (!pending) onClose(); }}>
      <form className="grid gap-3 text-sm" onSubmit={submit}>
        <Label className="block leading-normal">Title<Input className={fieldClass} name="title" defaultValue={initial?.title} required maxLength={90} /></Label>
        <div className="grid grid-cols-2 gap-2">
          <Label className="block leading-normal">
            Session type
            <select className={fieldClass} name="type" defaultValue={initial ? sessionTypes.indexOf(initial.type) : 0}>
              {sessionTypes.map((type, index) => <option key={type} value={index}>{type === "Sparring" ? "Sparring Meetup" : type}</option>)}
            </select>
          </Label>
          <Label className="block leading-normal">
            Discipline
            <select className={fieldClass} name="discipline" defaultValue={initial ? disciplines.indexOf(initial.discipline) : 0}>
              {disciplines.map((discipline, index) => <option key={discipline} value={index}>{discipline}</option>)}
            </select>
          </Label>
        </div>
        <Label className="block leading-normal">Gym name<Input className={fieldClass} name="gym" defaultValue={initial?.gym} required maxLength={90} /></Label>
        <Label className="block leading-normal">Address<Input className={fieldClass} name="address" defaultValue={initial?.address} required maxLength={160} /></Label>
        <fieldset>
          <legend className="font-semibold">Map coordinates (optional)</legend>
          <p className="text-[var(--muted)]">Leave both blank for an approximate pin.</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Label className="block leading-normal">Latitude<Input className={fieldClass} name="latitude" defaultValue={initial?.approximateLocation ? undefined : initial?.coordinates[0]} type="number" min="-90" max="90" step="any" /></Label>
            <Label className="block leading-normal">Longitude<Input className={fieldClass} name="longitude" defaultValue={initial?.approximateLocation ? undefined : initial?.coordinates[1]} type="number" min="-180" max="180" step="any" /></Label>
          </div>
        </fieldset>
        <div className="grid grid-cols-2 gap-2">
          <Label className="block min-w-0 leading-normal">Date<Input className={fieldClass} name="date" defaultValue={initial?.date} type="date" required /></Label>
          <Label className="block min-w-0 leading-normal">Time (Montréal)<Input className={fieldClass} name="time" defaultValue={originalTime} type="time" required /></Label>
        </div>
        <Label className="block leading-normal">Drop-in fee (CAD)<Input className={fieldClass} name="fee" type="number" min="0" step="0.01" defaultValue={initial?.fee ?? 0} required /></Label>
        <Label className="block leading-normal">Notes<textarea className={fieldClass} name="notes" defaultValue={initial?.notes} rows={2} maxLength={400} placeholder="Gear required, pace, or arrival instructions" /></Label>
        <ContactFields contact={contact} />
        {error && <p role="alert">{error}</p>}
        <Button className="action" type="submit" disabled={pending}>{pending ? "Saving…" : initial ? "Save changes" : "Publish session"}</Button>
      </form>
    </Modal>
  );
}

export function ReviewDialog({ session, author, onReview, onClose }: {
  session: Session;
  author: string;
  onReview: (review: SessionReview) => void;
  onClose: () => void;
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    onReview({
      id: crypto.randomUUID(),
      sessionId: session.id,
      author,
      reliability: reliabilityOptions[Number(fields.get("reliability"))],
      control: controlRatings[Number(fields.get("control"))],
      comment: String(fields.get("comment") ?? "").trim(),
    });
  }

  return (
    <Modal title="Leave Review" onClose={onClose}>
      <form className="grid gap-4 text-sm" onSubmit={submit}>
        <p className="text-[var(--muted)]">{session.title ?? session.gym}</p>
        <fieldset>
          <legend className="mb-2 font-semibold">Reliability · Showed up on time?</legend>
          <div className="flex flex-wrap gap-2">
            {reliabilityOptions.map((option, index) => (
              <Label className="contact-link gap-2" key={option}>
                <Input type="radio" name="reliability" value={index} required />{option}
              </Label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 font-semibold">Pace / Ego-Check Control</legend>
          <div className="flex flex-wrap gap-2">
            {controlRatings.map((rating, index) => (
              <Label className="contact-link gap-1" key={rating}>
                <Input type="radio" name="control" value={index} required /><span aria-label={`${rating} out of 5 stars`}>{rating} ★</span>
              </Label>
            ))}
          </div>
        </fieldset>
        <Label className="block leading-normal">
          Comment (optional)
          <textarea className={fieldClass} name="comment" rows={3} maxLength={240} placeholder="How did the rounds go?" />
        </Label>
        <Button className="action" type="submit">Save review</Button>
      </form>
    </Modal>
  );
}
