/**
 * Helper to encrypt the OTP using AES-GCM and a shared secret.
 */
export async function encryptOtp(text: string, token: string): Promise<{ encryptedHex: string, ivHex: string }> {
  // 1. Hash the token to create a robust 256-bit key
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  const key = await crypto.subtle.importKey("raw", hash, "AES-GCM", false, ["encrypt"]);

  // 2. Generate a random IV
  const iv = crypto.getRandomValues(new Uint8Array(12));

  // 3. Encrypt the text
  const encryptedBuf = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(text));

  // 4. Convert buffers to hex strings for safe storage in SQLite
  const toHex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');

  return {
    encryptedHex: toHex(encryptedBuf),
    ivHex: toHex(iv.buffer)
  };
}
