// POST /api/signup  { email, password }  → creates an account and logs in
"use strict";
var lib = require("./_lib");

module.exports = lib.handler(async function (req, res) {
  if (!lib.onlyMethod(req, res, "POST")) return;
  var input = lib.body(req);
  var email = lib.cleanEmail(input.email);
  var password = String(input.password || "");

  if (!email) return lib.send(res, 400, { error: "Please enter a valid email address." });
  if (password.length < 8) return lib.send(res, 400, { error: "Passwords need at least 8 characters." });
  if (password.length > 200) return lib.send(res, 400, { error: "That password is too long." });

  var user = await lib.getDb().createUser(email, lib.hashPassword(password));
  if (!user) return lib.send(res, 409, { error: "There's already an account with that email. Try logging in." });

  lib.setSession(req, res, user.id);
  lib.send(res, 201, { user: lib.publicUser(user) });
});
