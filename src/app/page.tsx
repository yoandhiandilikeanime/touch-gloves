"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import FighterAvatar from "@/components/FighterAvatar";
import ImagePicker from "@/components/ImagePicker";
import dynamic from "next/dynamic";
import { useMemo, useRef, useState, type FormEvent } from "react";
import { BadgeCheck, Bookmark, CalendarDays, ChevronRight, LoaderCircle, List, Map, MapPin, Plus, Search, X } from "lucide-react";
import BottomNav, { type Tab } from "@/components/BottomNav";
import TrainingFeed, { LogSession } from "@/components/TrainingFeed";
import SearchDialog from "@/components/SearchDialog";
import AuthDialog, { type AuthTab } from "@/components/AuthDialog";
import CompetitionEditor from "@/components/CompetitionEditor";
import Modal, { MutationErrorContext } from "@/components/Modal";
import { supabaseConfigured } from "@/lib/supabase";
import { useFighterData } from "@/lib/useFighterData";
import type { ProfileIdentity } from "@/lib/fighterData";
import * as writes from "@/lib/fighterWrites";
import { ContactDisclosure, ContactFields, ContactLinks, contactError, hasContact, readContact } from "@/components/Contact";
import ConnectionsModal, { type ConnectionTab } from "@/components/ConnectionsModal";
import FighterProfile, { CompetitionHistory, Credentials, ProfileSections, SocialStats } from "@/components/FighterProfile";
import { PostSessionDialog, ReviewDialog } from "@/components/SessionDialogs";
import {
  bjjBelts, coaches, disciplines, formatDate, partners, profile, reviews as mockReviews, sessions as mockSessions, sessionTypes, stripeCounts, currentFighterId, currentTrainingFighter, trainingLogs, trainingPartners,
  getConnections, mockFollows, removeFighterFollower, toggleFighterFollow,
  type CompetitionEntry, type ContactInfo, type Discipline, type FighterCredentials, type FightRecord, type Partner, type Session, type SessionReview, type TrainingFighter, type TrainingLog,
} from "@/data/mockData";

const MapView = dynamic(() => import("@/components/MapView"), {
  ssr: false,
  loading: () => <p className="empty">Loading map…</p>,
});

function toggleId(ids: string[], id: string) {
  return ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id];
}

function Filters({ label, options, value, onChange }: {
  label: string;
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="filters" role="group" aria-label={label}>
      {["All", ...options].map((option) => (
        <Button variant="ghost" key={option} aria-pressed={value === option} onClick={() => onChange(option)}>{option}</Button>
      ))}
    </div>
  );
}

function ReviewSummary({ review }: { review: SessionReview }) {
  return (
    <div className="border-t border-[var(--line)] py-2 text-sm">
      <div className="flex flex-wrap items-baseline gap-x-2">
        <strong>{review.author}</strong>
        <span className="text-[var(--muted)]">On time: {review.reliability} · Pace: {review.control}/5 ★</span>
      </div>
      {review.comment && <p className="wrap-break-word">{review.comment}</p>}
    </div>
  );
}

function SessionCard({ session, saved, reviews, onSave, onReview, onEdit, onDelete }: {
  session: Session;
  saved: boolean;
  reviews: SessionReview[];
  onSave: () => void;
  onReview: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  return (
    <Card role="article" className="card">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline" className="rounded-md">{session.discipline}</Badge>
          <Badge variant="secondary" className="rounded-md tabular-nums">{session.type}</Badge>
        </div>
        <Button variant="ghost" className="icon-button" aria-pressed={saved} aria-label={`Save ${session.discipline} ${session.type} at ${session.gym}`} onClick={onSave}>
          <Bookmark size={20} fill={saved ? "currentColor" : "none"} />
        </Button>
      </div>
      <h2 className="wrap-break-word">{session.title ?? session.gym}</h2>
      {session.title && <p className="wrap-break-word">{session.gym}</p>}
      <p className="detail"><MapPin size={16} />{session.address}</p>
      {session.approximateLocation && <p>Approximate map pin</p>}
      {session.notes && <p className="wrap-break-word whitespace-pre-wrap">{session.notes}</p>}
      <div className="card-footer">
        <p className="detail"><CalendarDays size={16} />{formatDate(session.date)} · {session.time}</p>
        <strong>${session.fee}</strong>
      </div>
      <div className="my-3 flex flex-wrap items-start gap-2">
        <ContactDisclosure contact={session.contact} />
        <Button variant="outline" className="contact-link" onClick={onReview}>Leave Review</Button>
        {onEdit && <Button variant="outline" onClick={onEdit}>Edit session</Button>}
        {onDelete && <Button variant="ghost" onClick={onDelete}>Delete session</Button>}
      </div>
      {reviews.length > 0 && (
        <section aria-label="Session reviews">
          <h3 className="mb-1 text-sm font-semibold">Reviews ({reviews.length})</h3>
          {reviews.map((review) => <ReviewSummary key={review.id} review={review} />)}
        </section>
      )}
    </Card>
  );
}

const fieldClass = "mt-1.5 min-h-10 w-full rounded-lg border border-zinc-800 bg-background px-3 py-2 text-foreground shadow-none";
const recordFields = ["wins", "losses", "draws"] as const;
const emptyRecord = { wins: 0, losses: 0, draws: 0 };

function RecordFields({ discipline, label, record }: {
  discipline: Discipline;
  label: "Amateur" | "Pro";
  record: FightRecord;
}) {
  return (
    <fieldset className="mt-3">
      <legend className="font-semibold">{label} record</legend>
      <div className="grid grid-cols-3 gap-2">
        {recordFields.map((field) => (
          <Label key={field} className="block capitalize leading-normal">
            {field}
            <Input className={fieldClass} name={`${discipline}-${label}-${field}`} type="number" min="0" step="1" required defaultValue={record[field]} />
          </Label>
        ))}
      </div>
    </fieldset>
  );
}

function ProfileEditor({ identity, credentials, contact, avatar, onSave, onCancel, onDeleteAvatar }: {
  identity: ProfileIdentity;
  credentials: FighterCredentials;
  contact: ContactInfo;
  avatar?: TrainingFighter;
  onDeleteAvatar: () => void;
  onSave: (identity: ProfileIdentity, credentials: FighterCredentials, contact: ContactInfo, image: File | null) => Promise<boolean>;
  onCancel: () => void;
}) {
  const [belt, setBelt] = useState(credentials.bjjBelt);
  const [error, setError] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const submitting = useRef(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    setError("");
    const fields = new FormData(event.currentTarget);
    const nextContact = readContact(fields);
    const invalidContact = contactError(nextContact);
    if (invalidContact) {
      setError(invalidContact);
      return;
    }
    const readRecord = (discipline: Discipline, label: "Amateur" | "Pro"): FightRecord => ({
      wins: Number(fields.get(`${discipline}-${label}-wins`)),
      losses: Number(fields.get(`${discipline}-${label}-losses`)),
      draws: Number(fields.get(`${discipline}-${label}-draws`)),
    });
    const recordsByDiscipline = disciplines.filter((discipline) => fields.has(`show-${discipline}`)).map((discipline) => {
      const pro = readRecord(discipline, "Pro");
      return {
        discipline,
        amateur: readRecord(discipline, "Amateur"),
        pro: recordFields.some((field) => pro[field] > 0) ? pro : null,
      };
    });
    const name = String(fields.get("name")).trim();
    if (!name) {
      setError("Enter your name.");
      return;
    }
    const stance = fields.get("stance");
    submitting.current = true;
    setSaving(true);
    try {
      await onSave({
        name,
        gym: String(fields.get("gym")).trim(),
        weight: Number(fields.get("weight")) || null,
        height: Number(fields.get("height")) || null,
        stance: stance === "Orthodox" || stance === "Southpaw" ? stance : null,
      }, {
        experienceYears: Number(fields.get("years")),
        bjjBelt: belt,
        bjjStripes: stripeCounts[Number(fields.get("stripes"))],
        recordsByDiscipline,
      }, nextContact, photo);
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  return (
    <form id="profile-editor" className="mt-3 rounded-lg border border-[var(--line)] p-3 text-sm" aria-busy={saving} onSubmit={save} onInvalid={(event) => {
      const group = (event.target as HTMLElement).closest("details");
      if (group) group.open = true;
    }}>
      {avatar && (
        <div className="mb-4">
          <ImagePicker label="Profile picture" avatar={avatar} file={photo} onChange={setPhoto} disabled={saving} />
          {avatar.avatarUrl && !photo && <Button type="button" variant="ghost" className="mt-2" disabled={saving} onClick={onDeleteAvatar}>Delete profile picture</Button>}
        </div>
      )}
      <div className="mb-3 grid gap-2">
        <Label className="block leading-normal">Name<Input className={fieldClass} name="name" defaultValue={identity.name} maxLength={90} required /></Label>
        <Label className="block leading-normal">Home gym<Input className={fieldClass} name="gym" defaultValue={identity.gym} maxLength={90} /></Label>
        <div className="grid grid-cols-2 gap-2">
          <Label className="block leading-normal">Weight (kg)<Input className={fieldClass} name="weight" type="number" min="1" max="999.9" step="0.1" defaultValue={identity.weight ?? ""} /></Label>
          <Label className="block leading-normal">Height (cm)<Input className={fieldClass} name="height" type="number" min="1" max="300" defaultValue={identity.height ?? ""} /></Label>
        </div>
        <Label className="block leading-normal">Stance<select className={fieldClass} name="stance" defaultValue={identity.stance ?? ""}>
          <option value="">Select stance</option><option>Orthodox</option><option>Southpaw</option>
        </select></Label>
      </div>
      <Label className="block">
        Years of experience
        <Input className={fieldClass} name="years" type="number" min="0" step="1" required defaultValue={credentials.experienceYears} />
      </Label>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Label className="block leading-normal">
          BJJ belt
          <select className={fieldClass} value={belt} onChange={(event) => setBelt(bjjBelts[event.currentTarget.selectedIndex])}>
            {bjjBelts.map((rank) => <option key={rank}>{rank}</option>)}
          </select>
        </Label>
        <Label className="block leading-normal">
          Stripes
          <select className={fieldClass} name="stripes" disabled={belt === "None"} defaultValue={credentials.bjjStripes ?? 0}>
            {stripeCounts.map((count) => <option key={count}>{count}</option>)}
          </select>
        </Label>
      </div>
      <div className="mt-4 space-y-2">
        <h4 className="font-semibold">Records by discipline</h4>
        <p>Use all zeros for a discipline with no pro fights.</p>
        {disciplines.map((discipline) => {
          const record = credentials.recordsByDiscipline.find((item) => item.discipline === discipline);
          return (
            <details className="rounded-md border border-[var(--line)] p-2" key={discipline}>
              <summary className="cursor-pointer font-semibold">{discipline}</summary>
              <Label className="mt-2 flex items-center gap-2">
                <Input name={`show-${discipline}`} type="checkbox" defaultChecked={Boolean(record)} />Show on my profile
              </Label>
              <RecordFields discipline={discipline} label="Amateur" record={record?.amateur ?? emptyRecord} />
              <RecordFields discipline={discipline} label="Pro" record={record?.pro ?? emptyRecord} />
            </details>
          );
        })}
      </div>
      <div className="mt-4"><ContactFields contact={contact} /></div>
      {error && <p role="alert">{error}</p>}
      <div className="grid grid-cols-2 gap-2">
        <Button className="action" type="submit" disabled={saving}>
          {saving && <LoaderCircle className="animate-spin" aria-hidden="true" />}
          {saving ? photo ? "Uploading photo…" : "Saving…" : "Save changes"}
        </Button>
        <Button variant="outline" className="action" type="button" disabled={saving} onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}

const emptyIdentity: ProfileIdentity = { name: "", gym: "", weight: null, height: null, stance: null };
const emptyCredentials: FighterCredentials = { experienceYears: 0, bjjBelt: "None", recordsByDiscipline: [] };
const demoDirectory = [{ ...profile, discipline: profile.disciplines[0] }, ...partners];

function fighterBio(fighter: ProfileIdentity, experience: string) {
  return [fighter.weight && `${fighter.weight} kg`, fighter.height && `${fighter.height} cm`, fighter.stance, experience].filter(Boolean).join(" · ");
}

export default function Home() {
  const data = useFighterData();
  const { snapshot, user, mutate, setActionError } = data;
  const [authTab, setAuthTab] = useState<AuthTab | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [logging, setLogging] = useState(false);
  const [editingLog, setEditingLog] = useState<TrainingLog | null>(null);
  const [focusedSessionId, setFocusedSessionId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("Feed");
  const [discipline, setDiscipline] = useState("All");
  const [type, setType] = useState("All");
  const [view, setView] = useState<"List" | "Map">("List");
  const [requested, setRequested] = useState<string[]>([]);
  const [going, setGoing] = useState<string[]>([]);
  const [saved, setSaved] = useState<string[]>(profile.savedSessions);
  const [demoCredentials, setDemoCredentials] = useState<FighterCredentials>(profile);
  const [demoIdentity, setDemoIdentity] = useState<ProfileIdentity>(profile);
  const [demoHistory, setDemoHistory] = useState<CompetitionEntry[]>(profile.competitionHistory);
  const [editing, setEditing] = useState(false);
  const [selectedFighterId, setSelectedFighter] = useState<string | null>(null);
  const [demoGraph, setDemoGraph] = useState(mockFollows);
  const [connections, setConnections] = useState<{ ownerId: string; initialTab: ConnectionTab } | null>(null);
  const [demoContact, setDemoContact] = useState<ContactInfo>(profile);
  const [demoSessions, setDemoSessions] = useState(mockSessions);
  const [demoReviews, setDemoReviews] = useState(mockReviews);
  const [demoLogs, setDemoLogs] = useState(trainingLogs);
  const [posting, setPosting] = useState(false);
  const [editingSession, setEditingSession] = useState<Session | null>(null);
  const [deletion, setDeletion] = useState<{ title: string; detail: string; execute: () => Promise<boolean> } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const deletingRef = useRef(false);
  const [reviewSession, setReviewSession] = useState<Session | null>(null);
  const viewerId = user?.id ?? (supabaseConfigured ? "" : currentFighterId);
  const liveOwn = snapshot?.fighters.find(({ id }) => id === viewerId);
  const identity = supabaseConfigured ? liveOwn?.identity ?? emptyIdentity : demoIdentity;
  const credentials = supabaseConfigured ? liveOwn ?? emptyCredentials : demoCredentials;
  const contact = supabaseConfigured ? liveOwn?.contact ?? {} : demoContact;
  const history = supabaseConfigured ? liveOwn?.competitionHistory ?? [] : demoHistory;
  const author: TrainingFighter = supabaseConfigured ? snapshot?.people.find(({ id }) => id === viewerId) ?? { id: viewerId, name: "Fighter", initials: "F" }
    : { ...currentTrainingFighter, name: demoIdentity.name, initials: demoIdentity.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() };
  const demoRoster = [{ ...demoDirectory[0], name: demoIdentity.name, gym: demoIdentity.gym, discipline: demoCredentials.recordsByDiscipline[0]?.discipline ?? "MMA" as const }, ...partners];
  const liveDirectory = snapshot?.fighters ?? [];
  const showDemoDirectory = !supabaseConfigured || Boolean(snapshot && !liveDirectory.length);
  const roster = showDemoDirectory ? demoRoster : liveDirectory;
  const people = showDemoDirectory ? [supabaseConfigured ? currentTrainingFighter : author, ...trainingPartners] : snapshot?.people ?? [];
  const partnerCards = showDemoDirectory ? partners : liveDirectory.filter(({ id }) => id !== viewerId);
  const selectedFighter: Partner | undefined = liveDirectory.find(({ id }) => id === selectedFighterId)
    ?? partners.find(({ id }) => id === selectedFighterId);
  const followGraph = supabaseConfigured ? snapshot?.graph ?? {} : demoGraph;
  const ownConnections = getConnections(followGraph, viewerId);
  const useDemoSessions = !supabaseConfigured || Boolean(snapshot && !snapshot.sessions.length);
  const sessions = useDemoSessions ? demoSessions : snapshot?.sessions ?? [];
  const reviews = useDemoSessions ? demoReviews : snapshot?.reviews ?? [];
  const logs = !supabaseConfigured || (snapshot && !snapshot.logs.length) ? demoLogs : snapshot?.logs ?? [];
  const ownReviews = reviews.filter((review) => supabaseConfigured ? review.authorId === viewerId : review.authorId === currentFighterId || review.author === author.name);

  function canWrite() {
    setActionError("");
    if (!supabaseConfigured) return true;
    if (!data.authReady) return false;
    if (!user) {
      openAuth("sign-in");
      return false;
    }
    return true;
  }

  function requireLiveRow(exists: boolean) {
    if (!canWrite()) return false;
    if (!supabaseConfigured || exists) return true;
    setActionError("This sample is for browsing. Choose a live item or create your own.");
    return false;
  }

  function openFighter(id: string) {
    setConnections(null);
    setActionError("");
    if (id === viewerId || id === currentFighterId) {
      setSelectedFighter(null);
      changeTab("Profile");
      return;
    }
    setSelectedFighter(id);
  }

  function toggleFollow(id: string) {
    if (!requireLiveRow(liveDirectory.some((item) => item.id === id))) return;
    if (user) {
      void mutate(() => writes.setFollow(user.id, id, !ownConnections.followingIds.includes(id)));
    } else {
      setDemoGraph((graph) => toggleFighterFollow(graph, currentFighterId, id));
    }
  }

  function removeFollower(id: string) {
    if (!canWrite()) return;
    if (user) void mutate(() => writes.removeFollower(id));
    else setDemoGraph((graph) => removeFighterFollower(graph, currentFighterId, id));
  }

  function changeTab(nextTab: Tab) {
    setActionError("");
    setTab(nextTab);
    setEditing(false);
    window.scrollTo(0, 0);
  }

  async function postSession(session: Session) {
    if (!canWrite()) return false;
    if (user && !await mutate(() => writes.createSession(user.id, session))) return false;
    if (!supabaseConfigured) setDemoSessions((current) => [...current, { ...session, hostId: viewerId }]);
    setDiscipline("All");
    setType("All");
    setFocusedSessionId(null);
    setPosting(false);
    return true;
  }

  async function editSession(session: Session) {
    if (!canWrite() || !viewerId || session.hostId !== viewerId) return false;
    if (user && !await mutate(() => writes.updateSession(user.id, session))) return false;
    if (!supabaseConfigured) setDemoSessions((current) => current.map((item) => item.id === session.id ? session : item));
    setEditingSession(null);
    return true;
  }

  function confirmSessionDeletion(session: Session) {
    if (!viewerId || session.hostId !== viewerId) return;
    setActionError("");
    setDeletion({
      title: "Delete session?",
      detail: `${session.title ?? session.gym} and its reviews will be removed.`,
      execute: async () => {
        if (user && !await mutate(() => writes.deleteSession(user.id, session.id))) return false;
        if (!supabaseConfigured) {
          setDemoSessions((current) => current.filter(({ id }) => id !== session.id));
          setDemoReviews((current) => current.filter(({ sessionId }) => sessionId !== session.id));
        }
        setSaved((current) => current.filter((id) => id !== session.id));
        setFocusedSessionId((current) => current === session.id ? null : current);
        return true;
      },
    });
  }

  function confirmAvatarDeletion() {
    const url = author.avatarUrl;
    if (!user || !url) return;
    setActionError("");
    setDeletion({
      title: "Delete profile picture?",
      detail: "Your profile will show your initials.",
      execute: () => mutate(() => writes.deleteAvatar(user.id, url)),
    });
  }

  function confirmPhotoDeletion(log: TrainingLog) {
    const url = log.photoUrl;
    if (!user || user.id !== log.fighter.id || !url) return;
    setActionError("");
    setDeletion({
      title: "Delete training photo?",
      detail: "Your training log, kudos, and comments will stay visible.",
      execute: () => mutate(() => writes.deleteTrainingPhoto(user.id, log.id, url)),
    });
  }

  async function confirmDeletion() {
    if (!deletion || deletingRef.current) return;
    deletingRef.current = true;
    setDeleting(true);
    try {
      if (await deletion.execute()) setDeletion(null);
    } finally {
      deletingRef.current = false;
      setDeleting(false);
    }
  }

  function openReview(session: Session) {
    if (requireLiveRow(Boolean(session.hostId))) setReviewSession(session);
  }

  async function reviewSessionLog(review: SessionReview) {
    if (!reviewSession || !requireLiveRow(Boolean(reviewSession.hostId))) return;
    if (user && !await mutate(() => writes.createReview(user.id, reviewSession, review))) return;
    if (!supabaseConfigured) setDemoReviews((current) => [...current, { ...review, authorId: currentFighterId }]);
    setReviewSession(null);
  }

  async function saveProfile(nextIdentity: ProfileIdentity, nextCredentials: FighterCredentials, nextContact: ContactInfo, image: File | null) {
    if (!canWrite()) return false;
    if (user && !await mutate(() => writes.saveProfile(user.id, nextIdentity, nextCredentials, nextContact, image))) return false;
    if (!supabaseConfigured) {
      setDemoIdentity(nextIdentity);
      setDemoCredentials(nextCredentials);
      setDemoContact(nextContact);
    }
    setEditing(false);
    return true;
  }

  async function saveCompetition(entry: CompetitionEntry) {
    if (!canWrite()) return false;
    if (user) return mutate(() => writes.saveCompetition(user.id, entry));
    setDemoHistory((current) => [...current.filter(({ id }) => id !== entry.id), entry]);
    return true;
  }

  async function removeCompetition(id: string) {
    if (!canWrite()) return false;
    if (user) return mutate(() => writes.deleteCompetition(user.id, id));
    setDemoHistory((current) => current.filter((entry) => entry.id !== id));
    return true;
  }

  async function postLog(log: TrainingLog, image: File | null) {
    if (!canWrite()) return false;
    if (user) return mutate(() => writes.createTrainingLog(user.id, log, image));
    setDemoLogs((current) => [log, ...current]);
    return true;
  }

  function canManageLog(log: TrainingLog) {
    return Boolean(viewerId && log.fighter.id === viewerId &&
      (user || (!supabaseConfigured && !trainingLogs.some(({ id }) => id === log.id))));
  }

  function openLogEditor(log: TrainingLog) {
    if (!canManageLog(log)) return;
    setActionError("");
    setEditingLog(log);
  }

  async function editLog(log: TrainingLog, image: File | null) {
    if (!canManageLog(log) || !canWrite()) return false;
    if (user) return mutate(() => writes.updateTrainingLog(user.id, log, image));
    setDemoLogs((current) => current.map((item) => item.id === log.id
      ? { ...log, kudos: item.kudos, respected: item.respected, comments: item.comments }
      : item));
    return true;
  }

  function confirmLogDeletion(log: TrainingLog) {
    if (!canManageLog(log)) return;
    setActionError("");
    setDeletion({
      title: "Delete training log?",
      detail: "This permanently removes the log, its photo, kudos, and comments.",
      execute: async () => {
        if (user) return mutate(() => writes.deleteTrainingLog(user.id, log));
        setDemoLogs((current) => current.filter(({ id }) => id !== log.id));
        return true;
      },
    });
  }

  function respectLog(log: TrainingLog) {
    if (!requireLiveRow(Boolean(snapshot?.logs.some(({ id }) => id === log.id)))) return;
    if (user) {
      void mutate(() => writes.setKudos(user.id, log));
    } else {
      setDemoLogs((current) => current.map((item) => item.id === log.id
        ? { ...item, respected: !item.respected, kudos: item.kudos + (item.respected ? -1 : 1) }
        : item));
    }
  }

  async function commentOnLog(log: TrainingLog, body: string) {
    if (!requireLiveRow(Boolean(snapshot?.logs.some(({ id }) => id === log.id)))) return false;
    if (user) return mutate(() => writes.createComment(user.id, log.id, body));
    const comment = { id: crypto.randomUUID(), author: author.name, text: body };
    setDemoLogs((current) => current.map((item) => item.id === log.id ? { ...item, comments: [...item.comments, comment] } : item));
    return true;
  }

  function openAuth(mode: AuthTab) {
    setActionError("");
    setAuthTab(mode);
  }

  async function signOut() {
    if (!await data.signOut()) return;
    setAuthTab(null);
    setEditing(false);
    setConnections(null);
    setSelectedFighter(null);
    setSaved([]);
    setRequested([]);
    setGoing([]);
  }

  const results = useMemo(() => sessions.filter((session) =>
    (!focusedSessionId || session.id === focusedSessionId) &&
    (discipline === "All" || session.discipline === discipline) && (type === "All" || session.type === type)
  ), [sessions, discipline, type, focusedSessionId]);

  function renderSessions(items: Session[]) {
    return <div className="card-grid">{items.map((session) => (
      <SessionCard
        key={session.id}
        session={session}
        saved={saved.includes(session.id)}
        reviews={reviews.filter((review) => review.sessionId === session.id)}
        onSave={() => setSaved((ids) => toggleId(ids, session.id))}
        onReview={() => openReview(session)}
        onEdit={viewerId && session.hostId === viewerId ? () => { setActionError(""); setEditingSession(session); } : undefined}
        onDelete={viewerId && session.hostId === viewerId ? () => confirmSessionDeletion(session) : undefined}
      />
    ))}</div>;
  }

  function showSearchSession(id: string) {
    setSearchOpen(false);
    setFocusedSessionId(id);
    setDiscipline("All");
    setType("All");
    setView("List");
    changeTab("Explore");
  }

  function renderPosts(items: TrainingLog[]) {
    return <TrainingFeed logs={items} onRespect={respectLog} onComment={commentOnLog} onOpenFighter={openFighter} canComment={canWrite} canManage={canManageLog} onEdit={openLogEditor} onDelete={confirmLogDeletion} onDeletePhoto={confirmPhotoDeletion} />;
  }

  function renderReviews(items: SessionReview[]) {
    if (!items.length) return <p className="py-5 text-sm text-muted-foreground">No reviews yet.</p>;

    return items.map((review) => {
      const session = sessions.find(({ id }) => id === review.sessionId);
      return (
        <section className="border-b border-zinc-800/80 py-4" key={review.id}>
          <h3 className="text-sm font-bold">{session?.title ?? session?.gym ?? "Session review"}</h3>
          <ReviewSummary review={review} />
        </section>
      );
    });
  }

  return (
    <MutationErrorContext.Provider value={data.actionError}>
      <header className="site-header">
        <div>
          <span className="brand">Touch Gloves</span>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="header-icon" aria-label="Search" aria-haspopup="dialog" onClick={() => setSearchOpen(true)}>
              <Search aria-hidden="true" />
            </Button>
            <Button variant="outline" size="icon" className="header-icon" aria-haspopup="dialog" aria-label={tab === "Feed" ? "Log Session" : "Post Session"} onClick={() => {
              if (!canWrite()) return;
              if (tab === "Feed") setLogging(true);
              else setPosting(true);
            }}>
              <Plus aria-hidden="true" />
            </Button>
            {supabaseConfigured && data.authReady && !user && (
              <Button variant="outline" className="ml-1 rounded-full" onClick={() => openAuth("sign-in")}>Sign In</Button>
            )}
          </div>
        </div>
      </header>
      <main className={tab === "Coaches" || tab === "Explore" ? undefined : "narrow-main"}>
        {data.loadError && (
          <Card className="card mt-3" role="alert">
            <p>Could not load Supabase data. {data.loadError}</p>
            <Button variant="outline" className="contact-link" onClick={() => void data.refresh()}>Retry</Button>
          </Card>
        )}
        {data.actionError && <p className="mt-3 text-red-300" role="alert">{data.actionError}</p>}
        {supabaseConfigured && !snapshot && !data.loadError && <p className="mt-3 text-sm text-[var(--muted)]" role="status">Loading Touch Gloves…</p>}
        {tab === "Feed" && (
          <>
            <h1 className="page-heading">Feed</h1>
            {renderPosts(logs)}
          </>
        )}

        {tab === "Explore" && (
          <section aria-labelledby="explore-title">
            <div className="explore-toolbar">
              <div className="explore-toolbar-title">
                <h1 id="explore-title" className="page-heading">Explore</h1>
                <div className="view-toggle" role="group" aria-label="Session view">
                  <Button variant="ghost" aria-pressed={view === "List"} onClick={() => setView("List")}><List size={16} />List</Button>
                  <Button variant="ghost" aria-pressed={view === "Map"} onClick={() => setView("Map")}><Map size={16} />Map</Button>
                </div>
              </div>
              <div className="filter-panel">
                <Filters label="Discipline" options={disciplines} value={discipline} onChange={(value) => { setFocusedSessionId(null); setDiscipline(value); }} />
                <Filters label="Session type" options={sessionTypes} value={type} onChange={(value) => { setFocusedSessionId(null); setType(value); }} />
              </div>
            </div>
            <div className="results-bar">
              <span aria-live="polite" className="text-xs font-semibold tracking-wide text-muted-foreground">{results.length} {results.length === 1 ? "session" : "sessions"}</span>
              {focusedSessionId && (
                <Button variant="ghost" size="sm" onClick={() => setFocusedSessionId(null)}><X aria-hidden="true" />Clear search result</Button>
              )}
            </div>
            {results.length === 0 && view === "List" && <p className="empty">No sessions match these filters.</p>}
            {view === "Map" ? <div className="map-stage"><MapView sessions={results} onReview={openReview} /></div> : renderSessions(results)}
          </section>
        )}

        {tab === "Partners" && (
          <>
            <h1 className="page-heading">Partners</h1>
            <div className="edge-list">
              {partnerCards.map((partner) => {
                const initials = partner.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
                const hasRequested = requested.includes(partner.id);
                return (
                  <article className="stream-row" key={partner.id}>
                    <div className="flex items-start gap-3">
                      <FighterAvatar initials={initials} avatarUrl={partner.avatarUrl} className="size-11" />
                      <div className="min-w-0 flex-1">
                        <h2>
                          <Button variant="ghost" className="h-auto justify-start gap-1 whitespace-normal p-0 text-left text-base font-bold hover:bg-transparent hover:underline" aria-haspopup="dialog" onClick={() => openFighter(partner.id)}>
                            {partner.name}<ChevronRight className="text-muted-foreground" aria-hidden="true" />
                          </Button>
                        </h2>
                        <p className="mt-1 text-xs leading-snug text-muted-foreground">{[partner.gym, fighterBio(partner, "")].filter(Boolean).join(" · ")}</p>
                      </div>
                      <Badge variant="outline" className="shrink-0 rounded-full text-muted-foreground">{partner.discipline}</Badge>
                    </div>
                    <Credentials {...partner} scrollable />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm text-muted-foreground">
                        {[partner.availability, partner.experience, partner.intensity].filter(Boolean).join(" · ")}
                      </p>
                      <Button variant="outline" className="rounded-full" aria-pressed={hasRequested} onClick={() => setRequested((ids) => toggleId(ids, partner.id))}>
                        {hasRequested ? "Requested" : "Request Rounds"}
                      </Button>
                    </div>
                    {hasRequested && <ContactLinks contact={partner.contact} />}
                  </article>
                );
              })}
              {!partnerCards.length && <p className="stream-row text-sm text-muted-foreground">No training partners yet.</p>}
            </div>
          </>
        )}

        {tab === "Coaches" && (
          <section>
            <h1 className="page-heading">Coaches &amp; seminars</h1>
            <div className="card-grid">
              {coaches.map((coach) => (
                <Card role="article" className="card" key={coach.id}>
                  {coach.verified && <Badge variant="outline" className="rounded-md"><BadgeCheck size={15} />Verified</Badge>}
                  <h2>{coach.name}</h2>
                  <p>{coach.specialty}</p>
                  <p className="detail"><MapPin size={16} />{coach.gym}</p>
                  <p className="detail"><CalendarDays size={16} />{formatDate(coach.date)} · {coach.time}</p>
                  <p className="rate">{coach.rate}</p>
                  <Button className="action" aria-pressed={going.includes(coach.id)} onClick={() => setGoing((ids) => toggleId(ids, coach.id))}>
                    {going.includes(coach.id) ? "Going" : "RSVP"}
                  </Button>
                </Card>
              ))}
            </div>
          </section>
        )}

        {tab === "Profile" && supabaseConfigured && !user && (
          <section className="max-w-sm pb-6">
            <h1 className="page-heading">Your fighter profile</h1>
            <p className="mb-5 text-sm text-muted-foreground">Sign in or create an account to log training, connect with fighters, and manage your profile.</p>
            <div className="grid grid-cols-2 gap-2">
              <Button className="primary-cta" disabled={!data.authReady} onClick={() => openAuth("sign-in")}>Sign In</Button>
              <Button variant="outline" className="h-11 rounded-xl" disabled={!data.authReady} onClick={() => openAuth("create-account")}>Create Account</Button>
            </div>
          </section>
        )}
        {tab === "Profile" && (!supabaseConfigured || user) && (
          <section className="athletic-profile" aria-label="Athletic fighter profile">
            <div className="profile-overview">
              <FighterAvatar initials={author.initials} avatarUrl={author.avatarUrl} className="size-20 sm:size-24" fallbackClassName="text-2xl font-extrabold" />
              <SocialStats {...ownConnections} onOpen={(initialTab) => setConnections({ ownerId: viewerId, initialTab })} />
            </div>
            <div className="profile-bio">
              <h1>{identity.name || "Your fighter profile"}</h1>
              <p>{fighterBio(identity, supabaseConfigured ? liveOwn?.experience ?? "" : profile.experience)}</p>
              {identity.gym && <p className="detail"><MapPin size={14} aria-hidden="true" />{identity.gym}</p>}
            </div>
            <Button className="primary-cta w-full" disabled={data.busy} aria-expanded={editing} aria-controls={editing ? "profile-editor" : undefined} onClick={() => setEditing(!editing)}>
              Edit Profile
            </Button>
            <Credentials {...credentials} scrollable />
            {editing && (
              <ProfileEditor identity={identity} credentials={credentials} contact={contact} avatar={user ? author : undefined} onDeleteAvatar={confirmAvatarDeletion} onSave={saveProfile} onCancel={() => setEditing(false)} />
            )}
            {(hasContact(contact) || user) && (
              <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
                {hasContact(contact) ? <ContactDisclosure contact={contact} /> : <span />}
                {user && <Button variant="ghost" disabled={data.busy} onClick={() => void signOut()}>Sign Out</Button>}
              </div>
            )}
            <ProfileSections
              posts={
                <>
                  {renderPosts(logs.filter((log) => log.fighter.id === viewerId))}
                  <section aria-labelledby="saved-sessions">
                    <h2 id="saved-sessions" className="saved-heading">Saved sessions</h2>
                    {saved.length ? renderSessions(sessions.filter((session) => saved.includes(session.id))) : <p className="empty">Save sessions from Explore to see them here.</p>}
                  </section>
                </>
              }
              history={
                <>
                  <CompetitionHistory entries={history} />
                  <CompetitionEditor entries={history} onSave={saveCompetition} onRemove={removeCompetition} />
                </>
              }
              reviews={
                <>
                  <dl className="ratings">
                    <div><dt>Reliability</dt><dd>{supabaseConfigured ? liveOwn?.reliability ?? "—" : profile.reliability}</dd></div>
                    <div><dt>Sparring control</dt><dd>{supabaseConfigured ? liveOwn?.control ?? "—" : profile.control}</dd></div>
                  </dl>
                  {renderReviews(ownReviews)}
                </>
              }
            />
          </section>
        )}
      </main>
      {connections ? (
        <ConnectionsModal
          {...connections}
          graph={followGraph}
          viewerId={viewerId}
          fighters={people}
          fighterProfiles={roster}
          onOpenFighter={openFighter}
          onFollow={toggleFollow}
          onRemove={removeFollower}
          onClose={() => setConnections(null)}
        />
      ) : selectedFighter && (
        <FighterProfile
          key={selectedFighter.id}
          fighter={selectedFighter}
          counts={getConnections(followGraph, selectedFighter.id)}
          following={ownConnections.followingIds.includes(selectedFighter.id)}
          friends={ownConnections.friendIds.includes(selectedFighter.id)}
          onFollow={() => toggleFollow(selectedFighter.id)}
          onOpenConnections={(initialTab) => setConnections({ ownerId: selectedFighter.id, initialTab })}
          onClose={() => setSelectedFighter(null)}
          posts={renderPosts(logs.filter((log) => log.fighter.id === selectedFighter.id))}
          reviews={renderReviews(reviews.filter((review) => sessions.some((session) => session.id === review.sessionId && session.hostId === selectedFighter.id)))}
        />
      )}
      {searchOpen && (
        <SearchDialog fighters={roster} sessions={sessions} onClose={() => setSearchOpen(false)} onSession={showSearchSession} onFighter={(id) => {
          setSearchOpen(false);
          openFighter(id);
        }} />
      )}
      {logging && <LogSession author={author} homeGym={identity.gym} canUpload={Boolean(user)} partners={supabaseConfigured ? people.filter(({ id }) => id !== viewerId) : trainingPartners} onPost={postLog} onClose={() => setLogging(false)} />}
      {editingLog && <LogSession
        key={editingLog.id}
        initial={editingLog}
        author={author}
        homeGym={identity.gym}
        canUpload={Boolean(user)}
        partners={supabaseConfigured ? people.filter(({ id }) => id !== viewerId) : trainingPartners}
        onPost={editLog}
        onClose={() => setEditingLog(null)}
      />}
      {posting && <PostSessionDialog sessions={sessions} contact={contact} onPost={postSession} onClose={() => setPosting(false)} />}
      {editingSession && <PostSessionDialog key={editingSession.id} sessions={sessions} contact={editingSession.contact ?? {}} initial={editingSession} onPost={editSession} onClose={() => setEditingSession(null)} />}
      {deletion && (
        <Modal title={deletion.title} onClose={() => { if (!deletingRef.current) setDeletion(null); }}>
          <p className="text-sm text-muted-foreground">{deletion.detail}</p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" disabled={deleting} onClick={() => setDeletion(null)}>Cancel</Button>
            <Button variant="destructive" disabled={deleting} onClick={() => void confirmDeletion()}>{deleting ? "Deleting…" : "Delete"}</Button>
          </div>
        </Modal>
      )}
      {reviewSession && (
        <ReviewDialog
          session={reviewSession}
          author={author.name}
          onReview={reviewSessionLog}
          onClose={() => setReviewSession(null)}
        />
      )}
      {authTab && !user && <AuthDialog key={authTab} initialTab={authTab} onClose={() => setAuthTab(null)} />}
      <BottomNav active={tab} onChange={changeTab} />
    </MutationErrorContext.Provider>
  );
}
