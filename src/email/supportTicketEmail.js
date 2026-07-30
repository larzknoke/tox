import { SUPPORT_TICKET_TYPES } from "@/lib/support-ticket";

function safe(value) {
  return String(value ?? "")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function normalizeLocale(locale) {
  return locale === "fr" ? "fr" : "en";
}

function formatDate(date, locale = "en") {
  return new Date(date).toLocaleString(locale === "fr" ? "fr-FR" : "en-GB", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getTypeLabel(type, locale = "en", labels = {}) {
  if (!SUPPORT_TICKET_TYPES.includes(type)) return type;

  const defaults =
    locale === "fr"
      ? {
          NON_RECEIPT_OF_PARCEL: "Non-réception de colis",
          BILLING_ERROR: "Erreur de facturation",
          MISSING_OR_DAMAGED_ITEM: "Article manquant ou endommagé",
          RETURN_REQUEST: "Demande de retour",
          SITE_ACCESS: "Accès au site",
          ORDER_CANCELLATION: "Annulation de commande",
          ACCOUNT_CREATION_UPDATE: "Création ou mise à jour de compte",
        }
      : {
          NON_RECEIPT_OF_PARCEL: "Non-receipt of parcel",
          BILLING_ERROR: "Billing error",
          MISSING_OR_DAMAGED_ITEM: "Missing or damaged item",
          RETURN_REQUEST: "Return request",
          SITE_ACCESS: "Site access",
          ORDER_CANCELLATION: "Order cancellation",
          ACCOUNT_CREATION_UPDATE: "Account creation or update",
        };

  return labels[type] ?? defaults[type] ?? type;
}

function getSupportMailMessages(locale = "en", messages = {}) {
  const defaults =
    locale === "fr"
      ? {
          admin: {
            subject: "Nouveau ticket support #{id} - {subject}",
            title: "Nouveau ticket support #{id}",
            intro: "Un nouveau ticket support a été créé.",
            labels: {
              status: "Statut",
              createdAt: "Date de création",
              userId: "ID utilisateur",
              name: "Nom",
              email: "E-mail",
              phone: "Téléphone",
              type: "Type",
              subject: "Sujet",
              description: "Description",
            },
          },
          user: {
            subject: "Votre ticket support #{id} a bien été reçu",
            title: "Nous avons bien reçu votre demande",
            intro: "Votre ticket #{id} est en cours de traitement.",
            labels: {
              subject: "Sujet",
              type: "Type",
              date: "Date",
              status: "Statut",
            },
            closing:
              "Notre équipe support reviendra vers vous dès que possible.",
          },
        }
      : {
          admin: {
            subject: "New support ticket #{id} - {subject}",
            title: "New support ticket #{id}",
            intro: "A new support ticket has been created.",
            labels: {
              status: "Status",
              createdAt: "Created at",
              userId: "User ID",
              name: "Name",
              email: "Email",
              phone: "Phone",
              type: "Type",
              subject: "Subject",
              description: "Description",
            },
          },
          user: {
            subject: "Your support ticket #{id} has been received",
            title: "We have received your request",
            intro: "Your ticket #{id} is now being processed.",
            labels: {
              subject: "Subject",
              type: "Type",
              date: "Date",
              status: "Status",
            },
            closing:
              "Our support team will get back to you as soon as possible.",
          },
        };

  return {
    admin: {
      ...defaults.admin,
      ...(messages.admin ?? {}),
      labels: {
        ...defaults.admin.labels,
        ...(messages.admin?.labels ?? {}),
      },
    },
    user: {
      ...defaults.user,
      ...(messages.user ?? {}),
      labels: {
        ...defaults.user.labels,
        ...(messages.user?.labels ?? {}),
      },
    },
  };
}

function fill(template, params) {
  return template.replace(/\{(\w+)\}/g, (_, key) => params[key] ?? "");
}

export function supportTicketAdminEmail(ticket, locale = "en", messages = {}) {
  const normalizedLocale = normalizeLocale(locale);
  const m = getSupportMailMessages(normalizedLocale, messages).admin;
  const typeLabel = getTypeLabel(
    ticket.type,
    normalizedLocale,
    messages?.typeLabels ?? {},
  );
  const subject = fill(m.subject, {
    id: ticket.id,
    subject: ticket.subject,
  });

  return {
    subject,
    html: `
      <h2>${safe(fill(m.title, { id: ticket.id }))}</h2>
      <p>${safe(m.intro)}</p>
      <ul>
        <li><strong>${safe(m.labels.status)}:</strong> ${safe(ticket.status)}</li>
        <li><strong>${safe(m.labels.createdAt)}:</strong> ${safe(formatDate(ticket.createdAt, normalizedLocale))}</li>
        <li><strong>${safe(m.labels.userId)}:</strong> ${safe(ticket.userId || "-")}</li>
        <li><strong>${safe(m.labels.name)}:</strong> ${safe(ticket.name)}</li>
        <li><strong>${safe(m.labels.email)}:</strong> ${safe(ticket.email)}</li>
        <li><strong>${safe(m.labels.phone)}:</strong> ${safe(ticket.phone)}</li>
        <li><strong>${safe(m.labels.type)}:</strong> ${safe(typeLabel)}</li>
        <li><strong>${safe(m.labels.subject)}:</strong> ${safe(ticket.subject)}</li>
      </ul>
      <p><strong>${safe(m.labels.description)}:</strong></p>
      <p style="white-space: pre-wrap;">${safe(ticket.description)}</p>
    `,
    text: `${fill(m.title, { id: ticket.id })}\n\n${m.intro}\n\n${m.labels.status}: ${ticket.status}\n${m.labels.createdAt}: ${formatDate(ticket.createdAt, normalizedLocale)}\n${m.labels.userId}: ${ticket.userId || "-"}\n${m.labels.name}: ${ticket.name}\n${m.labels.email}: ${ticket.email}\n${m.labels.phone}: ${ticket.phone}\n${m.labels.type}: ${typeLabel}\n${m.labels.subject}: ${ticket.subject}\n\n${m.labels.description}:\n${ticket.description}`,
  };
}

export function supportTicketUserConfirmationEmail(
  ticket,
  locale = "en",
  messages = {},
) {
  const normalizedLocale = normalizeLocale(locale);
  const m = getSupportMailMessages(normalizedLocale, messages).user;
  const typeLabel = getTypeLabel(
    ticket.type,
    normalizedLocale,
    messages?.typeLabels ?? {},
  );

  return {
    subject: fill(m.subject, { id: ticket.id }),
    html: `
      <h2>${safe(m.title)}</h2>
      <p>${safe(fill(m.intro, { id: ticket.id }))}</p>
      <ul>
        <li><strong>${safe(m.labels.subject)}:</strong> ${safe(ticket.subject)}</li>
        <li><strong>${safe(m.labels.type)}:</strong> ${safe(typeLabel)}</li>
        <li><strong>${safe(m.labels.date)}:</strong> ${safe(formatDate(ticket.createdAt, normalizedLocale))}</li>
        <li><strong>${safe(m.labels.status)}:</strong> ${safe(ticket.status)}</li>
      </ul>
      <p>${safe(m.closing)}</p>
    `,
    text: `${m.title}\n\n${fill(m.intro, { id: ticket.id })}\n\n${m.labels.subject}: ${ticket.subject}\n${m.labels.type}: ${typeLabel}\n${m.labels.date}: ${formatDate(ticket.createdAt, normalizedLocale)}\n${m.labels.status}: ${ticket.status}\n\n${m.closing}`,
  };
}
