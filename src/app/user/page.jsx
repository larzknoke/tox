import { Suspense } from "react";
import UserTable from "./components/userTable";
import prisma from "@/lib/prisma";
import { Skeleton } from "@/components/ui/skeleton";
import { requireSession } from "@/lib/auth-helper";
import { hasRole } from "@/lib/roles";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { getLocale } from "@/lib/i18n-server";
import { getMessages } from "@/lib/i18n";

async function getUsers() {
  const users = await prisma.user.findMany({
    include: {
      defaultBillingAddress: true,
      addresses: true,
      sessions: {
        orderBy: {
          createdAt: "desc",
        },
        take: 1,
      },
      accounts: true,
    },
    orderBy: {
      name: "asc",
    },
  });
  return users;
}

async function UserManagement() {
  const session = await requireSession();

  // Only allow admin users
  if (!hasRole(session, "ADMIN")) {
    redirect("/");
  }

  const locale = await getLocale();
  const messages = getMessages(locale);
  const users = await getUsers();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={messages.adminUsers?.pageTitle ?? "User Management"} />
      <Suspense fallback={<Skeleton />}>
        <UserTable
          users={users}
          session={session}
          messages={messages.adminUsers}
        />
      </Suspense>
    </div>
  );
}

export default UserManagement;
