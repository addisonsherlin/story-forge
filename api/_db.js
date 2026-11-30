/*
  Database layer — every SQL query in Story Forge lives in this file.

  In production this talks to your Neon Postgres database using the
  DATABASE_URL environment variable (Vercel sets it for you when you
  connect Neon). For local testing only, SF_MEMORY_DB=1 swaps in a
  throwaway in-memory version with the same functions.
*/
"use strict";

var schemaReady = null;

// Vercel's Neon connection may name the variable DATABASE_URL, POSTGRES_URL,
// or <PREFIX>_DATABASE_URL if a custom prefix was chosen. Accept any of them.
function databaseUrl() {
  var env = process.env;
  if (env.DATABASE_URL) return env.DATABASE_URL;
  if (env.POSTGRES_URL) return env.POSTGRES_URL;
  var key = Object.keys(env).filter(function (k) {
    return /_DATABASE_URL$/.test(k) && !/UNPOOLED/.test(k) && /^postgres/.test(env[k] || "");
  })[0] || Object.keys(env).filter(function (k) {
    return /_POSTGRES_URL$/.test(k) && /^postgres/.test(env[k] || "");
  })[0];
  return key ? env[key] : null;
}

function realDb() {
  var neon = require("@neondatabase/serverless").neon;
  var url = databaseUrl();
  if (!url) {
    throw new Error("DATABASE_URL is not set. Connect your Neon database in Vercel, then redeploy.");
  }
  var sql = neon(url);

  function ensureSchema() {
    if (!schemaReady) {
      schemaReady = (async function () {
        await sql`
          CREATE TABLE IF NOT EXISTS users (
            id            SERIAL PRIMARY KEY,
            email         TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            plan          TEXT NOT NULL DEFAULT 'free',
            ai_uses       INTEGER NOT NULL DEFAULT 0,
            stories       JSONB NOT NULL DEFAULT '[]'::jsonb,
            created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
          )`;
      })().catch(function (err) { schemaReady = null; throw err; });
    }
    return schemaReady;
  }

  return {
    ensureSchema: ensureSchema,
    async findUserByEmail(email) {
      var rows = await sql`SELECT id, email, password_hash, plan, ai_uses FROM users WHERE email = ${email}`;
      return rows[0] || null;
    },
    async findUserById(id) {
      var rows = await sql`SELECT id, email, plan, ai_uses FROM users WHERE id = ${id}`;
      return rows[0] || null;
    },
    async createUser(email, passwordHash) {
      var rows = await sql`
        INSERT INTO users (email, password_hash) VALUES (${email}, ${passwordHash})
        ON CONFLICT (email) DO NOTHING
        RETURNING id, email, plan, ai_uses`;
      return rows[0] || null; // null means the email is already taken
    },
    async upsertProUser(email, passwordHash) {
      await sql`
        INSERT INTO users (email, password_hash, plan) VALUES (${email}, ${passwordHash}, 'pro')
        ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, plan = 'pro'`;
    },
    async setPlan(id, plan) {
      await sql`UPDATE users SET plan = ${plan} WHERE id = ${id}`;
    },
    async addAiUse(id) {
      await sql`UPDATE users SET ai_uses = ai_uses + 1 WHERE id = ${id}`;
    },
    async getStories(id) {
      var rows = await sql`SELECT stories FROM users WHERE id = ${id}`;
      return rows[0] ? rows[0].stories : [];
    },
    async saveStories(id, stories) {
      await sql`UPDATE users SET stories = ${JSON.stringify(stories)}::jsonb WHERE id = ${id}`;
    }
  };
}

function memoryDb() {
  var users = [];
  function pub(u) { return u && { id: u.id, email: u.email, plan: u.plan, ai_uses: u.ai_uses }; }
  return {
    async ensureSchema() {},
    async findUserByEmail(email) {
      var u = users.find(function (x) { return x.email === email; });
      return u ? Object.assign(pub(u), { password_hash: u.password_hash }) : null;
    },
    async findUserById(id) { return pub(users.find(function (x) { return x.id === id; })); },
    async createUser(email, hash) {
      if (users.some(function (x) { return x.email === email; })) return null;
      var u = { id: users.length + 1, email: email, password_hash: hash, plan: "free", ai_uses: 0, stories: [] };
      users.push(u);
      return pub(u);
    },
    async upsertProUser(email, hash) {
      var u = users.find(function (x) { return x.email === email; });
      if (u) { u.password_hash = hash; u.plan = "pro"; return; }
      users.push({ id: users.length + 1, email: email, password_hash: hash, plan: "pro", ai_uses: 0, stories: [] });
    },
    async setPlan(id, plan) { users.find(function (x) { return x.id === id; }).plan = plan; },
    async addAiUse(id) { users.find(function (x) { return x.id === id; }).ai_uses++; },
    async getStories(id) { return users.find(function (x) { return x.id === id; }).stories; },
    async saveStories(id, s) { users.find(function (x) { return x.id === id; }).stories = s; }
  };
}

var db = null;
module.exports = getDb;
module.exports.databaseUrl = databaseUrl;
function getDb() {
  if (!db) db = process.env.SF_MEMORY_DB === "1" ? memoryDb() : realDb();
  return db;
}
