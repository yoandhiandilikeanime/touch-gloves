import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import FighterAvatar from "./FighterAvatar";
import ImagePicker from "./ImagePicker";
import { useRef, useState, type FormEvent } from "react";
import { Heart, LoaderCircle, MessageCircle } from "lucide-react";
import {
  disciplines, roundActivities, trainingIntensities,
  type TrainingFighter, type TrainingLog,
} from "@/data/mockData";
import Modal from "./Modal";

const fieldClass = "mt-1.5 min-h-10 w-full rounded-lg border border-zinc-800 bg-background px-3 py-2 text-foreground shadow-none";
const timestampFormat = new Intl.DateTimeFormat("en-CA", {
  dateStyle: "medium", timeStyle: "short", timeZone: "America/Toronto",
});

export function LogSession({ author, homeGym, partners, canUpload, initial, onPost, onClose }: {
  author: TrainingFighter;
  homeGym: string;
  partners: TrainingFighter[];
  canUpload: boolean;
  initial?: TrainingLog;
  onPost: (log: TrainingLog, image: File | null) => Promise<boolean>;
  onClose: () => void;
}) {
  const [error, setError] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [posting, setPosting] = useState(false);
  const submitting = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    setError("");
    const fields = new FormData(event.currentTarget);
    const text = (name: string) => String(fields.get(name) ?? "").trim();
    const gym = text("gym");
    const location = text("location");
    if (!gym || !location) {
      setError("Enter a gym name and city or borough.");
      return;
    }
    const taggedIds = fields.getAll("tag");

    submitting.current = true;
    setPosting(true);
    try {
      if (await onPost({
        id: initial?.id ?? crypto.randomUUID(),
        photoUrl: initial?.photoUrl,
        fighter: author,
        timestamp: initial?.timestamp ?? new Date().toISOString(),
        discipline: disciplines[Number(fields.get("discipline"))],
        gym,
        location,
        durationMinutes: Number(fields.get("duration")),
        rounds: Number(fields.get("rounds")),
        roundActivity: roundActivities[Number(fields.get("activity"))],
        intensity: trainingIntensities[Number(fields.get("intensity"))],
        caption: text("caption"),
        taggedPartners: partners.filter(({ id }) => taggedIds.includes(id)),
        kudos: 0,
        respected: false,
        comments: [],
      }, photo)) onClose();
    } finally {
      submitting.current = false;
      setPosting(false);
    }
  }

  return (
    <Modal title={initial ? "Edit Training Log" : "Log Session"} onClose={() => { if (!submitting.current) onClose(); }}>
      <form className="grid gap-3 text-sm" aria-busy={posting} onSubmit={submit}>
        <Label className="block leading-normal">Gym name<Input className={fieldClass} name="gym" defaultValue={initial?.gym ?? homeGym} maxLength={90} required /></Label>
        <Label className="block leading-normal">City or borough<Input className={fieldClass} name="location" defaultValue={initial?.location ?? "Montréal"} maxLength={80} required /></Label>
        <div className="grid grid-cols-2 gap-2">
          <Label className="block leading-normal">
            Discipline
            <select className={fieldClass} name="discipline" defaultValue={initial ? disciplines.indexOf(initial.discipline) : 0}>
              {disciplines.map((discipline, index) => <option key={discipline} value={index}>{discipline}</option>)}
            </select>
          </Label>
          <Label className="block leading-normal">
            Intensity
            <select className={fieldClass} name="intensity" defaultValue={initial ? trainingIntensities.indexOf(initial.intensity) : 0}>
              {trainingIntensities.map((intensity, index) => <option key={intensity} value={index}>{intensity}</option>)}
            </select>
          </Label>
          <Label className="block leading-normal">Duration (min)<Input className={fieldClass} name="duration" defaultValue={initial?.durationMinutes} type="number" min="1" step="1" required /></Label>
          <Label className="block leading-normal">Rounds completed<Input className={fieldClass} name="rounds" defaultValue={initial?.rounds} type="number" min="0" step="1" required /></Label>
        </div>
        <Label className="block leading-normal">
          Round activity
          <select className={fieldClass} name="activity" defaultValue={initial ? roundActivities.indexOf(initial.roundActivity) : 0}>
            {roundActivities.map((activity, index) => <option key={activity} value={index}>{activity}</option>)}
          </select>
        </Label>
        <Label className="block leading-normal">Caption<textarea className={fieldClass} name="caption" defaultValue={initial?.caption} rows={3} maxLength={400} placeholder="What did you work on?" /></Label>
        <fieldset>
          <legend className="mb-2 font-semibold">Tag training partners</legend>
          <div className="flex flex-wrap gap-2">
            {partners.map(({ id, name }) => (
              <Label className="contact-link cursor-pointer gap-2" key={id}><Input type="checkbox" name="tag" value={id} defaultChecked={initial?.taggedPartners.some((partner) => partner.id === id)} />{name}</Label>
            ))}
          </div>
        </fieldset>
        {initial?.photoUrl && !photo && <img src={initial.photoUrl} alt="Current training photo" className="max-h-48 w-full rounded-xl object-cover" />}
        {canUpload && <ImagePicker label={initial?.photoUrl ? "Replace photo (optional)" : "Add Photo (optional)"} file={photo} onChange={setPhoto} disabled={posting} />}
        {error && <p role="alert">{error}</p>}
        <Button className="action" type="submit" disabled={posting}>
          {posting && <LoaderCircle className="animate-spin" aria-hidden="true" />}
          {posting ? photo ? "Uploading photo…" : "Saving…" : initial ? "Save changes" : "Post training log"}
        </Button>
      </form>
    </Modal>
  );
}

function ActivityCard({ log, onOpenFighter, onRespect, onComment, canComment, onDeletePhoto, onEdit, onDelete }: {
  log: TrainingLog;
  onOpenFighter: (id: string) => void;
  onRespect: () => void;
  onComment: (text: string) => Promise<boolean>;
  canComment: () => boolean;
  onDeletePhoto?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  const [commenting, setCommenting] = useState(false);

  async function addComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const text = String(new FormData(form).get("comment") ?? "").trim();
    if (!text) return;

    if (await onComment(text)) form.reset();
  }

  return (
    <article className="stream-row" aria-label={`${log.fighter.name}'s training log`}>
      <header className="flex items-center gap-3">
        <FighterAvatar initials={log.fighter.initials} avatarUrl={log.fighter.avatarUrl} className="size-11" />
        <div className="min-w-0 flex-1">
          <h2 className="leading-tight">
            <Button variant="ghost" className="block h-auto max-w-full truncate p-0 text-left text-base font-bold hover:bg-transparent hover:underline" onClick={() => onOpenFighter(log.fighter.id)}>
              {log.fighter.name}
            </Button>
          </h2>
          <p className="mt-1 text-xs leading-snug text-muted-foreground">
            {log.gym} · {log.location} · <time dateTime={log.timestamp}>{timestampFormat.format(new Date(log.timestamp))}</time>
          </p>
        </div>
        <Badge variant="outline" className="shrink-0 rounded-full text-muted-foreground">{log.discipline}</Badge>
      </header>
      <dl className="activity-stats">
        <div><dt>Duration</dt><dd>{log.durationMinutes}<span>m</span></dd></div>
        <div><dt>{log.roundActivity} rounds</dt><dd>{log.rounds}<span> Rds</span></dd></div>
        <div><dt>Intensity</dt><dd>{log.intensity}</dd></div>
      </dl>
      {log.caption && <p className="wrap-break-word whitespace-pre-wrap text-sm leading-relaxed">{log.caption}</p>}
      {log.photoUrl && (
        <div className="mt-4 -mx-[var(--page-gutter)]">
          <img
            key={log.photoUrl}
            src={log.photoUrl}
            alt={`${log.discipline} training at ${log.gym}`}
            className="aspect-[4/3] max-h-96 w-full object-cover"
            loading="lazy"
            decoding="async"
            onError={(event) => { event.currentTarget.hidden = true; }}
          />
        </div>
      )}
      {onEdit && (
        <div className="mt-2 flex flex-wrap gap-1">
          <Button variant="ghost" size="sm" onClick={onEdit}>Edit log</Button>
          <Button variant="ghost" size="sm" onClick={onDelete}>Delete log</Button>
          {onDeletePhoto && <Button variant="ghost" size="sm" onClick={onDeletePhoto}>Delete photo</Button>}
        </div>
      )}
      {log.taggedPartners.length > 0 && (
        <div className="my-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <span className="text-[var(--muted)]">Trained with</span>
          {log.taggedPartners.map(({ id, name }) => (
            <Button variant="secondary" className="h-auto min-h-7 rounded-full px-2.5 py-1 text-xs hover:underline" key={id} onClick={() => onOpenFighter(id)}>{name}</Button>
          ))}
        </div>
      )}
      <div className="mt-2 flex items-center gap-3">
        <Button
          variant="ghost"
          className="feed-action"
          aria-label={`Respect · ${log.kudos} kudos`}
          aria-pressed={log.respected}
          onClick={onRespect}
        >
          <Heart fill={log.respected ? "currentColor" : "none"} aria-hidden="true" /><span>{log.kudos}</span>
        </Button>
        <Button variant="ghost" className="feed-action" aria-label={`Comments · ${log.comments.length}`} aria-expanded={commenting} onClick={() => { if (commenting || canComment()) setCommenting(!commenting); }}>
          <MessageCircle aria-hidden="true" /><span>{log.comments.length}</span>
        </Button>
      </div>
      {commenting && (
        <div className="mt-3 grid gap-3">
          {log.comments.length > 0 && (
            <ul className="space-y-2 text-sm" aria-label="Comments">
              {log.comments.map((comment) => (
                <li key={comment.id} className="border-t border-zinc-800/80 py-2">
                  <strong>{comment.author}</strong>
                  <p className="wrap-break-word">{comment.text}</p>
                </li>
              ))}
            </ul>
          )}
          <form className="flex flex-wrap items-center gap-2" onSubmit={addComment}>
            <Input className={`${fieldClass} mt-0! min-w-32 flex-1 text-sm`} aria-label="Write a comment" name="comment" placeholder="Write a comment…" maxLength={240} required />
            <Button variant="outline" className="contact-link" type="submit">Post comment</Button>
          </form>
        </div>
      )}
    </article>
  );
}

export default function TrainingFeed({ logs, onRespect, onComment, onOpenFighter, canComment, canManage, onEdit, onDelete, onDeletePhoto }: {
  logs: TrainingLog[];
  onRespect: (log: TrainingLog) => void;
  onComment: (log: TrainingLog, text: string) => Promise<boolean>;
  canComment: () => boolean;
  onOpenFighter: (id: TrainingFighter["id"]) => void;
  canManage: (log: TrainingLog) => boolean;
  onEdit: (log: TrainingLog) => void;
  onDelete: (log: TrainingLog) => void;
  onDeletePhoto: (log: TrainingLog) => void;
}) {
  return (
    <section className="edge-list" aria-label="Training activity">
      {logs.map((log) => (
        <ActivityCard
          key={log.id}
          log={log}
          onOpenFighter={onOpenFighter}
          onRespect={() => onRespect(log)}
          onComment={(text) => onComment(log, text)}
          canComment={canComment}
          onEdit={canManage(log) ? () => onEdit(log) : undefined}
          onDelete={canManage(log) ? () => onDelete(log) : undefined}
          onDeletePhoto={log.photoUrl && canManage(log) ? () => onDeletePhoto(log) : undefined}
        />
      ))}
      {!logs.length && <p className="stream-row text-sm text-muted-foreground">No training posts yet.</p>}
    </section>
  );
}
