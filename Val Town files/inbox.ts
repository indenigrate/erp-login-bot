// Email val: receives forwarded emails, extracts a 6-digit OTP, stores it.
// Anything that isn't an OTP (e.g. Google's forwarding confirmation link) is
// forwarded to your real inbox so you can act on it.
// Learn more: https://docs.val.town/vals/email/
import { email } from "https://esm.town/v/std/email";
import { extractOtp, saveOtp } from "./db.ts";

interface Email {
  from: string;
  to: string[];
  subject?: string;
  text?: string;
  html?: string;
  attachments: File[];
  headers: Record<string, string>;
}

/** Strip HTML tags to plain text as a fallback when no text body is present. */
function htmlToText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ");
}

export default async function (e: Email) {
  const body = e.text?.trim() || (e.html ? htmlToText(e.html) : "");

  // --- THE NEW GUARD CLAUSE ---
  // Gmail's verification email contains a confirmation code. We must intercept
  // it before the regex extracts it, and forward it straight to your real inbox.
  const isVerification = e.from.includes("forwarding-noreply@google.com") ||
    e.subject?.includes("Forwarding Confirmation");

  if (isVerification) {
    console.log(
      "Intercepted Gmail Forwarding Confirmation. Forwarding to owner.",
    );
    await email({
      subject: `[ACTION REQUIRED] Fwd: ${
        e.subject ?? "Gmail Forwarding Confirmation"
      }`,
      text:
        `Click the confirmation link below to activate your Gmail forwarding rule:\n\n${body}`,
      html: e.html,
    });
    return;
  }
  // ----------------------------

  const haystack = `${e.subject ?? ""}\n${body}`;
  const code = extractOtp(haystack);

  if (!code) {
    // Not an OTP — forward the whole message to your real inbox.
    console.log(
      `No OTP in email from ${e.from} ("${
        e.subject ?? ""
      }") — forwarding to owner`,
    );
    await email({
      subject: `[OTP relay] Fwd: ${e.subject ?? "(no subject)"}`,
      text: `Forwarded from: ${e.from}\n\n${body}`,
      html: e.html,
    });
    return;
  }

  await saveOtp(code, e.from, e.subject ?? null);
  console.log(`Stored OTP ${code} from ${e.from} ("${e.subject ?? ""}")`);
}