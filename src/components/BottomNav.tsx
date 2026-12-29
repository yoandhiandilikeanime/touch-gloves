import { Button } from "@/components/ui/button";
import { Activity, Compass, UsersRound, GraduationCap, UserRound } from "lucide-react";

const tabs = [
  { name: "Explore", icon: Compass },
  { name: "Feed", icon: Activity },
  { name: "Partners", icon: UsersRound },
  { name: "Coaches", icon: GraduationCap },
  { name: "Profile", icon: UserRound },
] as const;

export type Tab = (typeof tabs)[number]["name"];

export default function BottomNav({ active, onChange }: { active: Tab; onChange: (tab: Tab) => void }) {
  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      <div>
        {tabs.map(({ name, icon: Icon }) => (
          <Button variant="ghost" key={name} aria-current={active === name ? "page" : undefined} onClick={() => onChange(name)}>
            <Icon size={21} aria-hidden="true" />
            {name}
          </Button>
        ))}
      </div>
    </nav>
  );
}
