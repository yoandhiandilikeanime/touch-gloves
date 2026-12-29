import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export default function FighterAvatar({ initials, avatarUrl, className, fallbackClassName }: {
  initials: string;
  avatarUrl?: string;
  className?: string;
  fallbackClassName?: string;
}) {
  return (
    <Avatar className={cn("shrink-0", className)} aria-hidden="true">
      {avatarUrl && <AvatarImage src={avatarUrl} alt="" className="object-cover" />}
      <AvatarFallback className={cn("font-bold text-foreground", fallbackClassName)}>{initials}</AvatarFallback>
    </Avatar>
  );
}
