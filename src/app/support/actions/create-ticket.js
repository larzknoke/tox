"use server";

import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import prisma from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { getMessages } from "@/lib/i18n";
import {
  supportTicketAdminEmail,
  supportTicketUserConfirmationEmail,
} from "@/email/supportTicketEmail";
import { isValidSupportTicketType } from "@/lib/support-ticket";
import {
  removeSupportTicketFiles,
  storeSupportAttachments,
  validateSupportAttachments,
} from "@/lib/support-attachments";

function getText(formData, key) {
  const value = formData?.get?.(key);
  return typeof value === "string" ? value.trim() : "";
}

export async function createSupportTicketAction(formData) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user) {
    return { success: false, error: "Not authenticated" };
  }

  const name = getText(formData, "name");
  const email = getText(formData, "email");
  const phone = getText(formData, "phone");
  const subject = getText(formData, "subject");
  const type = getText(formData, "type");
  const description = getText(formData, "description");
  const locale = getText(formData, "locale") === "fr" ? "fr" : "en";

  if (!name || !email || !phone || !subject || !description || !type) {
    return { success: false, error: "Missing required fields" };
  }

  if (!isValidSupportTicketType(type)) {
    return { success: false, error: "Invalid ticket type" };
  }

  let validatedAttachments;
  try {
    validatedAttachments = await validateSupportAttachments(
      formData.getAll("attachments"),
    );
  } catch (error) {
    console.error("Invalid support ticket attachments:", error);
    return { success: false, error: "Invalid attachments" };
  }

  let ticket;
  let storedAttachments = [];

  try {
    ticket = await prisma.supportTicket.create({
      data: {
        userId: session.user.id,
        name,
        email,
        phone,
        subject,
        type,
        description,
        status: "open",
      },
    });

    try {
      storedAttachments = await storeSupportAttachments(
        ticket.id,
        validatedAttachments,
      );

      if (storedAttachments.length) {
        await prisma.supportAttachment.createMany({
          data: storedAttachments.map((attachment) => ({
            supportTicketId: ticket.id,
            filename: attachment.filename,
            storageKey: attachment.storageKey,
            mimeType: attachment.mimeType,
            sizeBytes: attachment.sizeBytes,
          })),
        });
      }
    } catch (attachmentError) {
      await removeSupportTicketFiles(ticket.id).catch((cleanupError) => {
        console.error("Failed to clean up support ticket files:", cleanupError);
      });
      await prisma.supportTicket.delete({ where: { id: ticket.id } }).catch(
        (cleanupError) => {
          console.error("Failed to roll back support ticket:", cleanupError);
        },
      );
      throw attachmentError;
    }

    const messages = getMessages(locale);
    const supportTypes = messages?.support?.types ?? {};
    const adminPayload = supportTicketAdminEmail(ticket, locale, {
      ...(messages?.email?.support ?? {}),
      typeLabels: supportTypes,
    });
    const userPayload = supportTicketUserConfirmationEmail(ticket, locale, {
      ...(messages?.email?.support ?? {}),
      typeLabels: supportTypes,
    });

    const emailTasks = [];

    if (process.env.ADMIN_EMAIL) {
      emailTasks.push(
        sendEmail({
          to: process.env.ADMIN_EMAIL,
          subject: adminPayload.subject,
          html: adminPayload.html,
          text: adminPayload.text,
          attachments: storedAttachments.map((attachment) => ({
            filename: attachment.filename,
            path: attachment.absolutePath,
            contentType: attachment.mimeType,
          })),
        }),
      );
    }

    emailTasks.push(
      sendEmail({
        to: email,
        subject: userPayload.subject,
        html: userPayload.html,
        text: userPayload.text,
      }),
    );

    try {
      await Promise.all(emailTasks);
    } catch (emailError) {
      console.error("Support ticket emails failed:", emailError);
    }

    return { success: true, ticketId: ticket.id };
  } catch (error) {
    console.error("Error creating support ticket:", error);
    return { success: false, error: "Failed to create support ticket" };
  }
}
