import {
  createHash,
  randomBytes,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { Store, User } from "./db.ts";
import { message } from "./i18n.ts";

declare module "fastify" {
  interface FastifyRequest {
    user: User;
  }
}

const COOKIE = "session";
const SESSION_SECONDS = 30 * 24 * 60 * 60;
const deriveKey = promisify(scrypt) as (
  password: string,
  salt: Buffer,
  length: number,
) => Promise<Buffer>;

async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await deriveKey(password, salt, 64);
  return `${salt.toString("hex")}:${key.toString("hex")}`;
}

async function verifyPassword(password: string, hash: string) {
  const [salt, key] = hash.split(":").map((part) => Buffer.from(part, "hex"));
  return timingSafeEqual(await deriveKey(password, salt, key.length), key);
}

export const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

function startSession(store: Store, reply: FastifyReply, userId: number) {
  const token = randomBytes(32).toString("base64url");
  store.createSession(
    hashToken(token),
    userId,
    Date.now() + SESSION_SECONDS * 1000,
  );
  reply.setCookie(COOKIE, token, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: "auto",
    maxAge: SESSION_SECONDS,
  });
}

export function ageOn(birthday: string, today = new Date()) {
  const [year, month, day] = birthday.split("-").map(Number);
  const thisMonth = today.getMonth() + 1;
  const hadBirthday =
    thisMonth > month || (thisMonth === month && today.getDate() >= day);
  return today.getFullYear() - year - (hadBirthday ? 0 : 1);
}

export const publicUser = ({
  email,
  isAdmin,
  nickname,
  gender,
  birthday,
}: User) => ({
  email,
  isAdmin,
  nickname,
  gender,
  birthday,
  age: birthday === null ? null : ageOn(birthday),
});

export function authenticate(store: Store) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const token = request.cookies[COOKIE];
    const user = token ? store.findSessionUser(hashToken(token)) : undefined;
    if (!user) {
      return reply
        .code(401)
        .send({ message: message(request, "signInRequired") });
    }
    request.user = user;
  };
}

const email = { type: "string", format: "email", maxLength: 254 };
const password = { type: "string", minLength: 8, maxLength: 128 };

interface Credentials {
  email: string;
  password: string;
  inviteCode?: string;
}

export function authRoutes(app: FastifyInstance, store: Store, limit: number) {
  const config = { rateLimit: { max: limit, timeWindow: "1 minute" } };

  app.get("/api/auth/config", async () => {
    const needsSetup = store.countUsers() === 0;
    const { registrationOpen, inviteRequired } = store.getSettings();
    return {
      needsSetup,
      registrationOpen: needsSetup || registrationOpen,
      inviteRequired: !needsSetup && inviteRequired,
    };
  });

  app.post<{ Body: Credentials }>(
    "/api/auth/register",
    {
      config,
      schema: {
        body: {
          type: "object",
          required: ["email", "password"],
          properties: {
            email,
            password,
            inviteCode: { type: "string", maxLength: 32 },
          },
        },
      },
    },
    async (request, reply) => {
      const { password, inviteCode = "" } = request.body;
      const email = request.body.email.toLowerCase();
      const passwordHash = await hashPassword(password);

      // Checks and insert run in one synchronous transaction to avoid races
      const result = store.transaction(() => {
        if (store.countUsers() > 0) {
          const settings = store.getSettings();
          if (!settings.registrationOpen) {
            return { status: 403, error: "registrationClosed" as const };
          }
          if (
            settings.inviteRequired &&
            inviteCode.trim().toUpperCase() !== settings.inviteCode
          ) {
            return { status: 403, error: "wrongInviteCode" as const };
          }
        }
        if (store.findUser(email)) {
          return { status: 409, error: "emailTaken" as const };
        }
        return { user: store.createUser(email, passwordHash) };
      });

      if (!result.user) {
        return reply
          .code(result.status)
          .send({ message: message(request, result.error) });
      }
      startSession(store, reply, result.user.id);
      return reply.code(201).send(publicUser(result.user));
    },
  );

  app.post<{ Body: Credentials }>(
    "/api/auth/login",
    {
      config,
      schema: {
        body: {
          type: "object",
          required: ["email", "password"],
          properties: {
            email: { type: "string", maxLength: 254 },
            password: { type: "string", maxLength: 128 },
          },
        },
      },
    },
    async (request, reply) => {
      const user = store.findUser(request.body.email);
      if (
        !user ||
        !(await verifyPassword(request.body.password, user.passwordHash))
      ) {
        return reply
          .code(401)
          .send({ message: message(request, "wrongCredentials") });
      }
      startSession(store, reply, user.id);
      return publicUser(user);
    },
  );

  app.post("/api/auth/logout", async (request, reply) => {
    const token = request.cookies[COOKIE];
    if (token) store.deleteSession(hashToken(token));
    reply.clearCookie(COOKIE, { path: "/" });
    return reply.code(204).send();
  });

  app.get(
    "/api/auth/me",
    { onRequest: authenticate(store) },
    async (request) => publicUser(request.user),
  );
}
