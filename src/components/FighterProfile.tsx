import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { ReactNode } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MapPin } from "lucide-react";
import {
  stripeCounts, type CompetitionEntry, type Discipline, type FightRecord, type FighterCredentials, type Partner, type SocialCounts,
} from "@/data/mockData";
import { ContactLinks, hasContact } from "./Contact";
import { connectionTabs, type ConnectionTab } from "./ConnectionsModal";
import Modal from "./Modal";

const disciplineLabels: Record<Discipline, string> = {
  MMA: "MMA",
  "Muay Thai": "MT",
  Boxing: "Boxing",
  Wrestling: "Wrestling",
  BJJ: "BJJ",
};

function RecordPill({ discipline, label, record }: { discipline: Discipline; label: "AM" | "PRO"; record: FightRecord }) {
  const score = `${record.wins}-${record.losses}-${record.draws}`;
  return (
    <Badge
      variant="secondary"
      className="rounded-full tabular-nums"
      title={`${discipline} ${label === "AM" ? "amateur" : "pro"}: ${score}`}
    >
      {disciplineLabels[discipline]} {label}: {score}
    </Badge>
  );
}

export function Credentials({ experienceYears, bjjBelt, bjjStripes = 0, recordsByDiscipline, scrollable }: FighterCredentials & { scrollable?: boolean }) {
  return (
    <div className={scrollable ? "credential-strip" : "my-3 flex flex-wrap gap-2"}>
      <Badge variant="secondary" className="rounded-full tabular-nums">{experienceYears} {experienceYears === 1 ? "yr" : "yrs"} exp</Badge>
      {bjjBelt !== "None" && (
        <Badge variant="outline" className="shrink-0 gap-2 rounded-full tabular-nums">
          BJJ: {bjjBelt}
          {bjjStripes > 0 && (
            <>
              <span>· {bjjStripes} {bjjStripes === 1 ? "stripe" : "stripes"}</span>
              <span className="flex gap-0.5" aria-hidden="true">
                {stripeCounts.slice(0, bjjStripes).map((stripe) => (
                  <span key={stripe} className="h-2 w-0.5 rounded-full bg-current opacity-75" />
                ))}
              </span>
            </>
          )}
        </Badge>
      )}
      {recordsByDiscipline.map(({ discipline, amateur, pro }) => (
        <div className={scrollable ? "flex shrink-0 gap-1" : "flex flex-wrap gap-1"} key={discipline}>
          <RecordPill discipline={discipline} label="AM" record={amateur} />
          {pro && <RecordPill discipline={discipline} label="PRO" record={pro} />}
        </div>
      ))}
    </div>
  );
}

const competitionDate = new Intl.DateTimeFormat("en-CA", {
  year: "numeric", month: "short", day: "numeric", timeZone: "UTC",
});

export function CompetitionHistory({ entries }: { entries: CompetitionEntry[] }) {
  return (
    <section className="py-3" aria-label="Competition history">
      <h3 className="text-sm font-bold">Competition history</h3>
      {entries.length === 0 ? <p className="mt-2 text-sm text-[var(--muted)]">No competitions listed yet.</p> : (
        <ol className="my-3 ml-1 space-y-4 border-l border-[var(--line)] pl-4">
          {entries.toSorted((left, right) => right.date.localeCompare(left.date)).map((entry) => (
            <li className="relative text-sm" key={entry.id}>
              <span className="absolute top-1.5 -left-[21px] h-2 w-2 rounded-full bg-zinc-500" aria-hidden="true" />
              <h4 className="font-semibold">{entry.eventName}</h4>
              <div className="my-1 text-[var(--muted)]">
                <time dateTime={entry.date}>{competitionDate.format(new Date(entry.date))}</time> · {entry.location} · {entry.level} {entry.discipline}
              </div>
              <Badge variant="secondary" className="rounded-full tabular-nums">{entry.result}{entry.method && ` (${entry.method})`}</Badge>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function Mutuals({ fighter }: { fighter: Partner }) {
  const groups = [
    { singular: "friend", plural: "friends", names: fighter.mutualFriends },
    { singular: "gym", plural: "gyms", names: fighter.mutualGyms },
  ];

  return (
    <section className="mt-4 border-t border-[var(--line)] pt-3" aria-label="Mutuals">
      <h3 className="text-sm font-bold">Mutuals</h3>
      <div className="mt-2 flex flex-wrap items-start gap-2">
        {groups.map(({ singular, plural, names }) => {
          const label = `${names.length} mutual ${names.length === 1 ? singular : plural}`;
          return names.length ? (
            <details key={plural}>
              <summary className="contact-link cursor-pointer">{label}</summary>
              <ul className="mt-1 space-y-1 px-2 text-sm text-[var(--muted)]">
                {names.map((name) => <li key={name}>{name}</li>)}
              </ul>
            </details>
          ) : <span className="contact-link text-[var(--muted)]" key={plural}>{label}</span>;
        })}
      </div>
    </section>
  );
}

export function SocialStats({ followersCount, followingCount, friendsCount, onOpen }: SocialCounts & {
  onOpen: (tab: ConnectionTab) => void;
}) {
  const counts = { Followers: followersCount, Following: followingCount, Friends: friendsCount };
  return (
    <div className="grid min-w-0 flex-1 grid-cols-3 text-center" role="group" aria-label="Social stats">
      {connectionTabs.map((tab) => (
        <Button variant="ghost"
          key={tab}
          className="h-auto min-w-0 flex-col gap-1 rounded-lg px-0 py-2 hover:bg-[var(--surface)]"
          aria-haspopup="dialog"
          onClick={() => onOpen(tab)}
        >
          <span className="text-xl font-extrabold leading-none tracking-tight tabular-nums sm:text-2xl">{counts[tab]}</span>
          <span className="text-[11px] text-muted-foreground sm:text-xs">{tab}</span>
        </Button>
      ))}
    </div>
  );
}

export function ProfileSections({ posts, history, reviews }: { posts: ReactNode; history: ReactNode; reviews: ReactNode }) {
  return (
    <Tabs defaultValue="posts" className="profile-tabs">
      <TabsList variant="line" className="grid h-auto w-full grid-cols-3 rounded-none border-b border-zinc-800/80 p-0" aria-label="Profile activity">
        <TabsTrigger value="posts" className="min-h-12 after:bg-foreground">Posts</TabsTrigger>
        <TabsTrigger value="history" className="min-h-12 after:bg-foreground">History</TabsTrigger>
        <TabsTrigger value="reviews" className="min-h-12 after:bg-foreground">Reviews</TabsTrigger>
      </TabsList>
      <TabsContent value="posts">{posts}</TabsContent>
      <TabsContent value="history">{history}</TabsContent>
      <TabsContent value="reviews">{reviews}</TabsContent>
    </Tabs>
  );
}

export default function FighterProfile({ fighter, counts, following, friends, onFollow, onOpenConnections, onClose, posts, reviews }: {
  fighter: Partner;
  counts: SocialCounts;
  following: boolean;
  friends: boolean;
  onOpenConnections: (tab: ConnectionTab) => void;
  onFollow: () => void;
  onClose: () => void;
  posts: ReactNode;
  reviews: ReactNode;
}) {
  const initials = fighter.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  return (
    <Modal title={fighter.name} onClose={onClose}>
      <div className="flex items-center gap-4">
        <Avatar className="size-16 shrink-0 sm:size-20" aria-hidden="true">
          <AvatarFallback className="text-xl font-extrabold text-foreground">{initials}</AvatarFallback>
        </Avatar>
        <SocialStats {...counts} onOpen={onOpenConnections} />
      </div>
      <div className="space-y-1 text-sm text-muted-foreground">
        <p>{[fighter.discipline, fighter.weight && `${fighter.weight} kg`, fighter.height && `${fighter.height} cm`, fighter.stance, fighter.experience].filter(Boolean).join(" · ")}</p>
        {fighter.gym && <p className="detail"><MapPin size={14} aria-hidden="true" />{fighter.gym}</p>}
      </div>
      <Button variant={following ? "outline" : "default"} className={following ? "h-11 w-full rounded-xl" : "primary-cta w-full"} aria-pressed={following} onClick={onFollow}>
        {friends ? "Friends" : following ? "Following" : "Follow"}
      </Button>
      <Credentials {...fighter} scrollable />
      <Mutuals fighter={fighter} />
      <section aria-label="Contact">
        <h3 className="text-sm font-bold">Contact</h3>
        {hasContact(fighter.contact) ? <ContactLinks contact={fighter.contact} /> : <p className="mt-1 text-sm text-muted-foreground">No contact details shared.</p>}
      </section>
      <ProfileSections posts={posts} history={<CompetitionHistory entries={fighter.competitionHistory} />} reviews={reviews} />
    </Modal>
  );
}
