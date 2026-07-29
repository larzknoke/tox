"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useTransition } from "react";
import { toast } from "sonner";
import { deleteUserAction } from "@/app/user/actions/delete-user";
import { t } from "@/lib/i18n";

export default function UserDeleteDialog({ open, onClose, user, messages }) {
  const [isPending, startTransition] = useTransition();

  if (!user) return null;

  function onDelete() {
    startTransition(async () => {
      try {
        await deleteUserAction(user.id);
        toast.success(
          t(messages?.deletedSuccess ?? "User {name} deleted", {
            name: user.name,
          }),
        );
        onClose();
      } catch (err) {
        toast.error(
          t(messages?.deleteFailed ?? "Error deleting user: {error}", {
            error: err.message || "Unknown error",
          }),
        );
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{messages?.title ?? "Confirm Deletion"}</DialogTitle>
        </DialogHeader>
        <p>
          {t(
            messages?.description ??
              "Are you sure you want to delete user {name} ({email})?",
            {
              name: user.name,
              email: user.email,
            },
          )}
        </p>
        <DialogFooter className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            {messages?.cancel ?? "Cancel"}
          </Button>
          <Button variant="destructive" onClick={onDelete} disabled={isPending}>
            {isPending
              ? (messages?.deleting ?? "Deleting...")
              : (messages?.delete ?? "Delete")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
