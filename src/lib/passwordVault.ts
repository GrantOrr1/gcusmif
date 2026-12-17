import crypto from "node:crypto";

// Lets Portfolio Managers view passwords they set on /manage-team. Each password is
// kept twice: a bcrypt hash (used to sign in) and an AES-256-GCM ciphertext (used
// only for viewing). The key comes from PASSWORD_VIEW_KEY, outside the database,
// so the database alone isn't enough to read passwords.
//
// Generate a key with:
//   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
// Losing or changing the key makes already-stored passwords unviewable (sign-in is unaffected).

function key(): Buffer | null {
  const raw = process.env.PASSWORD_VIEW_KEY;
  if (!raw) return null;
  const buf = Buffer.from(raw, "base64");
  return buf.length === 32 ? buf : null;
}

export function viewingEnabled(): boolean {
  return key() !== null;
}

/** "v1:<iv>:<tag>:<ciphertext>", all base64; null when no key is configured. */
export function encryptPassword(plain: string): string | null {
  const k = key();
  if (!k) return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", k, iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64"), cipher.getAuthTag().toString("base64"), data.toString("base64")].join(":");
}

/** The password, or null if there's no key or it was stored under a different key. */
export function decryptPassword(stored: string): string | null {
  const k = key();
  const [version, iv, tag, data] = stored.split(":");
  if (!k || version !== "v1" || !iv || !tag || !data) return null;
  try {
    const decipher = crypto.createDecipheriv("aes-256-gcm", k, Buffer.from(iv, "base64"));
    decipher.setAuthTag(Buffer.from(tag, "base64"));
    return Buffer.concat([decipher.update(Buffer.from(data, "base64")), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}
