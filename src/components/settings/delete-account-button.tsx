"use client";

import { useState } from "react";
import { Loader2, Trash2, TriangleAlert } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { FormAlert, PasswordInput } from "@/components/auth/form-bits";
import { authClient, reloadTo } from "@/lib/auth-client";
import { authErrorMessage } from "@/lib/auth-schemas";

const CONFIRM_WORD = "USUŃ";

export function DeleteAccountButton() {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const { error: authError } = await authClient.deleteUser({ password });
    if (authError) {
      setPending(false);
      setError(authErrorMessage(authError, "deleteAccount"));
      return;
    }
    reloadTo("/login");
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) {
          setPassword("");
          setConfirm("");
          setError(null);
        }
      }}
    >
      <AlertDialogTrigger asChild>
        <Button variant="destructive">
          <Trash2 /> Usuń konto
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <form onSubmit={(e) => void remove(e)} className="space-y-4">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <TriangleAlert className="size-5 text-danger" /> Usunąć konto na zawsze?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Zostaną trwale usunięte: Twoje konto, wszystkie analizy, zapisane teksty CV, oferty pracy oraz aktywne sesje. Tej operacji nie
              można cofnąć.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <FormAlert message={error} />
          <div className="space-y-1.5">
            <Label htmlFor="deletePassword">Potwierdź hasłem</Label>
            <PasswordInput id="deletePassword" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="deleteConfirm">
              Wpisz <strong>{CONFIRM_WORD}</strong>, aby potwierdzić
            </Label>
            <input
              id="deleteConfirm"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="off"
              className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel type="button" disabled={pending}>
              Anuluj
            </AlertDialogCancel>
            <Button type="submit" variant="destructive" disabled={pending || !password || confirm.trim().toUpperCase() !== CONFIRM_WORD}>
              {pending && <Loader2 className="animate-spin" />}
              Usuń konto i dane
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
