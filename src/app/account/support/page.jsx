import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth-helper";
import prisma from "@/lib/prisma";
import { PageHeader } from "@/components/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { getLocale } from "@/lib/i18n-server";
import { getMessages } from "@/lib/i18n";
import SupportTable from "@/app/admin/support/components/SupportTable";

async function getMySupportTickets(userId) {
  return prisma.supportTicket.findMany({
    where: {
      userId,
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      attachments: {
        select: {
          id: true,
          filename: true,
          mimeType: true,
          sizeBytes: true,
        },
        orderBy: { createdAt: "asc" },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

async function AccountSupportPage() {
  const session = await requireSession();
  if (!session?.user?.id) redirect("/signin");

  const locale = await getLocale();
  const messages = getMessages(locale);

  const raw = await getMySupportTickets(session.user.id);
  const tickets = raw.map((ticket) => ({
    ...ticket,
    createdAt: ticket.createdAt.toISOString(),
    updatedAt: ticket.updatedAt.toISOString(),
  }));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={messages.support?.user?.pageTitle ?? "My Support Tickets"}
      />
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <SupportTable
          tickets={tickets}
          canEditStatus={false}
          emptyTextKey="support.user.noTickets"
          showReporterColumns={false}
        />
      </Suspense>
    </div>
  );
}

export default AccountSupportPage;
