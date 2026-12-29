import {
  type CompetitionEntry, type ContactInfo, type FighterCredentials, type Session, type SessionReview, type TrainingLog,
} from "@/data/mockData";
import { checkWrite, type ProfileIdentity } from "./fighterData";
import { supabase } from "./supabase";

function client() {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
}

export async function saveProfile(id: string, identity: ProfileIdentity, credentials: FighterCredentials, contact: ContactInfo) {
  checkWrite(await client().from("profiles").upsert({
    id, name: identity.name, home_gym: identity.gym, weight_kg: identity.weight, height: identity.height,
    stance: identity.stance, experience_years: credentials.experienceYears, bjj_belt: credentials.bjjBelt,
    bjj_stripes: credentials.bjjStripes ?? 0, records_by_discipline: credentials.recordsByDiscipline,
    instagram: contact.instagram ?? "", phone: contact.phone ?? "", facebook: contact.facebook ?? "",
  }));
}

export async function saveCompetition(id: string, entry: CompetitionEntry) {
  checkWrite(await client().from("competition_history").upsert({
    id: entry.id, profile_id: id, event_name: entry.eventName, location: entry.location, date: entry.date,
    discipline: entry.discipline, level: entry.level, result: entry.result, method: entry.method ?? null,
  }));
}

export async function deleteCompetition(id: string, entryId: string) {
  checkWrite(await client().from("competition_history").delete().eq("id", entryId).eq("profile_id", id));
}

export async function createSession(id: string, session: Session) {
  checkWrite(await client().from("sessions").insert({
    id: session.id, host_id: id, title: session.title, session_type: session.type, discipline: session.discipline,
    gym_name: session.gym, address: session.address, lat: session.coordinates[0], lng: session.coordinates[1],
    approximate_location: Boolean(session.approximateLocation), date_time: session.dateTime, drop_in_fee: session.fee,
    notes: session.notes ?? "", contact_info: session.contact ?? {},
  }));
}

export async function createReview(id: string, session: Session, review: SessionReview) {
  checkWrite(await client().from("reviews").insert({
    id: review.id, session_id: session.id, reviewer_id: id, target_user_id: session.hostId,
    reliability_status: review.reliability === "Yes" ? "On time" : review.reliability,
    control_rating: review.control, comment: review.comment,
  }));
}

export async function setFollow(id: string, targetId: string, following: boolean) {
  const table = client().from("follows");
  checkWrite(following
    ? await table.upsert({ follower_id: id, following_id: targetId }, { ignoreDuplicates: true })
    : await table.delete().eq("follower_id", id).eq("following_id", targetId));
}

export async function removeFollower(followerId: string) {
  checkWrite(await client().rpc("remove_my_follower", { p_follower_id: followerId }));
}

export async function createTrainingLog(id: string, log: TrainingLog) {
  checkWrite(await client().from("training_logs").insert({
    id: log.id, author_id: id, discipline: log.discipline, gym_name: log.gym, location: log.location,
    duration_min: log.durationMinutes, rounds: log.rounds, round_activity: log.roundActivity, intensity: log.intensity,
    caption: log.caption, tagged_partners: log.taggedPartners.map((fighter) => fighter.id),
  }));
}

export async function setKudos(id: string, log: TrainingLog) {
  const table = client().from("log_kudos");
  checkWrite(log.respected
    ? await table.delete().eq("log_id", log.id).eq("user_id", id)
    : await table.upsert({ log_id: log.id, user_id: id }, { ignoreDuplicates: true }));
}

export async function createComment(id: string, logId: string, body: string) {
  checkWrite(await client().from("log_comments").insert({ log_id: logId, author_id: id, body }));
}
