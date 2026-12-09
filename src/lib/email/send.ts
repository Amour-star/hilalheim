import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ReactElement } from "react";
import { render } from "react-email";
import { Resend } from "resend";
import { serverEnv } from "@/lib/env.server";

export type EmailMessage = {
  to: string | string[];
  subject: string;
  react: ReactElement;
  bcc?: string[];
  replyTo?: string;
  /** Short label for logs, e.g. "order-confirmation". */
  tag: string;
};

export type DeliveryPlan =
  { mode: "send"; to: string[]; bcc: string[]; redirected: boolean } | { mode: "log"; reason: string };

/**
 * Decides whether an email really goes out. Real sending needs EMAIL_MODE=send and a Resend key.
 * Outside the production deployment, real customers are never emailed: messages either go to
 * EMAIL_TEST_RECIPIENT (if set) or are only logged.
 */
export function planDelivery(
  message: Pick<EmailMessage, "to" | "bcc">,
  env: { EMAIL_MODE?: string; RESEND_API_KEY?: string; EMAIL_TEST_RECIPIENT?: string; VERCEL_ENV?: string },
): DeliveryPlan {
  if (env.EMAIL_MODE !== "send") return { mode: "log", reason: "EMAIL_MODE is not 'send'" };
  if (!env.RESEND_API_KEY) return { mode: "log", reason: "RESEND_API_KEY missing" };
  const to = [message.to].flat();
  const bcc = message.bcc ?? [];
  if (env.VERCEL_ENV === "production") return { mode: "send", to, bcc, redirected: false };
  if (env.EMAIL_TEST_RECIPIENT) return { mode: "send", to: [env.EMAIL_TEST_RECIPIENT], bcc: [], redirected: true };
  return { mode: "log", reason: "not production and no EMAIL_TEST_RECIPIENT" };
}

let resend: Resend | undefined;

export async function sendEmail(message: EmailMessage): Promise<{ ok: boolean; id?: string; mode: "send" | "log" }> {
  const env = serverEnv();
  const plan = planDelivery(message, {
    EMAIL_MODE: env.EMAIL_MODE,
    RESEND_API_KEY: env.RESEND_API_KEY,
    EMAIL_TEST_RECIPIENT: env.EMAIL_TEST_RECIPIENT,
    VERCEL_ENV: process.env.VERCEL_ENV,
  });
  const html = await render(message.react);

  if (plan.mode === "log") {
    console.info(
      `[email:${message.tag}] not sent (${plan.reason}) → ${[message.to].flat().join(", ")}: ${message.subject}`,
    );
    await writeOutbox(message, html);
    return { ok: true, mode: "log" };
  }

  resend ??= new Resend(env.RESEND_API_KEY);
  const subject = plan.redirected ? `[TEST → ${[message.to].flat().join(", ")}] ${message.subject}` : message.subject;
  const { data, error } = await resend.emails.send({
    from: env.EMAIL_FROM ?? "Hilal & Heim <bestellung@hilalheim.de>",
    to: plan.to,
    bcc: plan.bcc.length ? plan.bcc : undefined,
    replyTo: message.replyTo,
    subject,
    html,
    text: await render(message.react, { plainText: true }),
    tags: [{ name: "type", value: message.tag }],
  });
  if (error) {
    console.error(`[email:${message.tag}] failed`, error.message);
    return { ok: false, mode: "send" };
  }
  return { ok: true, id: data?.id, mode: "send" };
}

/** Local development: keep rendered emails in .outbox/ so they can be opened in a browser. */
async function writeOutbox(message: EmailMessage, html: string) {
  if (process.env.NODE_ENV === "production" && process.env.VERCEL) return;
  try {
    const dir = path.join(process.cwd(), ".outbox");
    await mkdir(dir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    await writeFile(path.join(dir, `${stamp}-${message.tag}.html`), html, "utf8");
  } catch {
    // The outbox is a convenience only.
  }
}
