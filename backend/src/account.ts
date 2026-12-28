import type { FastifyInstance } from "fastify";
import { ageOn, publicUser } from "./auth.ts";
import type { Gender, Store } from "./db.ts";
import { message } from "./i18n.ts";

const body = {
  type: "object",
  required: ["nickname", "gender", "birthday"],
  properties: {
    nickname: {
      type: "string",
      // 1–20 visible characters without surrounding spaces
      pattern: "^[^\\p{C}\\s]([^\\p{C}]{0,18}[^\\p{C}\\s])?$",
    },
    gender: { type: "string", enum: ["male", "female"] },
    birthday: { type: "string", format: "date" },
  },
};

export function accountRoutes(app: FastifyInstance, store: Store) {
  app.put<{
    Body: { nickname: string; gender: Gender; birthday: string };
  }>(
    "/api/account",
    { schema: { body } },
    async (request, reply) => {
      const { nickname, gender, birthday } = request.body;
      const { id } = request.user;
      const age = ageOn(birthday);
      if (age < 5 || age > 120) {
        return reply
          .code(400)
          .send({ message: message(request, "invalidBirthday") });
      }
      if (store.isNicknameTaken(nickname, id)) {
        return reply
          .code(409)
          .send({ message: message(request, "nicknameTaken") });
      }
      store.saveAccount(id, nickname, gender, birthday);
      return publicUser({ ...request.user, nickname, gender, birthday });
    },
  );
}
