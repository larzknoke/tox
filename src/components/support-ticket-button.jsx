"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { MessageCircleQuestionMark, Paperclip, X } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { useLocale } from "@/lib/locale-context";
import { SUPPORT_TICKET_TYPES } from "@/lib/support-ticket";
import { createSupportTicketAction } from "@/app/support/actions/create-ticket";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  subject: "",
  type: SUPPORT_TICKET_TYPES[0],
  description: "",
};

const MAX_ATTACHMENTS = 5;
const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
const ALLOWED_ATTACHMENT_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
]);
const ALLOWED_ATTACHMENT_EXTENSIONS = /\.(pdf|jpe?g|png)$/i;

function formatFileSize(bytes) {
  if (bytes < 1024 * 1024) return `${Math.ceil(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function SupportTicketButton() {
  const { data: session, isPending: isSessionPending } =
    authClient.useSession();
  const { locale, t } = useLocale();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [attachments, setAttachments] = useState([]);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const fileInputRef = useRef(null);

  const canRender = !isSessionPending && Boolean(session?.user);

  if (!canRender) {
    return null;
  }

  function handleOpenChange(nextOpen) {
    setOpen(nextOpen);
    if (!nextOpen) {
      setError("");
    }
  }

  function onSubmit(event) {
    event.preventDefault();
    setError("");

    if (
      !form.name.trim() ||
      !form.email.trim() ||
      !form.phone.trim() ||
      !form.subject.trim() ||
      !form.description.trim() ||
      !form.type
    ) {
      setError(t("support.validation.required"));
      return;
    }

    startTransition(async () => {
      const formData = new FormData();
      Object.entries(form).forEach(([key, value]) => formData.set(key, value));
      formData.set("locale", locale);
      attachments.forEach((file) => formData.append("attachments", file));

      const result = await createSupportTicketAction(formData);

      if (result.success) {
        toast.success(t("support.feedback.received"));
        setForm({
          ...EMPTY_FORM,
          name: session.user.name ?? "",
          email: session.user.email ?? "",
        });
        setAttachments([]);
        if (fileInputRef.current) fileInputRef.current.value = "";
        setOpen(false);
        return;
      }

      const message =
        result.error === "Not authenticated"
          ? t("support.feedback.notAuthenticated")
          : result.error === "Invalid attachments"
            ? t("support.validation.attachmentsInvalid")
          : t("support.feedback.failed");
      setError(message);
      toast.error(message);
    });
  }

  function handleFilesSelected(event) {
    const selectedFiles = Array.from(event.target.files || []);
    const nextAttachments = [...attachments, ...selectedFiles];

    if (nextAttachments.length > MAX_ATTACHMENTS) {
      setError(t("support.validation.attachmentsCount"));
      event.target.value = "";
      return;
    }

    if (
      nextAttachments.some(
        (file) =>
          file.size <= 0 ||
          !ALLOWED_ATTACHMENT_TYPES.has(file.type) ||
          !ALLOWED_ATTACHMENT_EXTENSIONS.test(file.name),
      )
    ) {
      setError(t("support.validation.attachmentsType"));
      event.target.value = "";
      return;
    }

    const totalSize = nextAttachments.reduce((sum, file) => sum + file.size, 0);
    if (totalSize > MAX_ATTACHMENT_BYTES) {
      setError(t("support.validation.attachmentsSize"));
      event.target.value = "";
      return;
    }

    setAttachments(nextAttachments);
    setError("");
    event.target.value = "";
  }

  function removeAttachment(index) {
    setAttachments((files) => files.filter((_, fileIndex) => fileIndex !== index));
    setError("");
  }

  return (
    <>
      <Button
        type="button"
        className="fixed bottom-4 right-4 z-50 bg-red-600 text-white hover:bg-red-700 shadow-lg md:bottom-6 md:right-6"
        onClick={() => {
          setForm((prev) => ({
            ...prev,
            name: prev.name || session.user.name || "",
            email: prev.email || session.user.email || "",
          }));
          setOpen(true);
        }}
      >
        <MessageCircleQuestionMark className="h-4 w-4 mr-2" />
        {t("support.button")}
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-h-[calc(100vh-2rem)] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{t("support.dialogTitle")}</DialogTitle>
            <DialogDescription>
              {t("support.dialogDescription")}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={onSubmit} className="space-y-4">
            {error ? (
              <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {error}
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="support-name">{t("support.fields.name")}</Label>
                <Input
                  id="support-name"
                  value={form.name}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, name: event.target.value }))
                  }
                  disabled={isPending}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="support-email">
                  {t("support.fields.email")}
                </Label>
                <Input
                  id="support-email"
                  type="email"
                  value={form.email}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, email: event.target.value }))
                  }
                  disabled={isPending}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="support-phone">
                  {t("support.fields.phone")}
                </Label>
                <Input
                  id="support-phone"
                  value={form.phone}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, phone: event.target.value }))
                  }
                  disabled={isPending}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="support-type">{t("support.fields.type")}</Label>
                <Select
                  value={form.type}
                  onValueChange={(value) =>
                    setForm((prev) => ({ ...prev, type: value }))
                  }
                  disabled={isPending}
                >
                  <SelectTrigger id="support-type" className="w-full">
                    <SelectValue placeholder={t("support.fields.type")} />
                  </SelectTrigger>
                  <SelectContent>
                    {SUPPORT_TICKET_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {t(`support.types.${type}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="support-subject">
                {t("support.fields.subject")}
              </Label>
              <Input
                id="support-subject"
                value={form.subject}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, subject: event.target.value }))
                }
                disabled={isPending}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="support-description">
                {t("support.fields.description")}
              </Label>
              <Textarea
                id="support-description"
                value={form.description}
                onChange={(event) =>
                  setForm((prev) => ({
                    ...prev,
                    description: event.target.value,
                  }))
                }
                rows={6}
                disabled={isPending}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="support-attachments">
                {t("support.fields.attachments")}
              </Label>
              <Input
                ref={fileInputRef}
                id="support-attachments"
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                onChange={handleFilesSelected}
                disabled={isPending || attachments.length >= MAX_ATTACHMENTS}
              />
              <p className="text-xs text-muted-foreground">
                {t("support.attachments.hint")}
              </p>
              {attachments.length ? (
                <ul className="space-y-2">
                  {attachments.map((file, index) => (
                    <li
                      key={`${file.name}-${file.size}-${file.lastModified}-${index}`}
                      className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm"
                    >
                      <Paperclip className="h-4 w-4 shrink-0" />
                      <span className="min-w-0 flex-1 truncate">{file.name}</span>
                      <span className="shrink-0 text-muted-foreground">
                        {formatFileSize(file.size)}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => removeAttachment(index)}
                        disabled={isPending}
                        aria-label={t("support.attachments.remove")}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            <DialogFooter>
              <Button type="button" variant="ghost" asChild>
                <Link href="/account/support">
                  {t("support.user.openMyTickets")}
                </Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={isPending}
              >
                {t("support.cancel")}
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? t("support.submitting") : t("support.submit")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
