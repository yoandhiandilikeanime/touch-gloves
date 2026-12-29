import { useState } from "react";
import { ArrowUpRight, CalendarDays, Search } from "lucide-react";
import type { Session } from "@/data/mockData";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Modal from "./Modal";

type SearchFighter = { id: string; name: string; gym: string; discipline: string };

function searchable(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
}

export default function SearchDialog({ fighters, sessions, onFighter, onSession, onClose }: {
  fighters: SearchFighter[];
  sessions: Session[];
  onFighter: (id: string) => void;
  onSession: (id: string) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const term = searchable(query.trim());
  const match = (text: string) => searchable(text).includes(term);
  const foundFighters = term ? fighters.filter(({ name, gym, discipline }) => match(`${name} ${gym} ${discipline}`)).slice(0, 8) : [];
  const foundSessions = term ? sessions.filter(({ title, gym, address, discipline, type }) =>
    match(`${title ?? ""} ${gym} ${address} ${discipline} ${type}`)).slice(0, 8) : [];

  return (
    <Modal title="Search" onClose={onClose}>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input type="search" aria-label="Search fighters, gyms, or sessions" placeholder="Fighters, gyms, or sessions" className="h-11 rounded-xl pl-10" value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>
      {term && !foundFighters.length && !foundSessions.length && <p role="status" className="text-sm text-muted-foreground">No matches found.</p>}
      {foundFighters.length > 0 && (
        <section aria-label="Fighters">
          <h3 className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">Fighters</h3>
          {foundFighters.map((fighter) => (
            <Button key={fighter.id} variant="ghost" className="search-result" onClick={() => onFighter(fighter.id)}>
              <Avatar className="size-8" aria-hidden="true"><AvatarFallback>{fighter.name.charAt(0)}</AvatarFallback></Avatar>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{fighter.name}</span>
                <span className="block truncate text-xs text-muted-foreground">{fighter.gym || fighter.discipline}</span>
              </span>
              <ArrowUpRight aria-hidden="true" />
            </Button>
          ))}
        </section>
      )}
      {foundSessions.length > 0 && (
        <section aria-label="Sessions">
          <h3 className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">Sessions</h3>
          {foundSessions.map((session) => (
            <Button key={session.id} variant="ghost" className="search-result" onClick={() => onSession(session.id)}>
              <CalendarDays aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{session.title ?? session.gym}</span>
                <span className="block truncate text-xs text-muted-foreground">{session.discipline} · {session.type}</span>
              </span>
              <ArrowUpRight aria-hidden="true" />
            </Button>
          ))}
        </section>
      )}
    </Modal>
  );
}
