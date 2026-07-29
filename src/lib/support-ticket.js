export const SUPPORT_TICKET_STATUSES = [
  "open",
  "in_progress",
  "resolved",
  "closed",
];

export const SUPPORT_TICKET_TYPES = [
  "NON_RECEIPT_OF_PARCEL",
  "BILLING_ERROR",
  "MISSING_OR_DAMAGED_ITEM",
  "RETURN_REQUEST",
  "SITE_ACCESS",
  "ORDER_CANCELLATION",
  "ACCOUNT_CREATION_UPDATE",
];

export function isValidSupportTicketStatus(value) {
  return SUPPORT_TICKET_STATUSES.includes(value);
}

export function isValidSupportTicketType(value) {
  return SUPPORT_TICKET_TYPES.includes(value);
}
