import { useEffect, useId, useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { imageError } from "@/lib/storageImages";
import FighterAvatar from "./FighterAvatar";

export default function ImagePicker({ label, file, onChange, disabled, avatar }: {
  label: string;
  file: File | null;
  onChange: (file: File | null) => void;
  disabled: boolean;
  avatar?: { initials: string; avatarUrl?: string };
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function clear() {
    if (input.current) input.current.value = "";
    setError("");
    onChange(null);
  }

  return (
    <div className="grid gap-2">
      {avatar && <FighterAvatar initials={avatar.initials} avatarUrl={file && preview ? preview : avatar.avatarUrl} className="size-16" />}
      <Label htmlFor={id}><ImagePlus size={16} aria-hidden="true" />{label}</Label>
      <Input
        ref={input}
        id={id}
        type="file"
        accept="image/*"
        disabled={disabled}
        aria-describedby={`${id}-hint`}
        aria-invalid={Boolean(error)}
        className="h-auto rounded-lg file:text-sm"
        onChange={(event) => {
          const selected = event.currentTarget.files?.[0];
          if (!selected) return clear();
          const issue = imageError(selected);
          if (issue) {
            clear();
            setError(issue);
          } else {
            setError("");
            onChange(selected);
          }
        }}
      />
      <p id={`${id}-hint`} className="text-xs text-muted-foreground">Public image · Up to 5 MB</p>
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      {!avatar && file && preview && (
        <img src={preview} alt="Training photo preview" className="aspect-[4/3] max-h-64 w-full rounded-xl object-cover" />
      )}
      {file && (
        <Button type="button" variant="outline" size="sm" className="w-fit" disabled={disabled} onClick={clear}>
          <X aria-hidden="true" />{avatar ? "Undo selection" : "Remove photo"}
        </Button>
      )}
    </div>
  );
}
