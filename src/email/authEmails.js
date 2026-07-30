function getAuthMessages(locale = "en", messages = {}) {
  const defaults =
    locale === "fr"
      ? {
          verify: {
            subject: "Vérification de votre adresse e-mail",
            title: "Vérification e-mail",
            greeting: "Bonjour {name},",
            intro:
              "Merci pour votre inscription sur tox. Veuillez vérifier votre adresse e-mail pour activer votre compte.",
            button: "Vérifier l'e-mail",
            copyHint:
              "Si le bouton ne fonctionne pas, copiez ce lien dans votre navigateur :",
            ignore:
              "Si vous n'êtes pas à l'origine de cette inscription, vous pouvez ignorer cet e-mail.",
          },
          reset: {
            subject: "Réinitialisation de votre mot de passe",
            title: "Réinitialiser le mot de passe",
            greeting: "Bonjour {name},",
            intro:
              "Vous avez demandé la réinitialisation de votre mot de passe. Cliquez sur le bouton ci-dessous pour définir un nouveau mot de passe.",
            button: "Réinitialiser le mot de passe",
            copyHint:
              "Si le bouton ne fonctionne pas, copiez ce lien dans votre navigateur :",
            ignore:
              "Si vous n'êtes pas à l'origine de cette demande, vous pouvez ignorer cet e-mail.",
            expires: "Ce lien expire après 15 minutes.",
          },
        }
      : {
          verify: {
            subject: "Verify your email address",
            title: "Email Verification",
            greeting: "Hello {name},",
            intro:
              "Thank you for registering with tox. Please verify your email address to activate your account.",
            button: "Verify Email",
            copyHint:
              "If the button does not work, please copy this link into your browser:",
            ignore: "If you did not register, you can ignore this email.",
          },
          reset: {
            subject: "Reset Password",
            title: "Reset Password",
            greeting: "Hello {name},",
            intro:
              "You requested to reset your password. Click the button below to set a new password.",
            button: "Reset Password",
            copyHint:
              "If the button does not work, please copy this link into your browser:",
            ignore:
              "If you did not make this request, you can ignore this email.",
            expires: "This link expires after 15 minutes.",
          },
        };

  return {
    verify: {
      ...defaults.verify,
      ...(messages.verify ?? {}),
    },
    reset: {
      ...defaults.reset,
      ...(messages.reset ?? {}),
    },
  };
}

function fill(template, params) {
  return template.replace(/\{(\w+)\}/g, (_, key) => params[key] ?? "");
}

function withLocale(url, locale) {
  try {
    const localizedUrl = new URL(url);
    localizedUrl.searchParams.set("locale", locale === "fr" ? "fr" : "en");
    return localizedUrl.toString();
  } catch {
    return url;
  }
}

export function emailVerificationTemplate(
  user,
  url,
  locale = "en",
  messages = {},
) {
  const m = getAuthMessages(locale, messages).verify;
  const name = user?.name || "";
  const localizedUrl = withLocale(url, locale);

  return {
    subject: m.subject,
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

            <p style="font-size: 16px; color: #1f2937; margin-bottom: 24px;">
              ${fill(m.greeting, { name })}
            </p>

            <p style="font-size: 14px; color: #4b5563; margin-bottom: 24px;">
              ${m.intro}
            </p>

            <div style="text-align: center; margin: 32px 0;">
              <a href="${localizedUrl}" style="display: inline-block; background-color: #3b82f6; color: #ffffff; text-decoration: none; padding: 12px 32px; border-radius: 6px; font-weight: 500; font-size: 16px;">
                ${m.button}
              </a>
            </div>

            <p style="font-size: 12px; color: #6b7280; margin-bottom: 16px;">
              ${m.copyHint}
            </p>
            <p style="font-size: 12px; color: #3b82f6; word-break: break-all; margin-bottom: 24px;">
              ${localizedUrl}
            </p>

            <div style="border-top: 1px solid #e5e7eb; padding-top: 16px; color: #6b7280; font-size: 12px;">
              <p style="margin: 0;">${m.ignore}</p>
            </div>
          </div>
        </body>
      </html>
    `,
    text: `${m.title}\n\n${fill(m.greeting, { name })}\n\n${m.intro}\n\n${m.button}: ${localizedUrl}\n\n${m.ignore}`,
  };
}

export function passwordResetTemplate(user, url, locale = "en", messages = {}) {
  const m = getAuthMessages(locale, messages).reset;
  const name = user?.name || "";
  const localizedUrl = withLocale(url, locale);

  return {
    subject: m.subject,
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

            <p style="font-size: 16px; color: #1f2937; margin-bottom: 24px;">
              ${fill(m.greeting, { name })}
            </p>

            <p style="font-size: 14px; color: #4b5563; margin-bottom: 24px;">
              ${m.intro}
            </p>

            <div style="text-align: center; margin: 32px 0;">
              <a href="${localizedUrl}" style="display: inline-block; background-color: #3b82f6; color: #ffffff; text-decoration: none; padding: 12px 32px; border-radius: 6px; font-weight: 500; font-size: 16px;">
                ${m.button}
              </a>
            </div>

            <p style="font-size: 12px; color: #6b7280; margin-bottom: 16px;">
              ${m.copyHint}
            </p>
            <p style="font-size: 12px; color: #3b82f6; word-break: break-all; margin-bottom: 24px;">
              ${localizedUrl}
            </p>

            <div style="border-top: 1px solid #e5e7eb; padding-top: 16px; color: #6b7280; font-size: 12px;">
              <p style="margin: 0;">${m.ignore}</p>
              <p style="margin: 8px 0 0 0;">${m.expires}</p>
            </div>
          </div>
        </body>
      </html>
    `,
    text: `${m.title}\n\n${fill(m.greeting, { name })}\n\n${m.intro}\n\n${m.button}: ${localizedUrl}\n\n${m.expires}\n${m.ignore}`,
  };
}
