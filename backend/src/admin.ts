import type { FastifyInstance } from "fastify";
import { createInviteCode, type Store } from "./db.ts";
import { message } from "./i18n.ts";

export function adminRoutes(app: FastifyInstance, store: Store) {
  app.addHook("onRequest", async (request, reply) => {
    if (!request.user.isAdmin) {
      return reply
        .code(403)
        .send({ message: message(request, "adminOnly") });
    }
  });

  app.get("/api/admin/settings", async () => store.getSettings());

  app.patch<{
    Body: { registrationOpen?: boolean; inviteRequired?: boolean };
  }>(
    "/api/admin/settings",
    {
      schema: {
        body: {
          type: "object",
          additionalProperties: false,
          properties: {
            registrationOpen: { type: "boolean" },
            inviteRequired: { type: "boolean" },
          },
        },
      },
    },
    async (request) => {
      store.saveSettings({ ...store.getSettings(), ...request.body });
      return store.getSettings();
    },
  );

  app.post("/api/admin/invite-code", async () => {
    store.saveSettings({
      ...store.getSettings(),
      inviteCode: createInviteCode(),
    });
    return store.getSettings();
  });
}
