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
import { pluralPl } from "@/lib/format";

export function ClearHistoryButton({ count }: { count: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  async function clear() {
    setPending(true);
    try {
      const { deleted } = await apiFetch<{ deleted: number }>("/api/analyses", { method: "DELETE" });
      toast.success(`Usunięto ${deleted} ${pluralPl(deleted, "analizę", "analizy", "analiz")}`);
      setOpen(false);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Nie udało się wyczyścić historii.");
    } finally {
      setPending(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="destructive" disabled={count === 0}>
          <Trash2 /> Wyczyść historię
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Wyczyścić całą historię?</AlertDialogTitle>
          <AlertDialogDescription>
            Trwale usuniesz {count} {pluralPl(count, "analizę", "analizy", "analiz")} wraz z zapisanymi tekstami CV i ofertami. Tej
            operacji nie można cofnąć.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Anuluj</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault();
              void clear();
            }}
            disabled={pending}
            variant="destructive"
          >
            {pending && <Loader2 className="animate-spin" />}
            Usuń wszystko
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
