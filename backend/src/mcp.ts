import { randomBytes } from "node:crypto";
import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import type { FastifyInstance } from "fastify";
import * as z from "zod";
import { hashToken } from "./auth.ts";
import { daysBefore, lockedReason, today } from "./dates.ts";
import type { Store } from "./db.ts";
import { bmiOf, plazaEntries } from "./plaza.ts";

const result = (data: object) => ({
  content: [{ type: "text" as const, text: JSON.stringify(data) }],
});

function createServer(store: Store, userId: number) {
  const server = new McpServer({ name: "qingyu", title: "轻屿", version: "1.0.0" });

  server.registerTool(
    "get_weights",
    {
      description:
        "查询我的体重记录（kg）、身高（cm）和当前 BMI。BMI 按中国标准：<18.5 偏瘦，18.5–23.9 正常，24–27.9 超重，≥28 肥胖。",
      inputSchema: z.object({
        days: z
          .int()
          .min(1)
          .max(36500)
          .default(30)
          .describe("返回最近多少天的记录"),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ days }) => {
      const height = store.getHeight(userId);
      const records = store.list(userId);
      const latest = records.at(-1);
      const from = daysBefore(today(), days - 1);

      return result({
        today: today(),
        height,
        latest: latest
          ? { ...latest, bmi: bmiOf(latest.weight, height) }
          : null,
        records: records.filter((record) => record.date >= from),
      });
    },
  );

  server.registerTool(
    "save_weight",
    {
      description:
        "记录我的体重，当天已有记录时覆盖。只能写今天、昨天和前天，更早的记录已锁定，也不能写未来日期。",
      inputSchema: z.object({
        weight: z.number().min(20).max(500).describe("体重，单位 kg"),
        date: z.iso.date().optional().describe("YYYY-MM-DD，省略表示今天"),
      }),
      annotations: { idempotentHint: true },
    },
    async ({ weight, date = today() }) => {
      const message = lockedReason(date);
      if (message) return { ...result({ message }), isError: true };
      return result(store.save(userId, date, Math.round(weight * 100) / 100));
    },
  );

  server.registerTool(
    "get_plaza",
    {
      description:
        "查看广场上所有成员的昵称、当前体重（kg）、BMI、近 30 天变化 monthChange、累计变化 totalChange（kg，负数为减重）和累计比例 totalPercent（%）。isMe 表示我自己。",
      annotations: { readOnlyHint: true },
    },
    async () => result(plazaEntries(store, userId, today())),
  );

  return server;
}

// Stateless Streamable HTTP, authorized by a personal access token only
export function mcpEndpoint(app: FastifyInstance, store: Store) {
  const handler = createMcpHandler(({ authInfo }) =>
    createServer(store, Number(authInfo!.clientId)),
  );
  app.addHook("onClose", () => handler.close());

  app.route({
    method: ["GET", "POST", "DELETE"],
    url: "/api/mcp",
    handler: async (request, reply) => {
      const token = request.headers.authorization?.match(/^Bearer (.+)$/i)?.[1];
      const userId = token && store.findApiTokenUser(hashToken(token));
      if (!userId) {
        return reply
          .code(401)
          .header("www-authenticate", "Bearer")
          .send({ message: "访问令牌无效" });
      }

      // The SDK speaks web standard requests; the body is already parsed
      const webRequest = new Request(`http://localhost${request.url}`, {
        method: request.method,
        headers: request.headers as Record<string, string>,
      });
      return reply.send(
        await handler.fetch(webRequest, {
          parsedBody: request.body,
          authInfo: { token, clientId: String(userId), scopes: [] },
        }),
      );
    },
  });
}

// Managed by the signed-in member in the web app
export function mcpTokenRoutes(app: FastifyInstance, store: Store) {
  app.get("/api/mcp-token", async (request) => ({
    enabled: store.hasApiToken(request.user.id),
  }));

  app.post("/api/mcp-token", async (request, reply) => {
    const token = `wm_${randomBytes(32).toString("base64url")}`;
    store.saveApiToken(request.user.id, hashToken(token));
    return reply.code(201).send({ token });
  });

  app.delete("/api/mcp-token", async (request, reply) => {
    store.deleteApiToken(request.user.id);
    return reply.code(204).send();
  });
}
