import nodemailer from "nodemailer";

export interface Mail {
  to: string;
  subject: string;
  text: string;
}

async function deliver(mail: Mail): Promise<void> {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM } = process.env;

  if (!SMTP_HOST) {
    if (process.env.NODE_ENV === "production") throw new Error("SMTP_HOST ausente: nenhum e-mail sai em produção sem ele.");
    console.info(`\n[e-mail] Para: ${mail.to}\n[e-mail] Assunto: ${mail.subject}\n\n${mail.text}\n`);
    return;
  }
  if (!EMAIL_FROM) throw new Error("EMAIL_FROM ausente: defina o remetente dos e-mails.");

  const port = Number(SMTP_PORT || 587);
  const transport = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    // Em produção o e-mail só sai por conexão cifrada.
    requireTLS: process.env.NODE_ENV === "production" && port !== 465,
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  await transport.sendMail({ from: EMAIL_FROM, ...mail });
}

/** Envia o e-mail e diz se saiu. A causa da falha fica no log, sem o destinatário nem o texto. */
export async function sendMail(mail: Mail): Promise<boolean> {
  try {
    await deliver(mail);
    return true;
  } catch (error) {
    console.error("[sendMail] Falha no envio:", error);
    return false;
  }
}
