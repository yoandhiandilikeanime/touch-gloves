export const disciplines = ["MMA", "Muay Thai", "Kickboxing", "Boxing", "Wrestling", "BJJ"] as const;
export const sessionTypes = ["Open Mat", "Sparring", "Seminar"] as const;

export const bjjBelts = ["None", "White", "Blue", "Purple", "Brown", "Black"] as const;
export const stripeCounts = [0, 1, 2, 3, 4] as const;

export type FightRecord = { wins: number; losses: number; draws: number };

export type Discipline = (typeof disciplines)[number];

export type DisciplineRecord = {
  discipline: Discipline;
  amateur: FightRecord;
  pro: FightRecord | null;
};

export type CompetitionEntry = {
  id: string;
  eventName: string;
  location: string;
  date: string;
  discipline: Discipline;
  level: "Amateur" | "Pro" | "Tournament";
  result: "Win" | "Loss" | "Draw" | "Gold" | "Silver" | "Bronze";
  method?: string;
};

export type FighterCredentials = {
  experienceYears: number;
  bjjBelt: (typeof bjjBelts)[number];
  bjjStripes?: (typeof stripeCounts)[number];
  recordsByDiscipline: DisciplineRecord[];
};

export type ContactInfo = { instagram?: string; phone?: string; facebook?: string };

export const reliabilityOptions = ["Yes", "Late", "No-show"] as const;
export const controlRatings = [1, 2, 3, 4, 5] as const;

export type SessionReview = {
  id: string;
  sessionId: string;
  authorId?: string;
  author: string;
  reliability: (typeof reliabilityOptions)[number];
  control: (typeof controlRatings)[number];
  comment: string;
};

export type Session = {
  id: string;
  hostId?: string;
  dateTime?: string;
  type: (typeof sessionTypes)[number];
  discipline: (typeof disciplines)[number];
  gym: string;
  address: string;
  coordinates: [number, number];
  date: string;
  time: string;
  fee: number;
  title?: string;
  notes?: string;
  approximateLocation?: boolean;
  contact?: ContactInfo;
};

// All venue names, people and listings are illustrative.
export const sessions: Session[] = [
  { id: "1", type: "Open Mat", discipline: "BJJ", gym: "Canal Grappling Club", address: "4000 rue Saint-Ambroise, Montréal", coordinates: [45.4789, -73.5844], date: "2027-01-09", time: "11:00 AM", fee: 15, contact: { instagram: "fighterhub.demo.canal" } },
  { id: "2", type: "Sparring", discipline: "Muay Thai", gym: "Sud-Ouest Striking", address: "2600 rue Saint-Patrick, Montréal", coordinates: [45.4767, -73.5705], date: "2027-01-12", time: "7:00 PM", fee: 20, contact: { phone: "+15145550112" } },
  { id: "3", type: "Seminar", discipline: "Wrestling", gym: "Longueuil Combat Club", address: "100 rue Saint-Charles Ouest, Longueuil", coordinates: [45.5385, -73.5077], date: "2027-01-16", time: "1:00 PM", fee: 45, contact: { facebook: "https://www.facebook.com/fighterhub.demo.longueuil" } },
  { id: "4", type: "Sparring", discipline: "Boxing", gym: "Rosemont Boxing Studio", address: "2525 boulevard Rosemont, Montréal", coordinates: [45.5511, -73.5808], date: "2027-01-20", time: "6:30 PM", fee: 18, contact: { instagram: "fighterhub.demo.rosemont" } },
  { id: "5", type: "Open Mat", discipline: "MMA", gym: "Bassin MMA", address: "1670 avenue Bourgogne, Chambly", coordinates: [45.449, -73.287], date: "2027-01-23", time: "10:30 AM", fee: 20, contact: { phone: "+14505550115" } },
  { id: "6", type: "Seminar", discipline: "BJJ", gym: "Canal Grappling Club", address: "4000 rue Saint-Ambroise, Montréal", coordinates: [45.4789, -73.5844], date: "2027-01-30", time: "12:00 PM", fee: 55, contact: { instagram: "fighterhub.demo.canal" } },
];

export const reviews: SessionReview[] = [
  { id: "mock-review-1", sessionId: "2", author: "Camille Roy", reliability: "Yes", control: 5, comment: "Super technical rounds. Everyone respected the light pace." },
  { id: "mock-review-2", sessionId: "3", author: "Gabriel Côté", reliability: "Late", control: 4, comment: "Started a little late, but the drills were well paced." },
  { id: "mock-review-3", sessionId: "1", author: "Nadia Haddad", reliability: "Yes", control: 5, comment: "Started on time and paired newcomers with experienced grapplers." },
];

export type SocialCounts = {
  followersCount: number;
  followingCount: number;
  friendsCount: number;
};

export const currentFighterId = "current";

export type FollowGraph = Record<string, string[]>;

// Each entry lists the fighters this person follows.
export const mockFollows: FollowGraph = {
  [currentFighterId]: ["5"],
  "1": [currentFighterId, "3", "5"],
  "2": ["4", "5"],
  "3": [currentFighterId, "1"],
  "4": ["2"],
  "5": [currentFighterId, "1", "2"],
};

export function getConnections(graph: FollowGraph, fighterId: string) {
  const followingIds = graph[fighterId] ?? [];
  const followerIds = Object.keys(graph).filter((id) => graph[id].includes(fighterId));
  const friendIds = followingIds.filter((id) => followerIds.includes(id));
  return {
    followerIds,
    followingIds,
    friendIds,
    followersCount: followerIds.length,
    followingCount: followingIds.length,
    friendsCount: friendIds.length,
  };
}

export function toggleFighterFollow(graph: FollowGraph, followerId: string, targetId: string): FollowGraph {
  const followingIds = graph[followerId];
  if (!followingIds || !graph[targetId] || followerId === targetId) return graph;
  return {
    ...graph,
    [followerId]: followingIds.includes(targetId)
      ? followingIds.filter((id) => id !== targetId)
      : [...followingIds, targetId],
  };
}

export function removeFighterFollower(graph: FollowGraph, ownerId: string, followerId: string): FollowGraph {
  if (!graph[followerId]?.includes(ownerId)) return graph;
  return { ...graph, [followerId]: graph[followerId].filter((id) => id !== ownerId) };
}

export type Partner = FighterCredentials & ReturnType<typeof getConnections> & {
  competitionHistory: CompetitionEntry[];
  avatarUrl?: string;
  mutualFriends: string[];
  mutualGyms: string[];
  mutualCoaches: string[];
  contact: ContactInfo;
  id: string;
  name: string;
  weight: number | null;
  height: number | null;
  stance: "Orthodox" | "Southpaw" | null;
  discipline: (typeof disciplines)[number];
  experience: string;
  intensity: string;
  availability: string;
  gym: string;
};

export const partners: Partner[] = [
  { id: "1", name: "Camille Roy", weight: 62, height: 168, stance: "Southpaw", discipline: "Muay Thai", experience: "Intermediate", intensity: "Light / Technical", availability: "Tuesday evenings", gym: "Sud-Ouest Striking",
    contact: { instagram: "fighterhub.demo.camille" },
    experienceYears: 3, bjjBelt: "None",
    recordsByDiscipline: [{ discipline: "Muay Thai", amateur: { wins: 1, losses: 0, draws: 0 }, pro: null }],
    competitionHistory: [
      { id: "camille-1", eventName: "Sud-Ouest Fight Night", location: "Montréal", date: "2026-11-14", discipline: "Muay Thai", level: "Amateur", result: "Win", method: "UD" },
    ],
    ...getConnections(mockFollows, "1"),
    mutualFriends: ["Élodie Nguyen"],
    mutualGyms: ["Sud-Ouest Striking"],
    mutualCoaches: ["Amine Gagnon"],
  },
  { id: "2", name: "Malik Bensaïd", weight: 77, height: 180, stance: "Orthodox", discipline: "MMA", experience: "Advanced", intensity: "Hard", availability: "Saturday mornings", gym: "Bassin MMA",
    contact: { phone: "+14505550122" },
    experienceYears: 9, bjjBelt: "Purple", bjjStripes: 1,
    recordsByDiscipline: [
      { discipline: "MMA", amateur: { wins: 5, losses: 2, draws: 0 }, pro: { wins: 3, losses: 1, draws: 0 } },
      { discipline: "Muay Thai", amateur: { wins: 3, losses: 1, draws: 0 }, pro: { wins: 2, losses: 0, draws: 0 } },
    ],
    competitionHistory: [
      { id: "malik-1", eventName: "Rive-Sud Fight Series", location: "Longueuil", date: "2026-12-05", discipline: "MMA", level: "Pro", result: "Win", method: "Submission" },
      { id: "malik-2", eventName: "Chambly Striking Series", location: "Chambly", date: "2026-08-15", discipline: "Muay Thai", level: "Pro", result: "Win", method: "UD" },
      { id: "malik-3", eventName: "Laurentian Fight Night", location: "Laval", date: "2026-05-09", discipline: "MMA", level: "Pro", result: "Loss", method: "Split decision" },
    ],
    ...getConnections(mockFollows, "2"),
    mutualFriends: ["Gabriel Côté", "Nadia Haddad"],
    mutualGyms: ["Canal Grappling Club", "Bassin MMA"],
    mutualCoaches: ["Vincent Lam", "Sofia Tremblay"],
  },
  { id: "3", name: "Élodie Nguyen", weight: 58, height: 162, stance: "Orthodox", discipline: "Boxing", experience: "Beginner", intensity: "Light / Technical", availability: "Wednesday after 6 PM", gym: "Rosemont Boxing Studio",
    contact: { instagram: "fighterhub.demo.elodie", phone: "+15145550123" },
    experienceYears: 1, bjjBelt: "None",
    recordsByDiscipline: [{ discipline: "Boxing", amateur: { wins: 0, losses: 0, draws: 0 }, pro: null }],
    competitionHistory: [],
    ...getConnections(mockFollows, "3"),
    mutualFriends: ["Camille Roy"],
    mutualGyms: [],
    mutualCoaches: [],
  },
  { id: "4", name: "Gabriel Côté", weight: 84, height: 185, stance: "Southpaw", discipline: "Wrestling", experience: "Advanced", intensity: "Hard", availability: "Saturday afternoons", gym: "Longueuil Combat Club",
    contact: { facebook: "https://www.facebook.com/fighterhub.demo.gabriel" },
    experienceYears: 7, bjjBelt: "White", bjjStripes: 3,
    recordsByDiscipline: [{ discipline: "Wrestling", amateur: { wins: 2, losses: 1, draws: 0 }, pro: null }],
    competitionHistory: [
      { id: "gabriel-1", eventName: "South Shore Wrestling Open", location: "Longueuil", date: "2026-09-19", discipline: "Wrestling", level: "Tournament", result: "Silver" },
    ],
    ...getConnections(mockFollows, "4"),
    mutualFriends: ["Malik Bensaïd"],
    mutualGyms: [],
    mutualCoaches: ["Vincent Lam"],
  },
  { id: "5", name: "Nadia Haddad", weight: 68, height: 173, stance: "Orthodox", discipline: "BJJ", experience: "Intermediate", intensity: "Light / Technical", availability: "Sunday mornings", gym: "Canal Grappling Club",
    contact: { instagram: "fighterhub.demo.nadia" },
    experienceYears: 5, bjjBelt: "Blue", bjjStripes: 2,
    recordsByDiscipline: [{ discipline: "BJJ", amateur: { wins: 0, losses: 0, draws: 0 }, pro: null }],
    competitionHistory: [
      { id: "nadia-1", eventName: "Canal Grappling Cup", location: "Montréal", date: "2026-10-24", discipline: "BJJ", level: "Tournament", result: "Gold", method: "Blue belt division" },
    ],
    ...getConnections(mockFollows, "5"),
    mutualFriends: ["Camille Roy", "Malik Bensaïd"],
    mutualGyms: ["Canal Grappling Club"],
    mutualCoaches: ["Sofia Tremblay"],
  },
];

export const coaches = [
  { id: "1", name: "Vincent Lam", specialty: "Wrestling · Chain takedown seminar", gym: "Longueuil Combat Club", rate: "$45 / seminar", date: "2027-01-16", time: "1:00 PM", verified: true },
  { id: "2", name: "Sofia Tremblay", specialty: "BJJ · Guard retention seminar", gym: "Canal Grappling Club", rate: "$55 / seminar", date: "2027-01-30", time: "12:00 PM", verified: true },
  { id: "3", name: "Amine Gagnon", specialty: "Muay Thai · Clinch and footwork clinic", gym: "Sud-Ouest Striking", rate: "$65 / clinic", date: "2027-02-06", time: "11:00 AM", verified: true },
  { id: "4", name: "Sarah Joseph", specialty: "Boxing · Counterpunching workshop", gym: "Rosemont Boxing Studio", rate: "$50 / workshop", date: "2027-02-13", time: "2:00 PM", verified: true },
];

export const profile = {
  name: "Alex Mercier",
  id: currentFighterId,
  ...getConnections(mockFollows, currentFighterId),
  weight: 73,
  height: 177,
  stance: "Orthodox" as const,
  experience: "Intermediate",
  disciplines: ["MMA", "BJJ", "Muay Thai"],
  gym: "Canal Grappling Club",
  reliability: "98%",
  control: "4.9/5",
  savedSessions: ["1", "5"],
  experienceYears: 3,
  bjjBelt: "Blue",
  bjjStripes: 2,
  recordsByDiscipline: [
    { discipline: "MMA", amateur: { wins: 1, losses: 0, draws: 0 }, pro: null },
    { discipline: "BJJ", amateur: { wins: 0, losses: 0, draws: 0 }, pro: null },
    { discipline: "Muay Thai", amateur: { wins: 0, losses: 0, draws: 0 }, pro: null },
  ],
  competitionHistory: [
    { id: "alex-mma-1", eventName: "Montréal Amateur Fight Night", location: "Montréal", date: "2026-12-12", discipline: "MMA", level: "Amateur", result: "Win", method: "UD" },
    { id: "alex-bjj-1", eventName: "Canal Grappling Cup", location: "Montréal", date: "2026-10-24", discipline: "BJJ", level: "Tournament", result: "Bronze", method: "Blue belt division" },
  ] satisfies CompetitionEntry[],
  instagram: "fighterhub.demo.alex",
  phone: "",
  facebook: "",
} satisfies FighterCredentials & SocialCounts & ContactInfo & Record<string, unknown>;

export function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-CA", {
    weekday: "short", month: "short", day: "numeric", timeZone: "UTC",
  }).format(new Date(date));
}

export const trainingIntensities = ["Technical", "Hard", "Drilling"] as const;
export const roundActivities = ["Sparring", "Drilling", "Padwork", "Rolling"] as const;

export type TrainingFighter = { id: string; name: string; initials: string; avatarUrl?: string };
export type TrainingComment = { id: string; author: string; text: string };

export type TrainingLog = {
  id: string;
  fighter: TrainingFighter;
  photoUrl?: string;
  timestamp: string;
  discipline: Discipline;
  gym: string;
  location: string;
  durationMinutes: number;
  rounds: number;
  roundActivity: (typeof roundActivities)[number];
  intensity: (typeof trainingIntensities)[number];
  caption: string;
  taggedPartners: TrainingFighter[];
  kudos: number;
  respected: boolean;
  comments: TrainingComment[];
};

export const currentTrainingFighter: TrainingFighter = { id: profile.id, name: profile.name, initials: "AM" };
export const trainingPartners: TrainingFighter[] = partners.map(({ id, name }) => ({
  id,
  name,
  initials: name.split(" ").map((part) => part[0]).join(""),
}));
const [camille, malik, elodie, gabriel, nadia] = trainingPartners;

export const trainingLogs: TrainingLog[] = [
  {
    id: "log-1", fighter: camille, timestamp: "2026-12-25T19:15:00-05:00", discipline: "Muay Thai",
    gym: "Sud-Ouest Striking", location: "Montréal", durationMinutes: 75, rounds: 6, roundActivity: "Sparring",
    intensity: "Technical", caption: "Six light rounds. Worked on checking the low kick and getting off the centre line.",
    taggedPartners: [elodie, currentTrainingFighter], kudos: 12, respected: false,
    comments: [{ id: "log-1-comment-1", author: elodie.name, text: "Those last two rounds were sharp." }],
  },
  {
    id: "log-2", fighter: malik, timestamp: "2026-12-24T11:10:00-05:00", discipline: "MMA",
    gym: "Bassin MMA", location: "Chambly", durationMinutes: 90, rounds: 5, roundActivity: "Sparring",
    intensity: "Hard", caption: "Five cage rounds, starting each one against the fence. Good work keeping the pace through the last round.",
    taggedPartners: [gabriel], kudos: 18, respected: false, comments: [],
  },
  {
    id: "log-3", fighter: nadia, timestamp: "2026-12-23T20:20:00-05:00", discipline: "BJJ",
    gym: "Canal Grappling Club", location: "Montréal", durationMinutes: 60, rounds: 4, roundActivity: "Rolling",
    intensity: "Technical", caption: "Half-guard rounds with a reset every sweep or pass. Finally found the underhook early.",
    taggedPartners: [currentTrainingFighter], kudos: 9, respected: false,
    comments: [{ id: "log-3-comment-1", author: currentTrainingFighter.name, text: "The reset made those rounds way more useful." }],
  },
  {
    id: "log-4", fighter: gabriel, timestamp: "2026-12-22T18:45:00-05:00", discipline: "Wrestling",
    gym: "Longueuil Combat Club", location: "Longueuil", durationMinutes: 70, rounds: 8, roundActivity: "Drilling",
    intensity: "Drilling", caption: "Single-leg finishes and mat returns. Kept the resistance low so we could get clean reps.",
    taggedPartners: [malik], kudos: 7, respected: false, comments: [],
  },
  {
    id: "log-5", fighter: elodie, timestamp: "2026-12-21T19:10:00-05:00", discipline: "Boxing",
    gym: "Rosemont Boxing Studio", location: "Montréal", durationMinutes: 45, rounds: 5, roundActivity: "Padwork",
    intensity: "Drilling", caption: "Jab to the body, step out, reset. Finished with two rounds of defensive footwork.",
    taggedPartners: [camille], kudos: 8, respected: false, comments: [],
  },
  {
    id: "log-6", fighter: currentTrainingFighter, timestamp: "2026-12-20T11:30:00-05:00", discipline: "BJJ",
    gym: profile.gym, location: "Montréal", durationMinutes: 75, rounds: 6, roundActivity: "Rolling",
    intensity: "Technical", caption: "Sunday open mat. Spent most of the rounds starting in side control and working back to guard.",
    taggedPartners: [nadia], kudos: 6, respected: false, comments: [],
  },
];
