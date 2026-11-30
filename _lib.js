/*
  Shared helpers for the API: reading requests, sending replies,
  password hashing and login sessions.

  Files in /api that start with "_" are helpers, not web addresses.
*/
"use strict";

var crypto = require("crypto");
var getDb = require("./_db");

var SESSION_COOKIE = "sf_session";
var SESSION_DAYS = 30;
var FREE_AI_LIMIT = 5; // free accounts get this many writing-professor sessions

/* ---------- Requests and replies ---------- */

function send(res, status, data) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(data));
}

function body(req) {
  var b = req.body;
  if (typeof b === "string") {
    try { return JSON.parse(b); } catch (e) { return {}; }
  }
  return b && typeof b === "object" ? b : {};
}

function onlyMethod(req, res, method) {
  if (req.method === method) return true;
  res.setHeader("Allow", method);
  send(res, 405, { error: "Use " + method + " for this address." });
  return false;
}

function siteUrl(req) {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/+$/, "");
  var proto = (req.headers["x-forwarded-proto"] || "http").split(",")[0];
  var host = req.headers["x-forwarded-host"] || req.headers.host;
  return proto + "://" + host;
}

// Wraps a handler so any unexpected error becomes a tidy message
// (the details go to the Vercel logs, not to the visitor).
function handler(fn) {
  return async function (req, res) {
    try {
      await ready();
      await fn(req, res);
    } catch (err) {
      console.error(err);
      if (!res.headersSent) send(res, 500, { error: "Something went wrong on our side. Please try again." });
    }
  };
}

/* ---------- Passwords ---------- */

function hashPassword(password) {
  var salt = crypto.randomBytes(16).toString("hex");
  var hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return "scrypt$" + salt + "$" + hash;
}

function checkPassword(password, stored) {
  var parts = String(stored || "").split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  var expected = Buffer.from(parts[2], "hex");
  var actual = crypto.scryptSync(password, parts[1], expected.length);
  return crypto.timingSafeEqual(expected, actual);
}

/* ---------- Sessions (a signed cookie, so no sessions table is needed) ---------- */

function secret() {
  var s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error("SESSION_SECRET must be set to a long random string.");
  return s;
}

function sign(value) {
  return crypto.createHmac("sha256", secret()).update(value).digest("base64url");
}

function setSession(req, res, userId) {
  var payload = Buffer.from(JSON.stringify({
    uid: userId,
    exp: Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000
  })).toString("base64url");
  var secure = siteUrl(req).indexOf("https://") === 0 ? "; Secure" : "";
  res.setHeader("Set-Cookie", SESSION_COOKIE + "=" + payload + "." + sign(payload) +
    "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" + SESSION_DAYS * 24 * 60 * 60 + secure);
}

function clearSession(res) {
  res.setHeader("Set-Cookie", SESSION_COOKIE + "=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0");
}

function sessionUserId(req) {
  var header = req.headers.cookie || "";
  var match = header.split(/;\s*/).filter(function (c) { return c.indexOf(SESSION_COOKIE + "=") === 0; })[0];
  if (!match) return null;
  var token = match.slice(SESSION_COOKIE.length + 1);
  var dot = token.lastIndexOf(".");
  if (dot < 1) return null;
  var payload = token.slice(0, dot);
  var given = Buffer.from(token.slice(dot + 1));
  var expected = Buffer.from(sign(payload));
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
  try {
    var data = JSON.parse(Buffer.from(payload, "base64url").toString());
    return data.exp > Date.now() ? data.uid : null;
  } catch (e) {
    return null;
  }
}

// Returns the logged-in user, or null — without replying.
async function requireUserQuiet(req) {
  var id = sessionUserId(req);
  return id ? await getDb().findUserById(id) : null;
}

// Returns the logged-in user, or replies 401 and returns null.
async function requireUser(req, res) {
  var user = await requireUserQuiet(req);
  if (!user) {
    send(res, 401, { error: "Please log in first." });
    return null;
  }
  return user;
}

function publicUser(user) {
  var pro = user.plan === "pro";
  return {
    email: user.email,
    plan: pro ? "pro" : "free",
    aiUsesLeft: pro ? null : Math.max(0, FREE_AI_LIMIT - user.ai_uses),
    freeAiLimit: FREE_AI_LIMIT
  };
}

/* ---------- Start-up: tables and the demo account ---------- */

var started = null;
function ready() {
  if (!started) {
    started = (async function () {
      var db = getDb();
      await db.ensureSchema();
      var demoEmail = (process.env.DEMO_EMAIL || "").trim().toLowerCase();
      if (demoEmail && process.env.DEMO_PASSWORD) {
        await db.upsertProUser(demoEmail, hashPassword(process.env.DEMO_PASSWORD));
      }
    })().catch(function (err) { started = null; throw err; });
  }
  return started;
}

/* ---------- Checking what people type ---------- */

function cleanEmail(value) {
  var email = String(value || "").trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254 ? email : null;
}

module.exports = {
  FREE_AI_LIMIT: FREE_AI_LIMIT,
  getDb: getDb,
  send: send,
  body: body,
  onlyMethod: onlyMethod,
  siteUrl: siteUrl,
  handler: handler,
  hashPassword: hashPassword,
  checkPassword: checkPassword,
  setSession: setSession,
  clearSession: clearSession,
  requireUser: requireUser,
  requireUserQuiet: requireUserQuiet,
  publicUser: publicUser,
  cleanEmail: cleanEmail
};
