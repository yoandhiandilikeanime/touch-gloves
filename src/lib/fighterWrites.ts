import type { PostgrestError } from "@supabase/supabase-js";
import {
  type CompetitionEntry, type ContactInfo, type FighterCredentials, type Session, type SessionReview, type TrainingLog,
} from "@/data/mockData";
import { checkWrite, type ProfileIdentity } from "./fighterData";
import { supabase } from "./supabase";
import { imageExtension, publicImageUrl, type ImageBucket } from "./storageImages";

function client() {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
}

async function saveWithImage(
  bucket: ImageBucket,
  userId: string,
  image: File | null,
  save: (url?: string) => PromiseLike<{ error: PostgrestError | null; status: number }>,
) {
  if (!image) {
    checkWrite(await save());
    return;
  }

  const extension = imageExtension(image);
  const prefix = bucket === "avatars" ? "avatar-" : "";
  const path = `${userId}/${prefix}${Date.now()}.${extension}`;
  const storage = client().storage.from(bucket);
  const { error } = await storage.upload(path, image, { contentType: image.type, upsert: false });
  if (error) throw new Error(`Image upload failed. ${error.message}`);

  const { data } = storage.getPublicUrl(path);
  const result = await save(data.publicUrl);
  // A confirmed rejection leaves no row pointing at this file.
  if (result.error && result.status >= 400 && result.status < 500) {
    await storage.remove([path]).catch(() => undefined);
  }
  checkWrite(result);
}

export async function saveProfile(id: string, identity: ProfileIdentity, credentials: FighterCredentials, contact: ContactInfo, avatar: File | null = null) {
  await saveWithImage("avatars", id, avatar, (url) => client().from("profiles").upsert({
    id, name: identity.name, home_gym: identity.gym, weight_kg: identity.weight, height: identity.height,
    stance: identity.stance, experience_years: credentials.experienceYears, bjj_belt: credentials.bjjBelt,
    bjj_stripes: credentials.bjjStripes ?? 0, records_by_discipline: credentials.recordsByDiscipline,
    instagram: contact.instagram ?? "", phone: contact.phone ?? "", facebook: contact.facebook ?? "",
    ...(url ? { avatar_url: url } : {}),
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

function sessionFields(session: Session) {
  return { title: session.title, session_type: session.type, discipline: session.discipline,
    gym_name: session.gym, address: session.address, lat: session.coordinates[0], lng: session.coordinates[1],
    approximate_location: Boolean(session.approximateLocation), date_time: session.dateTime, drop_in_fee: session.fee,
    notes: session.notes ?? "", contact_info: session.contact ?? {},
  };
}

export async function createSession(id: string, session: Session) {
  checkWrite(await client().from("sessions").insert({ id: session.id, host_id: id, ...sessionFields(session) }));
}

export async function updateSession(id: string, session: Session) {
  const result = await client().from("sessions").update(sessionFields(session)).eq("id", session.id).eq("host_id", id).select("id").maybeSingle();
  checkWrite(result);
  if (!result.data) throw new Error("This session is no longer available to edit.");
}

export async function deleteSession(id: string, sessionId: string) {
  checkWrite(await client().from("sessions").delete().eq("id", sessionId).eq("host_id", id));
}

async function removeOwnedImage(bucket: ImageBucket, id: string, storedUrl: string) {
  const url = publicImageUrl(storedUrl, bucket);
  if (!url) throw new Error("Could not locate this image in Storage.");
  const marker = `/storage/v1/object/public/${bucket}/`;
  const path = decodeURIComponent(new URL(url).pathname.split(marker).at(-1) ?? "");
  const [folder, filename, extra] = path.split("/");
  if (folder !== id || !filename || extra !== undefined || filename === "." || filename === "..") {
    throw new Error("This image is outside your Storage folder.");
  }
  const { error } = await client().storage.from(bucket).remove([path]);
  if (error) throw new Error(`Could not delete image. ${error.message}`);
}

export async function deleteAvatar(id: string, url: string) {
  await removeOwnedImage("avatars", id, url);
  checkWrite(await client().from("profiles").update({ avatar_url: null }).eq("id", id).eq("avatar_url", url));
}

export async function deleteTrainingPhoto(id: string, logId: string, url: string) {
  const current = await client().from("training_logs").select("id").eq("id", logId).eq("author_id", id).eq("photo_url", url).maybeSingle();
  checkWrite(current);
  if (!current.data) throw new Error("This photo is no longer attached to your log.");
  await removeOwnedImage("training-photos", id, url);
  checkWrite(await client().from("training_logs").update({ photo_url: null }).eq("id", logId).eq("author_id", id).eq("photo_url", url));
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

function trainingLogFields(log: TrainingLog) {
  return {
    discipline: log.discipline, gym_name: log.gym, location: log.location,
    duration_min: log.durationMinutes, rounds: log.rounds, round_activity: log.roundActivity, intensity: log.intensity,
    caption: log.caption, tagged_partners: log.taggedPartners.map((fighter) => fighter.id),
  };
}

export async function createTrainingLog(id: string, log: TrainingLog, photo: File | null = null) {
  await saveWithImage("training-photos", id, photo, (url) => client().from("training_logs").insert({
    id: log.id, author_id: id, ...trainingLogFields(log), ...(url ? { photo_url: url } : {}),
  }));
}

export async function updateTrainingLog(id: string, log: TrainingLog, photo: File | null) {
  await saveWithImage("training-photos", id, photo, async (url) => {
    let query = client().from("training_logs").update({
      ...trainingLogFields(log), ...(url ? { photo_url: url } : {}),
    }).eq("id", log.id).eq("author_id", id);
    if (url) query = log.photoUrl ? query.eq("photo_url", log.photoUrl) : query.is("photo_url", null);
    return query.select("id").single();
  });
  // The new URL is already saved. Cleanup failure must not undo the edit.
  if (photo && log.photoUrl) await removeOwnedImage("training-photos", id, log.photoUrl).catch(() => undefined);
}

export async function deleteTrainingLog(id: string, log: TrainingLog) {
  const result = await client().from("training_logs").delete()
    .eq("id", log.id).eq("author_id", id).select("photo_url").maybeSingle();
  checkWrite(result);
  const url = result.data ? result.data.photo_url : log.photoUrl;
  if (url) await removeOwnedImage("training-photos", id, url);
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
