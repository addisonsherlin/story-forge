/*
  POST /api/confirm { sessionId } → after Stripe sends the writer back,
  ask Stripe directly whether that checkout was paid by this account,
  and if so switch the account to Pro.
*/
"use strict";
var lib = require("./_lib");
var stripe = require("./_stripe").stripe;

module.exports = lib.handler(async function (req, res) {
  if (!lib.onlyMethod(req, res, "POST")) return;
  var user = await lib.requireUser(req, res);
  if (!user) return;
  if (user.plan === "pro") return lib.send(res, 200, { user: lib.publicUser(user) });

  var sessionId = String(lib.body(req).sessionId || "");
  if (!/^[A-Za-z0-9_]{6,255}$/.test(sessionId)) return lib.send(res, 400, { error: "Missing checkout details." });

  var paid;
  if (process.env.SF_FAKE_STRIPE === "1") {
    paid = sessionId === "fake_" + user.id;
  } else {
    var session = await stripe("GET", "/checkout/sessions/" + encodeURIComponent(sessionId));
    paid = session.client_reference_id === String(user.id) &&
      session.status === "complete" &&
      (session.payment_status === "paid" || session.payment_status === "no_payment_required");
  }
  if (!paid) return lib.send(res, 402, { error: "We couldn't confirm that payment. If you were charged, contact us." });

  await lib.getDb().setPlan(user.id, "pro");
  user.plan = "pro";
  lib.send(res, 200, { user: lib.publicUser(user) });
});
