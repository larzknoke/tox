import { sendEmail } from "./email.js";
import { userApprovedEmail } from "../email/userApprovedEmail.js";
import { getMessages } from "@/lib/i18n";

export async function sendUserApprovedNotification(user, locale = "en") {
  if (!user?.email) {
    return;
  }

  const messages = getMessages(locale);
  const emailContent = userApprovedEmail(
    user,
    locale,
    messages?.email?.userApproved,
  );

  await sendEmail({
    to: user.email,
    ...emailContent,
  });
}
