// Email verification (Brevo) + TOTP 2FA helpers.
// Secrets (BREVO_API_KEY, TOTP_ENCRYPTION_KEY) come only from Render env vars, never Git.
import QRCode from "qrcode";

const enc = new TextEncoder();
export const toHex = (buf: ArrayBuffer | Uint8Array) =>
  [...new Uint8Array(buf as any)].map((b) => b.toString(16).padStart(2, "0")).join("");
export const fromHex = (hex: string) =>
  new Uint8Array((hex.match(/.{2}/g) || []).map((h) => parseInt(h, 16)));

/* ---------- Brevo email ---------- */
export function brevoConfig(): { apiKey: string; senderEmail: string } | null {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  const senderEmail = process.env.BREVO_SENDER_EMAIL?.trim();
  return apiKey && senderEmail ? { apiKey, senderEmail } : null;
}
export function newEmailCode(): string {
  // Rejection sampling so every 6-digit code (000000-999999) is equally likely.
  for (;;) {
    const n = crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
    if (n < 4294000000) return String(n % 1000000).padStart(6, "0");
  }
}
export async function sendVerificationEmail(toEmail: string, code: string): Promise<void> {
  const cfg = brevoConfig();
  if (!cfg) throw new Error("Email verification is not set up yet on the server.");
  let res: Response;
  try {
    res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": cfg.apiKey, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        sender: { name: "BTech Hons RVU", email: cfg.senderEmail },
        to: [{ email: toEmail }],
        subject: "Your BTech Hons RVU email verification code",
        textContent:
          `Hello,\n\nYour BTech Hons RVU verification code is: ${code}\n\n` +
          "Type this code on the website to verify your email. " +
          "The code works for 10 minutes and only one time.\n\n" +
          "If you did not create this account, ignore this email.\n\n— BTech Hons RVU",
        htmlContent:
          `<p>Hello,</p><p>Your BTech Hons RVU verification code is:</p>` +
          `<p style="font-size:32px;font-weight:bold;letter-spacing:6px">${code}</p>` +
          `<p>Type this code on the website to verify your email. ` +
          `The code works for 10 minutes and only one time.</p>` +
          `<p>If you did not create this account, ignore this email.</p><p>— BTech Hons RVU</p>`,
      }),
    });
  } catch {
    throw new Error("We could not send the email right now. Try Resend in a few minutes.");
  }
  if (!res.ok) {
    console.error("Brevo verification send failed with status", res.status);
    throw new Error("We could not send the email right now. Try Resend in a few minutes.");
  }
}

/* ---------- TOTP (RFC 6238, SHA-1, 30s, 6 digits) ---------- */
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function base32Encode(bytes: Uint8Array): string {
  let bits = 0, value = 0, out = "";
  for (const b of bytes) {
    value = (value << 8) | b; bits += 8;
    while (bits >= 5) { out += B32[(value >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}
export function base32Decode(text: string): Uint8Array {
  const clean = text.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0, value = 0; const out: number[] = [];
  for (const ch of clean) {
    value = (value << 5) | B32.indexOf(ch); bits += 5;
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  return new Uint8Array(out);
}
export function newTotpSecret(): string {
  return base32Encode(crypto.getRandomValues(new Uint8Array(20)));
}
export async function totpCode(secretBase32: string, atMs = Date.now()): Promise<string> {
  const counter = Math.floor(atMs / 30000);
  const msg = new Uint8Array(8);
  let c = counter;
  for (let i = 7; i >= 0; i--) { msg[i] = c & 255; c = Math.floor(c / 256); }
  const key = await crypto.subtle.importKey(
    "raw", base32Decode(secretBase32) as BufferSource, { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, msg as BufferSource));
  const offset = sig[sig.length - 1] & 15;
  const binary = ((sig[offset] & 127) << 24) | (sig[offset + 1] << 16) | (sig[offset + 2] << 8) | sig[offset + 3];
  return String(binary % 1000000).padStart(6, "0");
}
export async function verifyTotp(secretBase32: string, code: string, atMs = Date.now()): Promise<boolean> {
  const clean = String(code || "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(clean)) return false;
  for (const drift of [-30000, 0, 30000]) {
    if ((await totpCode(secretBase32, atMs + drift)) === clean) return true;
  }
  return false;
}
export function totpOtpauthUrl(email: string, secretBase32: string): string {
  const label = encodeURIComponent(`BTech Hons RVU:${email}`);
  return `otpauth://totp/${label}?secret=${secretBase32}&issuer=${encodeURIComponent("BTech Hons RVU")}&algorithm=SHA1&digits=6&period=30`;
}
export async function totpQrSvg(otpauthUrl: string): Promise<string> {
  // Generated on our own server: the secret never goes to a third-party QR service.
  return QRCode.toString(otpauthUrl, { type: "svg", margin: 1, width: 220 });
}

/* ---------- Encrypt TOTP secret at rest (AES-GCM) ---------- */
// Key material: TOTP_ENCRYPTION_KEY if set in Render, else DATABASE_URL
// (already a server-only secret). Set TOTP_ENCRYPTION_KEY before first use
// if you want it separate; changing it later invalidates stored 2FA secrets.
async function encryptionKey(): Promise<CryptoKey> {
  const material =
    process.env.TOTP_ENCRYPTION_KEY?.trim() ||
    process.env.DATABASE_URL?.trim() ||
    "btech-dev-only-key-change-in-production";
  const digest = await crypto.subtle.digest("SHA-256", enc.encode("btech-totp:" + material));
  return crypto.subtle.importKey("raw", digest, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}
export async function encryptSecret(plain: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv as BufferSource }, await encryptionKey(), enc.encode(plain));
  return `v1:${toHex(iv)}:${toHex(cipher)}`;
}
export async function decryptSecret(stored: string | null): Promise<string | null> {
  if (!stored) return null;
  const parts = stored.split(":");
  if (parts.length !== 3 || parts[0] !== "v1") return null;
  try {
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: fromHex(parts[1]) as BufferSource },
      await encryptionKey(), fromHex(parts[2]) as BufferSource);
    return new TextDecoder().decode(plain);
  } catch { return null; }
}
