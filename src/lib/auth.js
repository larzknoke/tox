import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { PrismaClient } from "../../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { admin } from "better-auth/plugins";
import { sendEmail } from "./email.js";
import { getMessages } from "@/lib/i18n";
import { resolveLocaleFromRequest } from "@/lib/i18n-server";
import {
  emailVerificationTemplate,
  passwordResetTemplate,
} from "../email/authEmails.js";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    sendResetPassword: async ({ user, url, token }, request) => {
      const locale = resolveLocaleFromRequest(request);
      const messages = getMessages(locale);
      const mail = passwordResetTemplate(
        user,
        url,
        locale,
        messages?.email?.auth,
      );

      const promise = sendEmail({
        to: user.email,
        subject: mail.subject,
        html: mail.html,
        text: mail.text,
      });

      // Prevents timing attacks
      // Ensures email delivery on Vercel
      if (request?.waitUntil) {
        request.waitUntil(promise);
      } else {
        await promise;
      }
    },
  },
  emailVerification: {
    autoSignInAfterVerification: false,
    sendVerificationEmail: async ({ user, url }, request) => {
      const locale = resolveLocaleFromRequest(request);
      const messages = getMessages(locale);
      const mail = emailVerificationTemplate(
        user,
        url,
        locale,
        messages?.email?.auth,
      );

      const promise = sendEmail({
        to: user.email,
        subject: mail.subject,
        html: mail.html,
        text: mail.text,
      });

      // Prevents timing attacks
      // Ensures email delivery on Vercel
      if (request?.waitUntil) {
        request.waitUntil(promise);
      } else {
        await promise;
      }
    },
  },
  secret: process.env.BETTER_AUTH_SECRET,
  appUrl: process.env.BETTER_AUTH_URL || "http://localhost:3000",
  session: {
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  plugins: [
    admin({
      roles: ["ADMIN", "CUSTOMER"],
      defaultRole: "CUSTOMER",
      adminRole: "ADMIN",
    }),
  ],
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          // Every new signup must be approved by an admin before login is allowed.
          try {
            await prisma.user.update({
              where: { id: user.id },
              data: {
                approved: false,
                approvedAt: null,
                approvedBy: null,
                banned: true,
                banReason: "PENDING_APPROVAL",
              },
            });
          } catch (error) {
            console.error("Error marking new user as pending approval:", error);
          }

          // Send notification email to admin when a new user signs up
          try {
            const { sendAdminNewUserNotification } =
              await import("./send-new-user-email.js");
            await sendAdminNewUserNotification(user);
          } catch (error) {
            console.error(
              "Error sending admin notification for new signup:",
              error,
            );
            // Don't throw - we don't want to fail the signup if email fails
          }
        },
      },
    },
  },
});
