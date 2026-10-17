import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import type { AuthEmail } from "./config";

let transporter: Transporter | undefined;

function getTransporter(): Transporter {
  if (transporter) {
    return transporter;
  }

  const port = Number(process.env.SMTP_PORT ?? "1025");

  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error("SMTP_PORT must be a valid TCP port.");
  }

  const user = process.env.SMTP_USER;
  const password = process.env.SMTP_PASSWORD;

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST ?? "127.0.0.1",
    port,
    secure: process.env.SMTP_SECURE === "true",
    ...(user && password ? { auth: { user, pass: password } } : {}),
  });

  return transporter;
}

export async function sendAuthEmail(message: AuthEmail): Promise<void> {
  await getTransporter().sendMail({
    from: process.env.SMTP_FROM ?? "Mvuvi <noreply@localhost>",
    ...message,
  });
}
