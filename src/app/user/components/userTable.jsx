"use client";
import { useRouter } from "next/navigation";
import { PlusIcon } from "lucide-react";
import { useState } from "react";
import { formatDate } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import UserListDropdown from "./userListDropdown";
import UserDeleteDialog from "./userDeleteDialog";
import UserEditDialog from "./userEditDialog";

function UserTable({ users, session, messages }) {
  const router = useRouter();
  const [deleteDialogState, setDeleteDialogState] = useState({
    open: false,
    user: null,
  });
  const [editDialogState, setEditDialogState] = useState({
    open: false,
    user: null,
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [pendingOnly, setPendingOnly] = useState(false);

  const openDeleteDialog = (user) => setDeleteDialogState({ open: true, user });
  const closeDeleteDialog = () =>
    setDeleteDialogState({ open: false, user: null });

  const openEditDialog = (user) => setEditDialogState({ open: true, user });
  const closeEditDialog = () => setEditDialogState({ open: false, user: null });

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase());

    if (!pendingOnly) {
      return matchesSearch;
    }

    return matchesSearch && !user.approved;
  });

  const getRoleBadge = (role) => {
    if (!role) return "-";
    const roleMap = {
      CUSTOMER: messages?.roles?.customer ?? "Customer",
      ADMIN: messages?.roles?.admin ?? "Admin",
    };
    return roleMap[role] || role;
  };

  const getStatusBadge = (user) => {
    if (!user.approved) {
      return {
        label: messages?.statuses?.pendingApproval ?? "Pending Approval",
        className: "bg-amber-100 text-amber-800 hover:bg-amber-100",
      };
    }

    if (user.banned) {
      return {
        label: messages?.statuses?.banned ?? "Banned",
        className: "bg-red-100 text-red-800 hover:bg-red-100",
      };
    }

    if (user.emailVerified) {
      return {
        label: messages?.statuses?.active ?? "Active",
        className: "bg-emerald-100 text-emerald-800 hover:bg-emerald-100",
      };
    }

    return {
      label: messages?.statuses?.unverified ?? "Unverified",
      className: "bg-slate-100 text-slate-700 hover:bg-slate-100",
    };
  };

  const getOrganization = (user) =>
    user.defaultBillingAddress?.company || user.addresses?.[0]?.company || "-";

  return (
    <>
      <div className="w-full flex flex-row gap-6 justify-between">
        <InputGroup className="max-w-sm">
          <InputGroupInput
            placeholder={
              messages?.searchPlaceholder ?? "Search by name or email..."
            }
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              variant="secondary"
              onClick={() => setSearchTerm("")}
            >
              {searchTerm
                ? (messages?.resetButton ?? "Reset")
                : (messages?.searchButton ?? "Search")}
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
        <Button
          type="button"
          variant={pendingOnly ? "default" : "outline"}
          onClick={() => setPendingOnly((value) => !value)}
        >
          {pendingOnly
            ? (messages?.showingPendingOnly ?? "Showing Pending Only")
            : (messages?.pendingOnly ?? "Pending Only")}
        </Button>
      </div>
      <Table>
        <TableCaption>{messages?.tableCaption ?? "All Users"}</TableCaption>
        <TableHeader>
          <TableRow>
            {/* <TableHead>
              {messages?.table?.organization ??
                messages?.organization ??
                "Organisation"}
            </TableHead> */}
            <TableHead>{messages?.table?.name ?? "Name"}</TableHead>
            <TableHead>{messages?.table?.email ?? "Email"}</TableHead>
            <TableHead>{messages?.table?.role ?? "Role"}</TableHead>
            <TableHead>{messages?.table?.status ?? "Status"}</TableHead>
            <TableHead>{messages?.table?.created ?? "Created"}</TableHead>
            <TableHead>{messages?.table?.lastLogin ?? "Last Login"}</TableHead>
            <TableHead className="text-right"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredUsers.map((user) => (
            <TableRow key={user.id}>
              {/* <TableCell className="font-medium">
                {getOrganization(user)}
              </TableCell> */}
              <TableCell className="font-medium">{user.name}</TableCell>
              <TableCell>{user.email}</TableCell>
              <TableCell>{getRoleBadge(user.role)}</TableCell>
              <TableCell>
                <Badge
                  variant="secondary"
                  className={getStatusBadge(user).className}
                >
                  {getStatusBadge(user).label}
                </Badge>
              </TableCell>
              <TableCell>{formatDate(user.createdAt)}</TableCell>
              <TableCell>
                {user.sessions?.[0]
                  ? formatDate(user.sessions[0].createdAt)
                  : "-"}
              </TableCell>
              <TableCell className="text-right">
                <UserListDropdown
                  messages={messages?.dropdown}
                  onDeleteClick={() => openDeleteDialog(user)}
                  onEditClick={() => openEditDialog(user)}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <UserDeleteDialog
        open={deleteDialogState.open}
        user={deleteDialogState.user}
        messages={messages?.deleteDialog}
        onClose={() => {
          setDeleteDialogState({ open: false, user: null });
          router.refresh();
        }}
      />
      <UserEditDialog
        open={editDialogState.open}
        user={editDialogState.user}
        messages={messages?.editDialog}
        onClose={() => {
          setEditDialogState({ open: false, user: null });
          router.refresh();
        }}
      />
    </>
  );
}

export default UserTable;
