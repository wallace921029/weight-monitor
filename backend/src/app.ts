import cookie from "@fastify/cookie";
import rateLimit from "@fastify/rate-limit";
import Fastify, {
  type FastifyInstance,
  type FastifyServerOptions,
} from "fastify";
import { accountRoutes } from "./account.ts";
import { adminRoutes } from "./admin.ts";
import { authenticate, authRoutes } from "./auth.ts";
import { lockedReason } from "./dates.ts";
import type { Activity, Store } from "./db.ts";
import { ACTIVITY_FACTORS } from "./energy.ts";
import { message } from "./i18n.ts";
import { mcpEndpoint, mcpTokenRoutes } from "./mcp.ts";
import { plazaEntries } from "./plaza.ts";

const params = {
  type: "object",
  required: ["date"],
  properties: {
    date: { type: "string", format: "date" },
  },
};

const body = {
  type: "object",
  required: ["weight"],
  properties: {
    weight: { type: "number", minimum: 20, maximum: 500 },
  },
};

const profileBody = {
  type: "object",
  anyOf: [{ required: ["height"] }, { required: ["activity"] }],
  properties: {
    height: { type: "number", minimum: 50, maximum: 250 },
    activity: { type: "string", enum: Object.keys(ACTIVITY_FACTORS) },
  },
};

const plazaQuery = {
  type: "object",
  required: ["today"],
  properties: {
    today: { type: "string", format: "date" },
  },
};

interface Options extends FastifyServerOptions {
  authRateLimit?: number;
}

export function buildApp(
  store: Store,
  { authRateLimit = 30, ...options }: Options = {},
) {
  const app = Fastify(options);

  app.addHook("onClose", async () => store.close());
  app.decorateRequest("user");
  app.register(cookie);
  app.register(rateLimit, {
    global: false,
    errorResponseBuilder: (request, context) => ({
      statusCode: context.statusCode,
      message: message(request, "tooManyRequests"),
    }),
  });

  // Routes are registered as plugins so that the hooks above apply to them
  app.register(async (scope) => authRoutes(scope, store, authRateLimit));
  app.register(async (scope) => mcpEndpoint(scope, store));

  app.register(async (scope) => {
    scope.addHook("onRequest", authenticate(store));
    scope.register(async (admin) => adminRoutes(admin, store));
    accountRoutes(scope, store);
    scope.register(async (members) => {
      members.addHook("onRequest", async (request, reply) => {
        if (request.user.birthday === null) {
          return reply
            .code(403)
            .send({ message: message(request, "profileRequired") });
        }
      });
      dataRoutes(members, store);
      mcpTokenRoutes(members, store);
    });
  });

  return app;
}

function dataRoutes(app: FastifyInstance, store: Store) {
  const profile = (userId: number) => {
    const { height, activity } = store.getBody(userId);
    return { height, activity };
  };

  app.get("/api/profile", async (request) => profile(request.user.id));

  app.put<{ Body: { height?: number; activity?: Activity } }>(
    "/api/profile",
    { schema: { body: profileBody } },
    async (request) => {
      const { height, activity } = request.body;
      const { id } = request.user;
      if (height !== undefined) {
        store.saveHeight(id, Math.round(height * 10) / 10);
      }
      if (activity) store.saveActivity(id, activity);
      return profile(id);
    },
  );

  app.get("/api/weights", async (request) => store.list(request.user.id));

  app.put<{ Params: { date: string }; Body: { weight: number } }>(
    "/api/weights/:date",
    { schema: { params, body } },
    async (request, reply) => {
      const locked = lockedReason(request.params.date);
      if (locked) {
        return reply.code(403).send({ message: message(request, locked) });
      }
      const weight = Math.round(request.body.weight * 100) / 100;
      return store.save(request.user.id, request.params.date, weight);
    },
  );

  app.delete<{ Params: { date: string } }>(
    "/api/weights/:date",
    { schema: { params } },
    async (request, reply) => {
      const locked = lockedReason(request.params.date);
      if (locked) {
        return reply.code(403).send({ message: message(request, locked) });
      }
      if (!store.remove(request.user.id, request.params.date)) {
        return reply
          .code(404)
          .send({ message: message(request, "noRecord") });
      }
      return reply.code(204).send();
    },
  );

  app.get<{ Querystring: { today: string } }>(
    "/api/plaza",
    { schema: { querystring: plazaQuery } },
    async (request) =>
      plazaEntries(store, request.user.id, request.query.today),
  );
}
