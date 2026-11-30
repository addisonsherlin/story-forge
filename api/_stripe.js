/*
  A tiny Stripe helper. Talks to Stripe's API directly with fetch,
  so no extra package is needed. Uses STRIPE_SECRET_KEY
  (use your TEST key, which starts with sk_test_, for the class demo).
*/
"use strict";

function form(obj, prefix, out) {
  out = out || [];
  Object.keys(obj).forEach(function (key) {
    var name = prefix ? prefix + "[" + key + "]" : key;
    var value = obj[key];
    if (value === undefined || value === null) return;
    if (typeof value === "object") form(value, name, out);
    else out.push(encodeURIComponent(name) + "=" + encodeURIComponent(String(value)));
  });
  return out.join("&");
}

async function stripe(method, path, params) {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY is not set.");
  var r = await fetch("https://api.stripe.com/v1" + path, {
    method: method,
    headers: {
      Authorization: "Bearer " + process.env.STRIPE_SECRET_KEY,
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: params ? form(params) : undefined
  });
  var data = await r.json().catch(function () { return {}; });
  if (!r.ok) throw new Error("Stripe error " + r.status + ": " + JSON.stringify(data.error || data));
  return data;
}

module.exports = { stripe: stripe, form: form };
