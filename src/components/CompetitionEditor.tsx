import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState, type FormEvent } from "react";
import { disciplines, type CompetitionEntry } from "@/data/mockData";

const levels = ["Amateur", "Pro", "Tournament"] as const;
const results = ["Win", "Loss", "Draw", "Gold", "Silver", "Bronze"] as const;
const field = "mt-1 block w-full rounded-md border border-[var(--line)] bg-[var(--background)] p-2";

export default function CompetitionEditor({ entries, onSave, onRemove }: {
  entries: CompetitionEntry[];
  onSave: (entry: CompetitionEntry) => Promise<boolean>;
  onRemove: (id: string) => Promise<boolean>;
}) {
  const [editing, setEditing] = useState<CompetitionEntry | "new" | null>(null);
  const [pending, setPending] = useState(false);
  const entry = editing === "new" ? undefined : editing ?? undefined;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const fields = new FormData(event.currentTarget);
    const text = (key: string) => String(fields.get(key) ?? "").trim();
    if (!text("event") || !text("location")) return;
    setPending(true);
    const saved = await onSave({
      id: entry?.id ?? crypto.randomUUID(),
      eventName: text("event"), location: text("location"), date: text("date"),
      discipline: disciplines[Number(fields.get("discipline"))],
      level: levels[Number(fields.get("level"))],
      result: results[Number(fields.get("result"))],
      method: text("method") || undefined,
    });
    setPending(false);
    if (saved) setEditing(null);
  }

  return (
    <details className="mt-3 rounded-md border border-[var(--line)] p-3">
      <summary className="cursor-pointer text-sm font-semibold">Edit competition history</summary>
      <ul className="mt-2 grid gap-2">
        {entries.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span>{item.eventName}</span>
            <div className="flex gap-1">
              <Button variant="ghost" type="button" className="contact-link" disabled={pending} onClick={() => setEditing(item)}>Edit</Button>
              <Button variant="ghost" type="button" className="contact-link" disabled={pending} onClick={async () => {
                setPending(true);
                const removed = await onRemove(item.id);
                setPending(false);
                if (removed && entry?.id === item.id) setEditing(null);
              }}>Delete</Button>
            </div>
          </li>
        ))}
      </ul>
      <Button variant="ghost" type="button" className="contact-link mt-2" disabled={pending} onClick={() => setEditing("new")}>Add competition</Button>
      {editing && (
        <form key={editing === "new" ? "new" : editing.id} className="mt-3 grid gap-2 text-sm" onSubmit={submit}>
          <Label className="block leading-normal">Event name<Input className={field} name="event" defaultValue={entry?.eventName} maxLength={120} required /></Label>
          <Label className="block leading-normal">Location<Input className={field} name="location" defaultValue={entry?.location} maxLength={120} required /></Label>
          <Label className="block leading-normal">Date<Input className={field} name="date" type="date" defaultValue={entry?.date} required /></Label>
          <div className="grid grid-cols-2 gap-2">
            <Label className="block leading-normal">Discipline<select className={field} name="discipline" defaultValue={entry ? disciplines.indexOf(entry.discipline) : 0}>
              {disciplines.map((value, index) => <option key={value} value={index}>{value}</option>)}
            </select></Label>
            <Label className="block leading-normal">Level<select className={field} name="level" defaultValue={entry ? levels.indexOf(entry.level) : 0}>
              {levels.map((value, index) => <option key={value} value={index}>{value}</option>)}
            </select></Label>
          </div>
          <Label className="block leading-normal">Result<select className={field} name="result" defaultValue={entry ? results.indexOf(entry.result) : 0}>
            {results.map((value, index) => <option key={value} value={index}>{value}</option>)}
          </select></Label>
          <Label className="block leading-normal">Method (optional)<Input className={field} name="method" defaultValue={entry?.method} maxLength={120} /></Label>
          <div className="flex gap-2">
            <Button className="contact-link post-button" disabled={pending}>Save competition</Button>
            <Button variant="outline" className="contact-link" type="button" disabled={pending} onClick={() => setEditing(null)}>Cancel</Button>
          </div>
        </form>
      )}
    </details>
  );
}
