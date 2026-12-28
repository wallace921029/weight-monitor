import { randomInt } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";

export interface WeightRecord {
  date: string;
  weight: number;
}

export type Gender = "male" | "female";
export type Activity = "sedentary" | "light" | "moderate" | "high";

export interface User {
  id: number;
  email: string;
  isAdmin: boolean;
  // Null until the member has completed their profile
  nickname: string | null;
  gender: Gender | null;
  birthday: string | null;
}

interface UserRow {
  id: number;
  email: string;
  password_hash: string;
  is_admin: number;
  nickname: string | null;
  gender: Gender | null;
  birthday: string | null;
}

export interface Settings {
  registrationOpen: boolean;
  inviteRequired: boolean;
  inviteCode: string;
}

// Without look-alike characters such as 0/O and 1/I
const INVITE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

export function createInviteCode() {
  return Array.from(
    { length: 8 },
    () => INVITE_ALPHABET[randomInt(INVITE_ALPHABET.length)],
  ).join("");
}

export function openDatabase(path: string) {
  if (path !== ":memory:") {
    mkdirSync(dirname(path), { recursive: true });
  }

  const db = new DatabaseSync(path);
  db.exec("PRAGMA foreign_keys = ON");

  const transaction = <T>(run: () => T) => {
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = run();
      db.exec("COMMIT");
      return result;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  };
  const tableExists = (name: string) =>
    db
      .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?")
      .get(name) !== undefined;
  const hasColumn = (table: string, column: string) =>
    db
      .prepare("SELECT 1 FROM pragma_table_info(?) WHERE name = ?")
      .get(table, column) !== undefined;

  transaction(() => {
    // Single-user data is set aside until the first account claims it
    if (tableExists("weights") && !hasColumn("weights", "user_id")) {
      db.exec("ALTER TABLE weights RENAME TO legacy_weights");
    }
    if (tableExists("profile")) {
      db.exec("ALTER TABLE profile RENAME TO legacy_profile");
    }

    // An age cannot be turned into a birthday, so members are asked for it again
    if (tableExists("users") && hasColumn("users", "birth_year")) {
      db.exec(`
        ALTER TABLE users DROP COLUMN birth_year;
        ALTER TABLE users ADD COLUMN birthday TEXT;
      `);
    }

    if (tableExists("users") && !hasColumn("users", "activity")) {
      db.exec("ALTER TABLE users ADD COLUMN activity TEXT");
    }

    db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY,
        email TEXT NOT NULL UNIQUE COLLATE NOCASE,
        password_hash TEXT NOT NULL,
        is_admin INTEGER NOT NULL DEFAULT 0,
        height REAL,
        nickname TEXT,
        gender TEXT,
        birthday TEXT,
        activity TEXT
      ) STRICT;
      CREATE UNIQUE INDEX IF NOT EXISTS users_nickname
        ON users (nickname COLLATE NOCASE);
      CREATE TABLE IF NOT EXISTS weights (
        user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
        date TEXT NOT NULL,
        weight REAL NOT NULL,
        PRIMARY KEY (user_id, date)
      ) STRICT;
      CREATE TABLE IF NOT EXISTS sessions (
        token_hash TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
        expires_at INTEGER NOT NULL
      ) STRICT;
      CREATE TABLE IF NOT EXISTS api_tokens (
        user_id INTEGER PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
        token_hash TEXT NOT NULL UNIQUE
      ) STRICT;
      CREATE TABLE IF NOT EXISTS settings (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        registration_open INTEGER NOT NULL DEFAULT 1,
        invite_required INTEGER NOT NULL DEFAULT 1,
        invite_code TEXT NOT NULL
      ) STRICT;
    `);
    db.prepare(
      "INSERT OR IGNORE INTO settings (id, invite_code) VALUES (1, ?)",
    ).run(createInviteCode());
  });

  const all = <T>(sql: string, ...params: SQLInputValue[]) =>
    db.prepare(sql).all(...params) as unknown as T[];
  const get = <T>(sql: string, ...params: SQLInputValue[]) =>
    db.prepare(sql).get(...params) as unknown as T | undefined;
  const run = (sql: string, ...params: SQLInputValue[]) =>
    db.prepare(sql).run(...params);

  const toUser = (row: UserRow): User => ({
    id: row.id,
    email: row.email,
    isAdmin: row.is_admin === 1,
    nickname: row.nickname,
    gender: row.gender,
    birthday: row.birthday,
  });

  const countUsers = () => get<{ n: number }>("SELECT count(*) n FROM users")!.n;

  function claimLegacyData(userId: number) {
    if (tableExists("legacy_weights")) {
      run(
        "INSERT INTO weights SELECT ?, date, weight FROM legacy_weights",
        userId,
      );
      db.exec("DROP TABLE legacy_weights");
    }
    if (tableExists("legacy_profile")) {
      run(
        "UPDATE users SET height = (SELECT height FROM legacy_profile) WHERE id = ?",
        userId,
      );
      db.exec("DROP TABLE legacy_profile");
    }
  }

  return {
    transaction,
    countUsers,

    createUser(email: string, passwordHash: string): User {
      const isAdmin = countUsers() === 0;
      const { lastInsertRowid } = run(
        "INSERT INTO users (email, password_hash, is_admin) VALUES (?, ?, ?)",
        email,
        passwordHash,
        isAdmin ? 1 : 0,
      );
      const id = Number(lastInsertRowid);
      if (isAdmin) claimLegacyData(id);
      return toUser(get<UserRow>("SELECT * FROM users WHERE id = ?", id)!);
    },
    findUser(email: string) {
      const row = get<UserRow>("SELECT * FROM users WHERE email = ?", email);
      return row && { ...toUser(row), passwordHash: row.password_hash };
    },
    isNicknameTaken: (nickname: string, userId: number) =>
      get(
        "SELECT 1 FROM users WHERE nickname = ? COLLATE NOCASE AND id != ?",
        nickname,
        userId,
      ) !== undefined,
    saveAccount(
      userId: number,
      nickname: string,
      gender: Gender,
      birthday: string,
    ) {
      run(
        "UPDATE users SET nickname = ?, gender = ?, birthday = ? WHERE id = ?",
        nickname,
        gender,
        birthday,
        userId,
      );
    },
    listMembers: () =>
      all<{ id: number; nickname: string; height: number | null }>(
        `SELECT id, nickname, height FROM users
         WHERE nickname IS NOT NULL ORDER BY id`,
      ),

    createSession(tokenHash: string, userId: number, expiresAt: number) {
      run("DELETE FROM sessions WHERE expires_at <= ?", Date.now());
      run(
        "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
        tokenHash,
        userId,
        expiresAt,
      );
    },
    findSessionUser(tokenHash: string) {
      const row = get<UserRow>(
        `SELECT users.* FROM sessions
         JOIN users ON users.id = user_id
         WHERE token_hash = ? AND expires_at > ?`,
        tokenHash,
        Date.now(),
      );
      return row && toUser(row);
    },
    deleteSession(tokenHash: string) {
      run("DELETE FROM sessions WHERE token_hash = ?", tokenHash);
    },

    // One access token per member; a new one replaces the old
    saveApiToken(userId: number, tokenHash: string) {
      run(
        `INSERT INTO api_tokens (user_id, token_hash) VALUES (?, ?)
         ON CONFLICT (user_id) DO UPDATE SET token_hash = excluded.token_hash`,
        userId,
        tokenHash,
      );
    },
    deleteApiToken(userId: number) {
      run("DELETE FROM api_tokens WHERE user_id = ?", userId);
    },
    hasApiToken: (userId: number) =>
      get("SELECT 1 FROM api_tokens WHERE user_id = ?", userId) !== undefined,
    findApiTokenUser: (tokenHash: string) =>
      get<{ user_id: number }>(
        "SELECT user_id FROM api_tokens WHERE token_hash = ?",
        tokenHash,
      )?.user_id,

    getSettings(): Settings {
      const row = get<{
        registration_open: number;
        invite_required: number;
        invite_code: string;
      }>("SELECT * FROM settings WHERE id = 1")!;
      return {
        registrationOpen: row.registration_open === 1,
        inviteRequired: row.invite_required === 1,
        inviteCode: row.invite_code,
      };
    },
    saveSettings(settings: Settings) {
      run(
        `UPDATE settings
         SET registration_open = ?, invite_required = ?, invite_code = ?
         WHERE id = 1`,
        settings.registrationOpen ? 1 : 0,
        settings.inviteRequired ? 1 : 0,
        settings.inviteCode,
      );
    },

    list: (userId: number) =>
      all<WeightRecord>(
        "SELECT date, weight FROM weights WHERE user_id = ? ORDER BY date",
        userId,
      ),
    // The plaza compares three records, so the rest of a history stays unread:
    // the first, the latest and the last one up to the cutoff
    comparedRecords(userId: number, cutoff: string) {
      const select = "SELECT date, weight FROM weights WHERE user_id = ?";
      return {
        first: get<WeightRecord>(`${select} ORDER BY date LIMIT 1`, userId),
        latest: get<WeightRecord>(
          `${select} ORDER BY date DESC LIMIT 1`,
          userId,
        ),
        baseline: get<WeightRecord>(
          `${select} AND date <= ? ORDER BY date DESC LIMIT 1`,
          userId,
          cutoff,
        ),
      };
    },
    save: (userId: number, date: string, weight: number) =>
      get<WeightRecord>(
        `INSERT INTO weights (user_id, date, weight) VALUES (?, ?, ?)
         ON CONFLICT (user_id, date) DO UPDATE SET weight = excluded.weight
         RETURNING date, weight`,
        userId,
        date,
        weight,
      )!,
    remove: (userId: number, date: string) =>
      run("DELETE FROM weights WHERE user_id = ? AND date = ?", userId, date)
        .changes > 0,

    getHeight: (userId: number) =>
      get<{ height: number | null }>(
        "SELECT height FROM users WHERE id = ?",
        userId,
      )!.height,
    saveHeight(userId: number, height: number) {
      run("UPDATE users SET height = ? WHERE id = ?", height, userId);
    },
    // What the energy estimate needs besides the weight
    getBody: (userId: number) =>
      get<{
        height: number | null;
        activity: Activity | null;
        gender: Gender;
        birthday: string;
      }>(
        "SELECT height, activity, gender, birthday FROM users WHERE id = ?",
        userId,
      )!,
    saveActivity(userId: number, activity: Activity) {
      run("UPDATE users SET activity = ? WHERE id = ?", activity, userId);
    },

    close: () => db.close(),
  };
}

export type Store = ReturnType<typeof openDatabase>;
