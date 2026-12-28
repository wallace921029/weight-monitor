import assert from "node:assert/strict";
import { test } from "node:test";
import {
  Client,
  StreamableHTTPClientTransport,
} from "@modelcontextprotocol/client";
import { buildApp } from "../src/app.ts";
import { ageOn } from "../src/auth.ts";
import { daysBefore, today } from "../src/dates.ts";
import { openDatabase } from "../src/db.ts";
import { energyOf } from "../src/energy.ts";

async function setup() {
  const store = openDatabase(":memory:");
  const app = buildApp(store);
  const origin = await app.listen({ host: "127.0.0.1", port: 0 });
  const url = new URL("/api/mcp", origin);

  async function member(name: string, inviteCode?: string) {
    const registered = await app.inject({
      method: "POST",
      url: "/api/auth/register",
      payload: {
        email: `${name}@example.com`,
        password: "password123",
        inviteCode,
      },
    });
    const cookies = Object.fromEntries(
      registered.cookies.map(({ name, value }) => [name, value]),
    );
    const call = (
      method: "GET" | "POST" | "PUT" | "DELETE",
      url: string,
      payload?: object,
    ) => app.inject({ method, url, payload, cookies });
    await call("PUT", "/api/account", {
      nickname: name,
      gender: "female",
      birthday: "1996-05-01",
    });
    return call;
  }

  return { app, url, member, store };
}

type Mode = "legacy" | "auto";

async function connect(
  url: URL,
  token: string,
  mode: Mode,
  headers: Record<string, string> = {},
) {
  const client = new Client(
    { name: "test", version: "1.0.0" },
    { versionNegotiation: { mode } },
  );
  await client.connect(
    new StreamableHTTPClientTransport(url, {
      requestInit: {
        headers: { authorization: `Bearer ${token}`, ...headers },
      },
    }),
  );
  const tool = async (name: string, args: Record<string, unknown> = {}) => {
    const response = await client.callTool({ name, arguments: args });
    const [content] = response.content as { text: string }[];
    return { isError: response.isError === true, text: content.text };
  };
  const data = async (name: string, args?: Record<string, unknown>) =>
    JSON.parse((await tool(name, args)).text);
  return { client, tool, data };
}

// Clients of the 2025 and the 2026-07-28 protocol revisions both work
for (const mode of ["legacy", "auto"] as const) {
  test(`an agent manages weights and reads the plaza (${mode})`, async () => {
    const { app, url, member, store } = await setup();
    const ann = await member("ann");
    const { token } = (await ann("POST", "/api/mcp-token")).json();
    const { client, tool, data } = await connect(url, token, mode);
    const now = today();

    assert.deepEqual(
      (await client.listTools()).tools.map((item) => item.name),
      ["get_weights", "save_weight", "get_plaza"],
    );

    await ann("PUT", "/api/profile", { height: 170 });
    store.save(1, "2020-01-01", 61.24);
    assert.deepEqual(await data("save_weight", { weight: 60.004 }), {
      date: now,
      weight: 60,
    });
    for (const date of [daysBefore(now, -1), daysBefore(now, 3)]) {
      const refused = await tool("save_weight", { weight: 60, date });
      assert.equal(refused.isError, true, date);
    }
    assert.deepEqual(await data("get_weights"), {
      today: now,
      height: 170,
      latest: { date: now, weight: 60, bmi: 20.8 },
      activity: null,
      // 10 × 60 + 6.25 × 170 − 5 × age − 161, rounded to tens
      bmr: energyOf(60, 170, ageOn("1996-05-01"), "female", null).bmr,
      dailyEnergy: null,
      intake: null,
      records: [{ date: now, weight: 60 }],
    });
    assert.equal((await data("get_weights", { days: 36500 })).records.length, 2);

    const [me] = await data("get_plaza");
    assert.equal(me.nickname, "ann");
    assert.equal(me.isMe, true);
    assert.equal(me.totalChange, -1.24);

    // Agents have no way to delete records
    assert.equal(
      await tool("delete_weight", { date: now }).then(
        (response) => response.isError,
        () => true,
      ),
      true,
    );
    assert.equal((await data("get_weights", { days: 36500 })).records.length, 2);
    for (const args of [{ weight: 5 }, { weight: 60, date: "2026-02-30" }]) {
      assert.equal((await tool("save_weight", args)).isError, true);
    }

    await client.close();
    await app.close();
  });
}

for (const mode of ["legacy", "auto"] as const) {
  test(`tools and refusals follow Accept-Language (${mode})`, async () => {
    const { app, url, member } = await setup();
    const ann = await member("ann");
    const { token } = (await ann("POST", "/api/mcp-token")).json();

    for (const [language, description, refusal] of [
      ["en-US,en", /^Record my weight/, /last 3 days/],
      ["zh-CN", /^记录我的体重/, /最近 3 天/],
    ] as const) {
      const { client, tool } = await connect(url, token, mode, {
        "accept-language": language,
      });
      const { tools } = await client.listTools();
      assert.match(tools[1].description!, description);
      const refused = await tool("save_weight", {
        weight: 60,
        date: "2020-01-01",
      });
      assert.match(refused.text, refusal);
      await client.close();
    }
    await app.close();
  });
}

test("get_weights estimates the energy use of adults", async () => {
  const { app, url, member } = await setup();
  const ann = await member("ann");
  const { token } = (await ann("POST", "/api/mcp-token")).json();
  await ann("PUT", "/api/account", {
    nickname: "ann",
    gender: "female",
    birthday: daysBefore(today(), 30 * 365 + 100),
  });
  await ann("PUT", "/api/profile", { height: 163 });
  await ann("PUT", `/api/weights/${today()}`, { weight: 57 });
  const { client, data } = await connect(url, token, "auto");

  // 10 × 57 + 6.25 × 163 − 5 × 30 − 161 = 1277.75
  let result = await data("get_weights");
  assert.equal(result.bmr, 1280);
  assert.equal(result.dailyEnergy, null);

  await ann("PUT", "/api/profile", { activity: "moderate" });
  result = await data("get_weights");
  assert.equal(result.dailyEnergy, 1980);
  // BMI 21.5 is about the middle of the healthy range
  assert.deepEqual(result.intake, {
    plan: "keep",
    min: 1880,
    max: 2080,
    weeklyLoss: null,
  });

  await ann("PUT", "/api/account", {
    nickname: "ann",
    gender: "female",
    birthday: daysBefore(today(), 10 * 365),
  });
  result = await data("get_weights");
  assert.equal(result.bmr, null);
  assert.equal(result.dailyEnergy, null);
  assert.equal(result.intake, null);

  await client.close();
  await app.close();
});

test("a token only reaches its owner's data and can be revoked", async () => {
  const { app, url, member, store } = await setup();
  const ann = await member("ann");
  const { inviteCode } = (await ann("GET", "/api/admin/settings")).json();
  const bea = await member("bea", inviteCode);
  store.save(1, "2020-01-01", 70);
  const status = async (authorization?: string) => {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
        ...(authorization && { authorization }),
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    });
    await response.arrayBuffer();
    return response.status;
  };

  assert.deepEqual((await bea("GET", "/api/mcp-token")).json(), {
    enabled: false,
  });
  const first = (await bea("POST", "/api/mcp-token")).json().token;
  const { client, data } = await connect(url, first, "auto");
  assert.deepEqual((await data("get_weights", { days: 36500 })).records, []);
  await client.close();

  const second = (await bea("POST", "/api/mcp-token")).json().token;
  assert.equal(await status(), 401);
  assert.equal(await status("Bearer wrong"), 401);
  assert.equal(await status(`Bearer ${first}`), 401);
  assert.equal(await status(`Bearer ${second}`), 200);
  await bea("DELETE", "/api/mcp-token");
  assert.equal(await status(`Bearer ${second}`), 401);

  // The token opens nothing but the MCP endpoint
  const rest = await app.inject({
    url: "/api/weights",
    headers: { authorization: `Bearer ${second}` },
  });
  assert.equal(rest.statusCode, 401);
  await app.close();
});
