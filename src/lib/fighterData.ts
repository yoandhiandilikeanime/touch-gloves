import type { PostgrestError } from "@supabase/supabase-js";
import {
  bjjBelts, disciplines, getConnections, stripeCounts,
  type CompetitionEntry, type ContactInfo, type Discipline, type FightRecord, type FighterCredentials, type FollowGraph,
  type Partner, type Session, type SessionReview, type TrainingFighter, type TrainingLog,
} from "@/data/mockData";
import { supabase } from "./supabase";
import { publicImageUrl } from "./storageImages";

export type ProfileIdentity = {
  name: string;
  gym: string;
  weight: number | null;
  height: number | null;
  stance: Partner["stance"] | null;
};

type ProfileRow = {
  avatar_url?: string | null;
  id: string;
  name: string;
  home_gym: string;
  weight_kg: number | null;
  height: number | null;
  stance: ProfileIdentity["stance"];
  experience_years: number;
  bjj_belt: FighterCredentials["bjjBelt"];
  bjj_stripes: NonNullable<FighterCredentials["bjjStripes"]>;
  records_by_discipline: unknown;
  instagram: string;
  phone: string;
  facebook: string;
  reliability_score: number | null;
  control_rating: number | null;
};

type HistoryRow = Omit<CompetitionEntry, "eventName" | "method"> & {
  profile_id: string;
  event_name: string;
  method: string | null;
};

type SessionRow = {
  id: string;
  host_id: string;
  title: string;
  session_type: Session["type"];
  discipline: Discipline;
  gym_name: string;
  address: string;
  lat: number;
  lng: number;
  approximate_location: boolean;
  date_time: string;
  drop_in_fee: number;
  notes: string;
  contact_info: unknown;
};

type ReviewRow = {
  id: string;
  session_id: string;
  reviewer_id: string;
  reliability_status: "On time" | "Late" | "No-show";
  control_rating: SessionReview["control"];
  comment: string;
};

type LogRow = {
  photo_url?: string | null;
  id: string;
  author_id: string;
  discipline: Discipline;
  gym_name: string;
  location: string;
  duration_min: number;
  rounds: number;
  round_activity: TrainingLog["roundActivity"];
  intensity: TrainingLog["intensity"];
  caption: string;
  tagged_partners: string[];
  created_at: string;
};

type FollowRow = { follower_id: string; following_id: string };
type KudosRow = { log_id: string; user_id: string };
type CommentRow = { id: string; log_id: string; author_id: string; body: string };

function object(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? value as Record<string, unknown> : {};
}

function fightRecord(value: unknown): FightRecord {
  const fields = object(value);
  const count = (n: unknown) => typeof n === "number" && Number.isSafeInteger(n) && n >= 0 ? n : 0;
  return { wins: count(fields.wins), losses: count(fields.losses), draws: count(fields.draws) };
}

function credentials(row: ProfileRow): FighterCredentials {
  const stored = Array.isArray(row.records_by_discipline) ? row.records_by_discipline.map(object) : [];
  return {
    experienceYears: row.experience_years,
    bjjBelt: bjjBelts.includes(row.bjj_belt) ? row.bjj_belt : "None",
    bjjStripes: stripeCounts.includes(row.bjj_stripes) ? row.bjj_stripes : 0,
    recordsByDiscipline: disciplines.flatMap((discipline) => {
      const record = stored.find((item) => item.discipline === discipline);
      return record ? [{ discipline, amateur: fightRecord(record.amateur), pro: record.pro ? fightRecord(record.pro) : null }] : [];
    }),
  };
}

function contact(value: unknown): ContactInfo {
  const fields = object(value);
  return {
    instagram: typeof fields.instagram === "string" ? fields.instagram : "",
    phone: typeof fields.phone === "string" ? fields.phone : "",
    facebook: typeof fields.facebook === "string" ? fields.facebook : "",
  };
}

const dateParts = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Toronto", year: "numeric", month: "2-digit", day: "2-digit",
});
const clock = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Toronto", hour: "numeric", minute: "2-digit", hour12: true,
});
const timeParts = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Toronto", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

export function montrealTimeInput(dateTime?: string) {
  return dateTime ? timeParts.format(new Date(dateTime)) : "";
}

export function montrealDateTime(date: string, time: string) {
  const wallClock = Date.parse(`${date}T${time}:00Z`);
  for (const offset of [4, 5]) {
    const instant = new Date(wallClock + offset * 3600000);
    if (Number.isFinite(instant.valueOf()) && dateParts.format(instant) === date && timeParts.format(instant) === time) {
      return instant.toISOString();
    }
  }
  throw new Error("Choose a valid Montréal date and time.");
}

type Table = "profiles" | "competition_history" | "sessions" | "reviews" | "follows" | "training_logs" | "log_kudos" | "log_comments";

async function readRows<Row>(table: Table, keys: string[]) {
  if (!supabase) return [];
  const rows: Row[] = [];
  const pageSize = 500;
  for (let start = 0; ; start += pageSize) {
    let request = supabase.from(table).select("*");
    for (const key of keys) request = request.order(key);
    const { data, error } = await request.range(start, start + pageSize - 1).returns<Row[]>();
    if (error) throw new Error(`${table}: ${error.message}`);
    rows.push(...data);
    if (data.length < pageSize) return rows;
  }
}

export function checkWrite({ error }: { error: PostgrestError | null }) {
  if (error) throw new Error(error.message);
}

export async function readFighterData(viewerId: string | null) {
  const [profiles, entries, sessionRows, reviewRows, follows, logRows, kudos, comments] = await Promise.all([
    readRows<ProfileRow>("profiles", ["id"]),
    readRows<HistoryRow>("competition_history", ["id"]),
    readRows<SessionRow>("sessions", ["id"]),
    readRows<ReviewRow>("reviews", ["created_at", "id"]),
    readRows<FollowRow>("follows", ["follower_id", "following_id"]),
    readRows<LogRow>("training_logs", ["id"]),
    readRows<KudosRow>("log_kudos", ["log_id", "user_id"]),
    readRows<CommentRow>("log_comments", ["created_at", "id"]),
  ]);
  const graph: FollowGraph = Object.fromEntries(profiles.map(({ id }) => [id, []]));
  for (const { follower_id, following_id } of follows) {
    if (graph[follower_id] && graph[following_id]) graph[follower_id].push(following_id);
  }
  const fighters = profiles.map((row) => {
    const stats = credentials(row);
    const identity: ProfileIdentity = {
      name: row.name, gym: row.home_gym, weight: row.weight_kg, height: row.height, stance: row.stance,
    };
    const fighterContact = contact(row);
    return {
      ...stats,
      ...identity,
      identity,
      ...getConnections(graph, row.id),
      id: row.id,
      name: row.name || "Fighter",
      avatarUrl: publicImageUrl(row.avatar_url, "avatars"),
      discipline: stats.recordsByDiscipline[0]?.discipline ?? "MMA" as const,
      disciplines: stats.recordsByDiscipline.map(({ discipline }) => discipline),
      experience: stats.experienceYears ? `${stats.experienceYears} yrs experience` : "",
      intensity: "",
      availability: "",
      reliability: row.reliability_score == null ? "—" : `${row.reliability_score}%`,
      control: row.control_rating == null ? "—" : `${row.control_rating}/5`,
      contact: fighterContact,
      mutualFriends: [],
      mutualGyms: [],
      mutualCoaches: [],
      competitionHistory: entries.filter(({ profile_id }) => profile_id === row.id).map(({ event_name, method, ...entry }) => ({
        ...entry, eventName: event_name, method: method ?? undefined,
      })),
    };
  });
  const people = new Map(fighters.map(({ id, name, avatarUrl }) => [id, {
    id, name, avatarUrl, initials: name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase(),
  } satisfies TrainingFighter]));
  const sessions: Session[] = sessionRows.sort((a, b) => a.date_time.localeCompare(b.date_time)).map((row) => {
    const instant = new Date(row.date_time);
    return {
      id: row.id, hostId: row.host_id, title: row.title, type: row.session_type, discipline: row.discipline,
      gym: row.gym_name, address: row.address, coordinates: [row.lat, row.lng], approximateLocation: row.approximate_location,
      date: dateParts.format(instant), dateTime: row.date_time, time: clock.format(instant).toUpperCase(), fee: row.drop_in_fee, notes: row.notes,
      contact: contact(row.contact_info),
    };
  });
  const reviews: SessionReview[] = reviewRows.map((row) => ({
    id: row.id, sessionId: row.session_id, authorId: row.reviewer_id, author: people.get(row.reviewer_id)?.name ?? "Fighter",
    reliability: row.reliability_status === "On time" ? "Yes" : row.reliability_status,
    control: row.control_rating, comment: row.comment,
  }));
  const logs: TrainingLog[] = logRows.sort((a, b) => b.created_at.localeCompare(a.created_at)).map((row) => {
    const respect = kudos.filter(({ log_id }) => log_id === row.id);
    return {
      id: row.id, fighter: people.get(row.author_id) ?? { id: row.author_id, name: "Fighter", initials: "F" },
      photoUrl: publicImageUrl(row.photo_url, "training-photos"),
      timestamp: row.created_at, discipline: row.discipline, gym: row.gym_name, location: row.location,
      durationMinutes: row.duration_min, rounds: row.rounds, roundActivity: row.round_activity, intensity: row.intensity,
      caption: row.caption, taggedPartners: row.tagged_partners.flatMap((id) => people.get(id) ?? []),
      kudos: respect.length, respected: respect.some(({ user_id }) => user_id === viewerId),
      comments: comments.filter(({ log_id }) => log_id === row.id).map((comment) => ({
        id: comment.id, author: people.get(comment.author_id)?.name ?? "Fighter", text: comment.body,
      })),
    };
  });

  return { graph, fighters, people: [...people.values()], sessions, reviews, logs };
}
