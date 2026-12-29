import { createContext, useContext, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";

export const MutationErrorContext = createContext("");

export default function Modal({ title, children, headerAction, onClose }: {
  title: string;
  children: ReactNode;
  headerAction?: ReactNode;
  onClose: () => void;
}) {
  const mutationError = useContext(MutationErrorContext);
  const previousFocus = useRef<HTMLElement | null>(null);

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="form-dialog max-h-[calc(100dvh-2rem)] gap-4 overflow-y-auto overscroll-contain rounded-2xl border-zinc-800 bg-card p-5 shadow-none sm:p-6"
        onPointerDownOutside={(event) => event.preventDefault()}
        onOpenAutoFocus={() => {
          previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        }}
        onCloseAutoFocus={(event) => {
          if (previousFocus.current?.isConnected) {
            event.preventDefault();
            previousFocus.current.focus();
          }
        }}
      >
        <div className="flex items-center justify-between gap-3 border-b border-zinc-800 pb-3">
          <DialogTitle className="min-w-0 text-xl font-extrabold tracking-tight">{title}</DialogTitle>
          <div className="flex shrink-0 items-center gap-2">
            {headerAction}
            <DialogClose asChild>
              <Button variant="ghost" size="icon" aria-label="Close"><X aria-hidden="true" /></Button>
            </DialogClose>
          </div>
        </div>
        {mutationError && <p className="text-sm" role="alert">{mutationError}</p>}
        {children}
      </DialogContent>
    </Dialog>
  );
}
