import { randomBytes } from "node:crypto";
import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import type { FastifyInstance } from "fastify";
import * as z from "zod";
import { ageOn, hashToken } from "./auth.ts";
import { daysBefore, lockedReason, today } from "./dates.ts";
import type { Store } from "./db.ts";
import { energyOf } from "./energy.ts";
import { languageOf, message, textIn, type Language } from "./i18n.ts";
import { bmiOf, plazaEntries } from "./plaza.ts";

const result = (data: object) => ({
  content: [{ type: "text" as const, text: JSON.stringify(data) }],
});

function createServer(store: Store, userId: number, language: Language) {
  const text = textIn(language);
  const server = new McpServer({
    name: "qingyu",
    title: text.serverTitle,
    version: "1.0.0",
  });

  server.registerTool(
    "get_weights",
    {
      description: text.getWeights,
      inputSchema: z.object({
        days: z
          .int()
          .min(1)
          .max(36500)
          .default(30)
          .describe(text.daysParam),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ days }) => {
      const { height, activity, gender, birthday } = store.getBody(userId);
      const records = store.list(userId);
      const latest = records.at(-1);
      const from = daysBefore(today(), days - 1);

      return result({
        today: today(),
        height,
        latest: latest
          ? { ...latest, bmi: bmiOf(latest.weight, height) }
          : null,
        activity,
        ...(latest
          ? energyOf(
              latest.weight,
              height,
              ageOn(birthday),
              gender,
              activity,
            )
          : { bmr: null, dailyEnergy: null, intake: null }),
        records: records.filter((record) => record.date >= from),
      });
    },
  );

  server.registerTool(
    "save_weight",
    {
      description: text.saveWeight,
      inputSchema: z.object({
        weight: z.number().min(20).max(500).describe(text.weightParam),
        date: z.iso.date().optional().describe(text.dateParam),
      }),
      annotations: { idempotentHint: true },
    },
    async ({ weight, date = today() }) => {
      const locked = lockedReason(date);
      if (locked) return { ...result({ message: text[locked] }), isError: true };
      return result(store.save(userId, date, Math.round(weight * 100) / 100));
    },
  );

  server.registerTool(
    "get_plaza",
    {
      description: text.getPlaza,
      annotations: { readOnlyHint: true },
    },
    async () => result(plazaEntries(store, userId, today())),
  );

  return server;
}

// Stateless Streamable HTTP, authorized by a personal access token only
export function mcpEndpoint(app: FastifyInstance, store: Store) {
  const handler = createMcpHandler(({ authInfo, requestInfo }) =>
    createServer(
      store,
      Number(authInfo!.clientId),
      languageOf(requestInfo?.headers.get("accept-language")),
    ),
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
          .send({ message: message(request, "invalidToken") });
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
