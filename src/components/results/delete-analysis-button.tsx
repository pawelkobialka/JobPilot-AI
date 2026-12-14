"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { ApiClientError, apiFetch } from "@/lib/api-client";

export function DeleteAnalysisButton({
  id,
  jobTitle,
  redirectTo,
  compact,
}: {
  id: string;
  jobTitle: string;
  redirectTo?: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [open, setOpen] = useState(false);

  async function remove() {
    setPending(true);
    try {
      await apiFetch(`/api/analyses/${id}`, { method: "DELETE" });
      toast.success("Analiza została usunięta");
      setOpen(false);
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Nie udało się usunąć analizy.");
    } finally {
      setPending(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        {compact ? (
          <Button variant="ghost" size="icon-sm" aria-label={`Usuń analizę: ${jobTitle}`}>
            <Trash2 />
          </Button>
        ) : (
          <Button variant="outline">
            <Trash2 /> Usuń
          </Button>
        )}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Usunąć tę analizę?</AlertDialogTitle>
          <AlertDialogDescription>
            Analiza „{jobTitle}” wraz z zapisanym tekstem CV i treścią oferty zostanie trwale usunięta. Tej operacji nie można cofnąć.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Anuluj</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault();
              void remove();
            }}
            disabled={pending}
            variant="destructive"
          >
            {pending && <Loader2 className="animate-spin" />}
            Usuń analizę
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
