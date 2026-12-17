import bcrypt from "bcryptjs";
import db from "./db";
import { decryptPassword, encryptPassword } from "./passwordVault";

// Analyst logins live in the `accounts` table and are managed by the Portfolio
// Managers on /manage-team. Sign-in checks a bcrypt hash. Passwords set on the site
// are also kept encrypted (see passwordVault.ts) so the PMs can view them; passwords
// imported from ANALYSTS_JSON were only ever hashes and can't be viewed.
//
// The first time the site starts against an empty table, it imports the logins
// from the ANALYSTS_JSON environment variable (the old way of storing them).
// After that, ANALYSTS_JSON is ignored.

export type Analyst = {
  username: string;
  passwordHash: string;
  name: string;
};

type Row = {
  username: string;
  name: string;
  password_hash: string;
  password_cipher: string | null;
  updated_by: string | null;
  updated_at: string;
};

let migrated = false;

/** Accounts tables created before passwords could be viewed get the extra column. */
function ensureColumns() {
  if (migrated) return;
  migrated = true;
  const cols = (db.prepare("PRAGMA table_info(accounts)").all() as { name: string }[]).map((c) => c.name);
  if (!cols.includes("password_cipher")) {
    try {
      db.exec("ALTER TABLE accounts ADD COLUMN password_cipher TEXT");
    } catch (err) {
      if (!(err instanceof Error && err.message.includes("duplicate column name"))) throw err;
    }
  }
}

export const PASSWORD_MIN_LENGTH = 8;
const BCRYPT_ROUNDS = 12;

let seeded = false;

function ensureSeeded() {
  ensureColumns();
  if (seeded) return;
  seeded = true;
  const count = (db.prepare("SELECT COUNT(*) AS c FROM accounts").get() as { c: number }).c;
  if (count > 0 || !process.env.ANALYSTS_JSON) return;

  let parsed: Analyst[] = [];
  try {
    parsed = JSON.parse(process.env.ANALYSTS_JSON) as Analyst[];
  } catch {
    console.error("ANALYSTS_JSON is not valid JSON; no logins were imported");
    return;
  }
  const insert = db.prepare("INSERT OR IGNORE INTO accounts (username, name, password_hash) VALUES (?, ?, ?)");
  for (const a of parsed) {
    if (a?.username && a?.name && a?.passwordHash) insert.run(a.username, a.name, a.passwordHash);
  }
}

export function findAnalystByUsername(username: string): Analyst | undefined {
  ensureSeeded();
  const row = db.prepare("SELECT * FROM accounts WHERE username = ?").get(username.trim()) as Row | undefined;
  return row ? { username: row.username, name: row.name, passwordHash: row.password_hash } : undefined;
}

export async function verifyPassword(plainPassword: string, passwordHash: string): Promise<boolean> {
  return bcrypt.compare(plainPassword, passwordHash);
}

/** Login usernames by team-member name (no password data). */
export function listLogins(): {
  name: string;
  username: string;
  /** Whether a viewable copy of the password exists (only for passwords set on the site). */
  viewable: boolean;
  updatedBy: string | null;
  updatedAt: string;
}[] {
  ensureSeeded();
  const rows = db.prepare("SELECT * FROM accounts ORDER BY name").all() as Row[];
  return rows.map((r) => ({
    name: r.name,
    username: r.username,
    viewable: !!r.password_cipher,
    updatedBy: r.updated_by,
    updatedAt: r.updated_at,
  }));
}

/** The member's password, if it was set on the site and the viewing key is configured. */
export function viewPasswordForName(name: string): string | null {
  ensureSeeded();
  const row = db.prepare("SELECT password_cipher FROM accounts WHERE name = ?").get(name) as
    | { password_cipher: string | null }
    | undefined;
  return row?.password_cipher ? decryptPassword(row.password_cipher) : null;
}

export function getLoginForName(name: string): { username: string } | undefined {
  ensureSeeded();
  const row = db.prepare("SELECT username FROM accounts WHERE name = ?").get(name) as { username: string } | undefined;
  return row ? { username: row.username } : undefined;
}

export function isUsernameTaken(username: string, exceptName?: string): boolean {
  ensureSeeded();
  const row = db.prepare("SELECT name FROM accounts WHERE username = ?").get(username) as { name: string } | undefined;
  return !!row && row.name.toLowerCase() !== (exceptName ?? "").toLowerCase();
}

/**
 * Creates or updates a member's login. Omitting `password` keeps the current one
 * (only allowed when the member already has a login).
 */
export async function upsertLogin(
  name: string,
  data: { username: string; password?: string },
  updatedBy: string
): Promise<void> {
  ensureSeeded();
  const existing = getLoginForName(name);
  if (data.password !== undefined) {
    const hash = await bcrypt.hash(data.password, BCRYPT_ROUNDS);
    const cipher = encryptPassword(data.password);
    if (existing) {
      db.prepare(
        `UPDATE accounts SET username = ?, password_hash = ?, password_cipher = ?, updated_by = ?, updated_at = datetime('now')
          WHERE name = ?`
      ).run(data.username, hash, cipher, updatedBy, name);
    } else {
      db.prepare(
        "INSERT INTO accounts (username, name, password_hash, password_cipher, updated_by) VALUES (?, ?, ?, ?, ?)"
      ).run(data.username, name, hash, cipher, updatedBy);
    }
  } else if (existing) {
    db.prepare("UPDATE accounts SET username = ?, updated_by = ?, updated_at = datetime('now') WHERE name = ?").run(
      data.username,
      updatedBy,
      name
    );
  } else {
    throw new Error("A password is required to create a login.");
  }
}

export function deleteLoginForName(name: string): void {
  ensureSeeded();
  db.prepare("DELETE FROM accounts WHERE name = ?").run(name);
}
