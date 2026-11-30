/*
  POST /api/checkout → starts a Stripe Checkout for Story Forge Pro
  and returns { url } to send the browser to.
*/
"use strict";
var lib = require("./_lib");
var stripe = require("./_stripe").stripe;

var PRICE_CENTS = 500; // $5.00 a month

module.exports = lib.handler(async function (req, res) {
  if (!lib.onlyMethod(req, res, "POST")) return;
  var user = await lib.requireUser(req, res);
  if (!user) return;
  if (user.plan === "pro") return lib.send(res, 400, { error: "You're already on Pro." });

  var site = lib.siteUrl(req);
  var success = site + "/?checkout=success&session_id={CHECKOUT_SESSION_ID}#/account";
  var cancel = site + "/?checkout=cancelled#/account";

  if (process.env.SF_FAKE_STRIPE === "1") {
    return lib.send(res, 200, { url: success.replace("{CHECKOUT_SESSION_ID}", "fake_" + user.id) });
  }

  var session = await stripe("POST", "/checkout/sessions", {
    mode: "subscription",
    client_reference_id: String(user.id),
    customer_email: user.email,
    success_url: success,
    cancel_url: cancel,
    line_items: {
      0: {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: PRICE_CENTS,
          recurring: { interval: "month" },
          product_data: { name: "Story Forge Pro", description: "Unlimited sessions with the writing professor" }
        }
      }
    }
  });
  lib.send(res, 200, { url: session.url });
});
