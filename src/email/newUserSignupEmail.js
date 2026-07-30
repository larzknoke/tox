function getMessages(locale = "en", messages = {}) {
  const defaults =
    locale === "fr"
      ? {
          subject: "Nouvelle inscription utilisateur - {name}",
          title: "Nouvelle inscription utilisateur",
          banner: "Un nouvel utilisateur s'est inscrit sur tox.",
          sectionTitle: "Informations utilisateur",
          labels: {
            name: "Nom",
            email: "E-mail",
            registrationDate: "Date d'inscription",
            emailVerified: "E-mail vérifié",
          },
          yes: "Oui",
          no: "Non",
          notAvailable: "N/A",
          pendingInfo:
            "Cet utilisateur est en attente de validation et ne peut pas encore se connecter. Merci de vérifier et d'approuver le compte dans la gestion des utilisateurs.",
          footer:
            "Cet e-mail a été envoyé automatiquement par l'application tox.",
        }
      : {
          subject: "New User Registration - {name}",
          title: "New User Registration",
          banner: "A new user has registered in tox.",
          sectionTitle: "User Information",
          labels: {
            name: "Name",
            email: "E-Mail",
            registrationDate: "Registration Date",
            emailVerified: "Email Verified",
          },
          yes: "Yes",
          no: "No",
          notAvailable: "N/A",
          pendingInfo:
            "This user is pending approval and cannot sign in yet. Please review and approve the account in User Management.",
          footer: "This email was sent automatically by the tox application.",
        };

  return {
    ...defaults,
    ...messages,
    labels: {
      ...defaults.labels,
      ...(messages.labels ?? {}),
    },
  };
}

function fill(template, params) {
  return template.replace(/\{(\w+)\}/g, (_, key) => params[key] ?? "");
}

export const newUserSignupEmail = (user, locale = "en", messages = {}) => {
  const m = getMessages(locale, messages);
  const dateLocale = locale === "fr" ? "fr-FR" : "en-GB";
  const formatDate = (date) => {
    return new Date(date).toLocaleDateString(dateLocale, {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const userName = user?.name || m.notAvailable;
  const subject = fill(m.subject, { name: userName });

  return {
    subject,
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>${m.title}</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9fafb;">
          <div style="background-color: #ffffff; border-radius: 8px; padding: 24px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
            <div style="border-bottom: 3px solid #3b82f6; padding-bottom: 16px; margin-bottom: 24px;">
              <h1 style="margin: 0; color: #1f2937; font-size: 24px;">${m.title}</h1>
            </div>

            <div style="background-color: #f0f9ff; border-left: 4px solid #3b82f6; padding: 16px; margin-bottom: 24px; border-radius: 4px;">
              <p style="margin: 0; color: #1e40af; font-weight: 500;">
                ${m.banner}
              </p>
            </div>

            <div style="margin-bottom: 24px;">
              <h3 style="color: #1f2937; margin-top: 0; font-size: 16px; border-bottom: 1px solid #e5e7eb; padding-bottom: 8px;">${m.sectionTitle}</h3>
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 12px 0; font-weight: 500; color: #4b5563; width: 30%;">${m.labels.name}:</td>
                  <td style="padding: 12px 0; color: #1f2937;">${userName}</td>
                </tr>
                <tr>
                  <td style="padding: 12px 0; font-weight: 500; color: #4b5563;">${m.labels.email}:</td>
                  <td style="padding: 12px 0; color: #1f2937;">
                    <a href="mailto:${user.email}" style="color: #3b82f6; text-decoration: none;">${user.email}</a>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 12px 0; font-weight: 500; color: #4b5563;">${m.labels.registrationDate}:</td>
                  <td style="padding: 12px 0; color: #1f2937;">${formatDate(user.createdAt)}</td>
                </tr>
                <tr>
                  <td style="padding: 12px 0; font-weight: 500; color: #4b5563;">${m.labels.emailVerified}:</td>
                  <td style="padding: 12px 0; color: #1f2937;">${user.emailVerified ? m.yes : m.no}</td>
                </tr>
              </table>
            </div>

            <div style="background-color: #f3f4f6; padding: 16px; border-radius: 4px; margin-bottom: 24px;">
              <p style="margin: 0; color: #6b7280; font-size: 14px;">
                ${m.pendingInfo}
              </p>
            </div>

            <div style="border-top: 1px solid #e5e7eb; padding-top: 16px; color: #6b7280; font-size: 12px;">
              <p style="margin: 0;">${m.footer}</p>
            </div>
          </div>
        </body>
      </html>
    `,
    text: `${m.title}\n\n${m.banner}\n\n${m.sectionTitle}:\n- ${m.labels.name}: ${userName}\n- ${m.labels.email}: ${user.email}\n- ${m.labels.registrationDate}: ${formatDate(user.createdAt)}\n- ${m.labels.emailVerified}: ${user.emailVerified ? m.yes : m.no}\n\n${m.pendingInfo}\n\n${m.footer}`,
  };
};
