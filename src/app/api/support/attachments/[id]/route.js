import { auth } from "@/lib/auth";
import { hasRole } from "@/lib/roles";
import prisma from "@/lib/prisma";
import { readSupportAttachment } from "@/lib/support-attachments";

export const runtime = "nodejs";

function contentDisposition(filename) {
  const fallback = filename
    .replace(/[\r\n]/g, "")
    .replace(/[^\x20-\x7e]/g, "_")
    .replace(/["\\]/g, "_");
  const encoded = encodeURIComponent(filename).replace(/['()*]/g, (character) =>
    `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );

  return `attachment; filename="${fallback || "attachment"}"; filename*=UTF-8''${encoded}`;
}

export async function GET(request, { params }) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const attachmentId = Number((await params).id);
  if (!Number.isSafeInteger(attachmentId) || attachmentId <= 0) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  const attachment = await prisma.supportAttachment.findUnique({
    where: { id: attachmentId },
    include: {
      supportTicket: {
        select: { userId: true },
      },
    },
  });

  if (!attachment) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  const isOwner = attachment.supportTicket.userId === session.user.id;
  if (!isOwner && !hasRole(session, "ADMIN")) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const file = await readSupportAttachment(attachment.storageKey);
    return new Response(file, {
      headers: {
        "Content-Type": attachment.mimeType,
        "Content-Length": String(file.length),
        "Content-Disposition": contentDisposition(attachment.filename),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Failed to read support attachment:", error);
    return Response.json({ error: "Not found" }, { status: 404 });
  }
}
