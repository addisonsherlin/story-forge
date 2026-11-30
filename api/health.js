/*
  GET /api/health → a setup checklist. Shows which settings are present and
  whether the database answers. It never shows the secret values themselves.
*/
"use strict";
var getDb = require("./_db");

module.exports = async function (req, res) {
  var env = process.env;
  var report = {
    database_url: getDb.databaseUrl() ? "found" : "MISSING: connect Neon in Vercel (Storage tab), then redeploy",
    session_secret: env.SESSION_SECRET && env.SESSION_SECRET.length >= 16 ? "found"
      : "MISSING: add SESSION_SECRET (40+ random characters), then redeploy",
    anthropic_api_key: env.ANTHROPIC_API_KEY ? "found" : "missing (needed for the writing professor)",
    stripe_secret_key: !env.STRIPE_SECRET_KEY ? "missing (needed for upgrading)"
      : /^sk_test_/.test(env.STRIPE_SECRET_KEY) ? "found (test mode)" : "found, but it isn't a test secret key (sk_test_...)",
    demo_account: env.DEMO_EMAIL && env.DEMO_PASSWORD ? "set: " + env.DEMO_EMAIL : "not set (add DEMO_EMAIL and DEMO_PASSWORD)",
    database_connection: "not tried"
  };
  if (getDb.databaseUrl() || env.SF_MEMORY_DB === "1") {
    try {
      await getDb().ensureSchema();
      report.database_connection = "ok";
    } catch (err) {
      report.database_connection = "FAILED: " + String(err.message || err).slice(0, 300);
    }
  }
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(report, null, 2));
};
