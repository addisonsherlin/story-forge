// GET /api/me  → who is logged in (or { user: null })
"use strict";
var lib = require("./_lib");

module.exports = lib.handler(async function (req, res) {
  if (!lib.onlyMethod(req, res, "GET")) return;
  var cookie = req.headers.cookie || "";
  if (cookie.indexOf("sf_session=") === -1) return lib.send(res, 200, { user: null });
  var user = await lib.requireUserQuiet(req);
  lib.send(res, 200, { user: user ? lib.publicUser(user) : null });
});
