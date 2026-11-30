// POST /api/logout  → ends the session
"use strict";
var lib = require("./_lib");

module.exports = lib.handler(async function (req, res) {
  if (!lib.onlyMethod(req, res, "POST")) return;
  lib.clearSession(res);
  lib.send(res, 200, { ok: true });
});
