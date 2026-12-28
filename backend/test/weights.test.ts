import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { buildApp } from "../src/app.ts";
import { ageOn } from "../src/auth.ts";
import { daysBefore, today } from "../src/dates.ts";
import { openDatabase } from "../src/db.ts";

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

const yearsAgo = (years: number) =>
  `${new Date().getFullYear() - years}-01-01`;

const ago = (days: number) => daysBefore(today(), days);

function setup(path = ":memory:", authRateLimit = 100) {
  const store = openDatabase(path);
  const app = buildApp(store, { authRateLimit });

  function client() {
    let cookies: Record<string, string> = {};
    const call = async (method: Method, url: string, payload?: object) => {
      const response = await app.inject({ method, url, payload, cookies });
      for (const { name, value } of response.cookies) {
        cookies = value ? { [name]: value } : {};
      }
      return response;
    };
    const register = (name: string, inviteCode?: string) =>
      call("POST", "/api/auth/register", {
        email: `${name}@example.com`,
        password: "password123",
        inviteCode,
      });
    const complete = (nickname: string, extra: object = {}) =>
      call("PUT", "/api/account", {
        nickname,
        gender: "male",
        birthday: yearsAgo(30),
        ...extra,
      });
    const save = (date: string, weight: unknown) =>
      call("PUT", `/api/weights/${date}`, { weight });
    const list = async () => (await call("GET", "/api/weights")).json();
    return { call, register, complete, save, list };
  }

  async function team() {
    const admin = client();
    await admin.register("admin");
    await admin.complete("admin");
    const { inviteCode } = (
      await admin.call("GET", "/api/admin/settings")
    ).json();
    const member = client();
    await member.register("ming", inviteCode);
    await member.complete("小明");
    return { admin, member, inviteCode };
  }

  return { app, client, team, store };
}

test("data endpoints require a session", async () => {
  const { app, client } = setup();
  const guest = client();

  for (const url of [
    "/api/weights",
    "/api/profile",
    "/api/plaza?today=2026-12-28",
    "/api/admin/settings",
    "/api/auth/me",
  ]) {
    assert.equal((await guest.call("GET", url)).statusCode, 401, url);
  }
  await app.close();
});

test("the first account is admin and later ones need the invite code", async () => {
  const { app, client } = setup();
  const config = async () =>
    (await client().call("GET", "/api/auth/config")).json();

  assert.deepEqual(await config(), {
    needsSetup: true,
    registrationOpen: true,
    inviteRequired: false,
  });
  const admin = client();
  const created = await admin.register("admin");
  assert.equal(created.statusCode, 201);
  assert.deepEqual(created.json(), {
    email: "admin@example.com",
    isAdmin: true,
    nickname: null,
    gender: null,
    birthday: null,
    age: null,
  });
  assert.equal((await config()).inviteRequired, true);

  const { inviteCode } = (
    await admin.call("GET", "/api/admin/settings")
  ).json();
  assert.match(inviteCode, /^[2-9A-Z]{8}$/);

  assert.equal((await client().register("bob")).statusCode, 403);
  assert.equal((await client().register("bob", "WRONG")).statusCode, 403);
  const bob = client();
  const joined = await bob.register("bob", ` ${inviteCode.toLowerCase()} `);
  assert.equal(joined.json().isAdmin, false);
  assert.equal((await client().register("carol", inviteCode)).statusCode, 201);
  assert.equal((await client().register("BOB", inviteCode)).statusCode, 409);
  assert.equal((await bob.call("GET", "/api/admin/settings")).statusCode, 403);
  await app.close();
});

test("admin can rotate or drop the invite code and close registration", async () => {
  const { app, client, team } = setup();
  const { admin, member, inviteCode } = await team();
  const patch = (body: object) =>
    admin.call("PATCH", "/api/admin/settings", body);

  const rotated = (
    await admin.call("POST", "/api/admin/invite-code")
  ).json().inviteCode;
  assert.notEqual(rotated, inviteCode);
  assert.equal((await client().register("old", inviteCode)).statusCode, 403);
  assert.equal((await client().register("new", rotated)).statusCode, 201);

  await patch({ inviteRequired: false });
  assert.equal((await client().register("open")).statusCode, 201);

  await patch({ registrationOpen: false });
  assert.equal((await client().register("late", rotated)).statusCode, 403);

  const forbidden = await member.call("PATCH", "/api/admin/settings", {
    registrationOpen: true,
  });
  assert.equal(forbidden.statusCode, 403);
  await app.close();
});

test("login and logout", async () => {
  const { app, client, team } = setup();
  await team();
  const user = client();
  const login = (password: string) =>
    user.call("POST", "/api/auth/login", {
      email: "MING@example.com",
      password,
    });

  assert.equal((await login("wrong-password")).statusCode, 401);
  const response = await login("password123");
  assert.equal(response.statusCode, 200);
  assert.match(String(response.headers["set-cookie"]), /HttpOnly/);
  assert.equal((await user.call("GET", "/api/auth/me")).statusCode, 200);

  const [{ value }] = response.cookies;
  assert.equal(
    (await user.call("POST", "/api/auth/logout")).statusCode,
    204,
  );
  const replay = await app.inject({
    method: "GET",
    url: "/api/auth/me",
    cookies: { session: value },
  });
  assert.equal(replay.statusCode, 401);
  await app.close();
});

test("repeated login attempts are rate limited", async () => {
  const { app, client } = setup(":memory:", 3);
  const statuses = [];
  for (let i = 0; i < 4; i++) {
    const response = await client().call("POST", "/api/auth/login", {
      email: "nobody@example.com",
      password: "password123",
    });
    statuses.push(response.statusCode);
  }
  assert.deepEqual(statuses, [401, 401, 401, 429]);
  await app.close();
});

test("weak credentials are rejected", async () => {
  const { app, client } = setup();
  for (const [email, password] of [
    ["not-an-email", "password123"],
    ["a b@example.com", "password123"],
    ["valid@example.com", "short"],
  ]) {
    const response = await client().call("POST", "/api/auth/register", {
      email,
      password,
    });
    assert.equal(response.statusCode, 400, `${email} ${password}`);
  }
  await app.close();
});

test("weights and height are isolated per user", async () => {
  const { app, team } = setup();
  const { admin, member } = await team();

  await admin.save(ago(0), 70.5);
  await admin.save(ago(1), 71);
  const response = await admin.save(ago(0), 70.256);
  await member.save(ago(0), 55);
  await admin.call("PUT", "/api/profile", { height: 172.46 });

  assert.deepEqual(response.json(), { date: ago(0), weight: 70.26 });
  assert.deepEqual(await admin.list(), [
    { date: ago(1), weight: 71 },
    { date: ago(0), weight: 70.26 },
  ]);
  assert.deepEqual(await member.list(), [{ date: ago(0), weight: 55 }]);
  assert.deepEqual((await member.call("GET", "/api/profile")).json(), {
    height: null,
    activity: null,
  });

  const remove = () => member.call("DELETE", `/api/weights/${ago(1)}`);
  assert.equal((await remove()).statusCode, 404);
  assert.equal((await admin.list()).length, 2);
  await app.close();
});

test("invalid input is rejected", async () => {
  const { app, team } = setup();
  const { admin } = await team();

  for (const [date, weight] of [
    ["2026-02-30", 70],
    ["yesterday", 70],
    [ago(0), 5],
    [ago(0), 900],
    [ago(0), "abc"],
    [ago(0), null],
  ] as const) {
    const response = await admin.save(date, weight);
    assert.equal(response.statusCode, 400, `${date} ${weight}`);
  }
  for (const height of [1.72, 300, "abc", null]) {
    const response = await admin.call("PUT", "/api/profile", { height });
    assert.equal(response.statusCode, 400, `${height}`);
  }

  assert.deepEqual(await admin.list(), []);
  await app.close();
});

test("only the last three days can be saved or deleted", async () => {
  const { app, team, store } = setup();
  const { admin } = await team();

  for (const days of [0, 1, 2]) {
    assert.equal((await admin.save(ago(days), 70)).statusCode, 200, ago(days));
  }
  // Records that have aged out of the window, the first user being the admin
  store.save(1, ago(3), 80);

  for (const date of [ago(-1), ago(3), ago(30)]) {
    assert.equal((await admin.save(date, 60)).statusCode, 403, date);
    const removed = await admin.call("DELETE", `/api/weights/${date}`);
    assert.equal(removed.statusCode, 403, date);
  }
  assert.equal((await admin.list()).length, 4);
  assert.deepEqual((await admin.list())[0], { date: ago(3), weight: 80 });

  const removed = await admin.call("DELETE", `/api/weights/${ago(2)}`);
  assert.equal(removed.statusCode, 204);
  await app.close();
});

test("error messages follow Accept-Language", async () => {
  const { app } = setup();
  const answer = async (language?: string) =>
    (
      await app.inject({
        url: "/api/weights",
        headers: language ? { "accept-language": language } : {},
      })
    ).json().message;

  assert.equal(await answer("en-GB,en;q=0.9"), "Please sign in");
  assert.equal(await answer("fr"), "Please sign in");
  assert.equal(await answer("zh-CN,zh;q=0.9"), "请先登录");
  assert.equal(await answer("*"), "请先登录");
  assert.equal(await answer(), "请先登录");
  await app.close();
});

test("height and activity level are saved independently", async () => {
  const { app, team } = setup();
  const { admin } = await team();
  const save = (body: object) => admin.call("PUT", "/api/profile", body);

  await save({ height: 170 });
  assert.deepEqual((await save({ activity: "light" })).json(), {
    height: 170,
    activity: "light",
  });
  assert.deepEqual((await save({ height: 171 })).json(), {
    height: 171,
    activity: "light",
  });
  for (const body of [{}, { activity: "extreme" }]) {
    assert.equal((await save(body)).statusCode, 400, JSON.stringify(body));
  }
  await app.close();
});

test("the plaza summarises every user without exposing history", async () => {
  const { app, team, store } = setup();
  const { admin, member } = await team();
  store.save(1, "2026-11-01", 80);
  store.save(1, "2026-11-27", 78);
  store.save(1, "2026-12-28", 76);
  await admin.call("PUT", "/api/profile", { height: 170 });

  const response = await member.call("GET", "/api/plaza?today=2026-12-28");

  assert.deepEqual(response.json(), [
    {
      nickname: "admin",
      isMe: false,
      date: "2026-12-28",
      weight: 76,
      bmi: 26.3,
      monthChange: -2,
      totalChange: -4,
      totalPercent: -5,
    },
    {
      nickname: "小明",
      isMe: true,
      date: null,
      weight: null,
      bmi: null,
      monthChange: null,
      totalChange: null,
      totalPercent: null,
    },
  ]);
  await app.close();
});

test("single-user data moves to the first account", async () => {
  const directory = mkdtempSync(join(tmpdir(), "weight-"));
  const path = join(directory, "weight.db");
  const legacy = new DatabaseSync(path);
  legacy.exec(`
    CREATE TABLE weights (date TEXT PRIMARY KEY, weight REAL NOT NULL) STRICT;
    CREATE TABLE profile (id INTEGER PRIMARY KEY, height REAL NOT NULL) STRICT;
    INSERT INTO weights VALUES ('2026-12-01', 71), ('2026-12-02', 70);
    INSERT INTO profile VALUES (1, 172);
  `);
  legacy.close();

  // Data must survive a restart that happens before anyone registers
  openDatabase(path).close();
  const { app, team } = setup(path);
  const { admin, member } = await team();

  assert.deepEqual(await admin.list(), [
    { date: "2026-12-01", weight: 71 },
    { date: "2026-12-02", weight: 70 },
  ]);
  assert.deepEqual((await admin.call("GET", "/api/profile")).json(), {
    height: 172,
    activity: null,
  });
  assert.deepEqual(await member.list(), []);
  await app.close();
  rmSync(directory, { recursive: true });
});

test("a profile must be completed before using the app", async () => {
  const { app, client, team } = setup();
  const { admin, inviteCode } = await team();
  const user = client();
  await user.register("new", inviteCode);

  for (const url of [
    "/api/weights",
    "/api/profile",
    "/api/plaza?today=2026-12-28",
  ]) {
    assert.equal((await user.call("GET", url)).statusCode, 403, url);
  }
  const plaza = await admin.call("GET", "/api/plaza?today=2026-12-28");
  assert.equal(plaza.json().length, 2);

  for (const extra of [
    { nickname: "" },
    { nickname: "  " },
    { nickname: "x".repeat(21) },
    { gender: "other" },
    { birthday: yearsAgo(3) },
    { birthday: yearsAgo(130) },
    { birthday: "1998-02-30" },
    { birthday: "" },
  ]) {
    const response = await user.complete("阿花", extra);
    assert.equal(response.statusCode, 400, JSON.stringify(extra));
  }
  assert.equal((await user.complete("ADMIN")).statusCode, 409);

  const saved = await user.complete("阿花", {
    gender: "female",
    birthday: yearsAgo(28),
  });
  assert.deepEqual(saved.json(), {
    email: "new@example.com",
    isAdmin: false,
    nickname: "阿花",
    gender: "female",
    birthday: yearsAgo(28),
    age: 28,
  });
  assert.deepEqual((await user.call("GET", "/api/auth/me")).json(), saved.json());
  assert.equal((await user.call("GET", "/api/weights")).statusCode, 200);
  await app.close();
});

test("accounts that stored an age are asked for a birthday", async () => {
  const directory = mkdtempSync(join(tmpdir(), "weight-"));
  const path = join(directory, "weight.db");
  const old = new DatabaseSync(path);
  old.exec(`
    CREATE TABLE users (
      id INTEGER PRIMARY KEY,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      is_admin INTEGER NOT NULL DEFAULT 0,
      height REAL,
      nickname TEXT,
      gender TEXT,
      birth_year INTEGER
    ) STRICT;
    INSERT INTO users
      VALUES (1, 'a@example.com', 'aa:bb', 1, 170, 'a', 'male', 1996);
  `);
  old.close();

  openDatabase(path).close();
  const store = openDatabase(path);
  const user = store.findUser("a@example.com");
  assert.equal(user?.nickname, "a");
  assert.equal(user?.birthday, null);
  assert.equal(store.getHeight(1), 170);
  store.close();
  rmSync(directory, { recursive: true });
});

test("age follows the birthday", () => {
  const today = new Date(2026, 11, 28);
  assert.equal(ageOn("1998-12-28", today), 28);
  assert.equal(ageOn("1998-12-29", today), 27);
  assert.equal(ageOn("1998-01-01", today), 28);
});
