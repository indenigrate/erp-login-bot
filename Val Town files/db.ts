// Shared SQLite schema + helpers for the OTP relay.
import { sqlite } from "https://esm.town/v/std/sqlite/main.ts";

export const TTL_MS = 5 * 60 * 1000; // codes expire after 5 minutes

export interface OtpRecord {
  code: string;
  sender: string | null;
  subject: string | null;
  created_at: number;
}

export async function initDb() {
  await sqlite.execute(`CREATE TABLE IF NOT EXISTS otp_codes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL,
    sender TEXT,
    subject TEXT,
    created_at INTEGER NOT NULL
  )`);
}

/** Delete any codes older than the TTL. Keeps the table small and enforces expiry. */
export async function purgeExpired() {
  await sqlite.execute({
    sql: "DELETE FROM otp_codes WHERE created_at < ?",
    args: [Date.now() - TTL_MS],
  });
}

/** Extract the first plausible 6-digit OTP from a block of text. */
export function extractOtp(text: string): string | null {
  if (!text) return null;
  // Match a standalone run of exactly 6 digits (not embedded in a longer number).
  // Allows an optional separator in the middle (e.g. "123 456" or "123-456").
  const match = text.match(/(?<!\d)(\d{3})[\s-]?(\d{3})(?!\d)/);
  if (match) return match[1] + match[2];
  return null;
}

/** Store a freshly received OTP. */
export async function saveOtp(
  code: string,
  sender: string | null,
  subject: string | null,
) {
  await initDb();
  await purgeExpired();
  await sqlite.execute({
    sql: "INSERT INTO otp_codes (code, sender, subject, created_at) VALUES (?, ?, ?, ?)",
    args: [code, sender, subject, Date.now()],
  });
}

/** Return the most recent non-expired OTP, or null if none. */
export async function getLatestOtp(): Promise<
  (OtpRecord & { age_ms: number; expires_in_ms: number }) | null
> {
  await initDb();
  await purgeExpired();
  const cutoff = Date.now() - TTL_MS;
  const result = await sqlite.execute({
    sql:
      "SELECT code, sender, subject, created_at FROM otp_codes WHERE created_at >= ? ORDER BY created_at DESC LIMIT 1",
    args: [cutoff],
  });
  if (result.rows.length === 0) return null;
  const row = result.rows[0] as unknown as OtpRecord;
  const age = Date.now() - row.created_at;
  return { ...row, age_ms: age, expires_in_ms: TTL_MS - age };
}
