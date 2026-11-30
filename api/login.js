// POST /api/login  { email, password }  → logs in
"use strict";
var lib = require("./_lib");

module.exports = lib.handler(async function (req, res) {
  if (!lib.onlyMethod(req, res, "POST")) return;
  var input = lib.body(req);
  var email = lib.cleanEmail(input.email);
  var password = String(input.password || "").slice(0, 200);

  var user = email ? await lib.getDb().findUserByEmail(email) : null;
  if (!user || !lib.checkPassword(password, user.password_hash)) {
    return lib.send(res, 401, { error: "That email and password don't match an account." });
  }

  lib.setSession(req, res, user.id);
  lib.send(res, 200, { user: lib.publicUser(user) });
});
