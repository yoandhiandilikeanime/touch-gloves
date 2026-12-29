import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search } from "lucide-react";
import {
  getConnections, type FollowGraph, type Partner, type TrainingFighter,
} from "@/data/mockData";
import Modal from "./Modal";

export const connectionTabs = ["Followers", "Following", "Friends"] as const;
export type ConnectionTab = (typeof connectionTabs)[number];

function searchText(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
}

export default function ConnectionsModal({ ownerId, initialTab, graph, viewerId, fighters, fighterProfiles, onOpenFighter, onFollow, onRemove, onClose }: {
  ownerId: string;
  initialTab: ConnectionTab;
  graph: FollowGraph;
  viewerId: string;
  fighters: TrainingFighter[];
  fighterProfiles: Pick<Partner, "id" | "name" | "gym" | "discipline">[];
  onOpenFighter: (id: string) => void;
  onFollow: (id: string) => void;
  onRemove: (id: string) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState(initialTab);
  const [search, setSearch] = useState("");
  const ownList = ownerId === viewerId;
  const owner = fighterProfiles.find(({ id }) => id === ownerId);
  const { followerIds, followingIds, friendIds } = getConnections(graph, ownerId);
  const ownConnections = getConnections(graph, viewerId);
  const list = { Followers: followerIds, Following: followingIds, Friends: friendIds }[tab];
  const query = searchText(search.trim());
  const matching = list.flatMap((id) => {
    const fighter = fighters.find((item) => item.id === id);
    const info = fighterProfiles.find((item) => item.id === id);
    if (!fighter || !info || !searchText(`${fighter.name} ${info.gym}`).includes(query)) return [];
    return [{ fighter, info }];
  });

  return (
    <Modal title={ownList ? "Your connections" : `${owner?.name ?? "Fighter"}’s connections`} onClose={onClose}>
      <Tabs value={tab} onValueChange={(value) => setTab(value as ConnectionTab)}>
        <TabsList variant="line" className="grid h-auto w-full grid-cols-3 rounded-none border-b border-zinc-800 p-0" aria-label="Connections">
          {connectionTabs.map((label) => (
            <TabsTrigger key={label} value={label} className="min-h-11 data-[state=active]:text-[var(--accent)] after:bg-[var(--accent)]">
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value={tab}>
          <Label className="my-3 flex items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--background)] px-3 text-[var(--muted)]">
            <Search size={16} aria-hidden="true" />
            <Input
              className="min-h-11 min-w-0 flex-1 border-0 px-1 text-sm shadow-none dark:bg-transparent"
              type="search"
              aria-label="Search by name or gym"
              placeholder="Search by name or gym"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </Label>
          {matching.length === 0 ? (
            <p className="py-4 text-sm text-[var(--muted)]" role="status">
              {query ? "No fighters match your search." : `No ${tab === "Following" ? "fighters followed" : tab.toLowerCase()} yet.`}
            </p>
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {matching.map(({ fighter, info }) => {
                const { id, name, initials } = fighter;
                const { discipline } = info;
                const following = ownConnections.followingIds.includes(id);
                const friends = ownConnections.friendIds.includes(id);
                const ownFollowers = ownList && tab === "Followers";
                const action = ownFollowers ? "Follow back"
                  : ownList && tab === "Following" ? "Following"
                  : friends ? "Friends" : following ? "Following" : "Follow";

                return (
                  <li className="flex items-center gap-2 py-3" key={id}>
                    <Button variant="ghost" className="h-auto min-w-0 flex-1 justify-start gap-2 whitespace-normal p-1 text-left" onClick={() => onOpenFighter(id)}>
                      <Avatar className="h-9 w-9 shrink-0" aria-hidden="true"><AvatarFallback className="text-xs font-bold text-foreground">{initials}</AvatarFallback></Avatar>
                      <span className="min-w-0">
                        <span className="block wrap-break-word text-sm font-semibold">{name}</span>
                        <span className="block wrap-break-word text-xs text-[var(--muted)]">{info.gym}</span>
                        {discipline && <Badge variant="secondary" className="rounded-md tabular-nums mt-1">{discipline}</Badge>}
                      </span>
                    </Button>
                    {id !== viewerId && (
                      <div className="flex shrink-0 flex-col items-end gap-1 sm:flex-row">
                        {(!ownFollowers || !following) && (
                          <Button variant="ghost"
                            className="contact-link"
                            aria-label={`${following ? "Unfollow" : action} ${name}`}
                            onClick={() => onFollow(id)}
                          >{action}</Button>
                        )}
                        {ownFollowers && (
                          <Button variant="outline" className="contact-link" aria-label={`Remove ${name} as a follower`} onClick={() => onRemove(id)}>Remove</Button>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </TabsContent>
      </Tabs>
    </Modal>
  );
}
