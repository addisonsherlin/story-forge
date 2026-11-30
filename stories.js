// GET /api/stories  → this account's stories
// PUT /api/stories  { stories: [...] }  → replaces them (the app sends the whole library)
"use strict";
var lib = require("./_lib");

var MAX_BYTES = 4 * 1024 * 1024; // 4 MB of writing, roughly 700,000 words

module.exports = lib.handler(async function (req, res) {
  var user = await lib.requireUser(req, res);
  if (!user) return;
  var db = lib.getDb();

  if (req.method === "GET") {
    return lib.send(res, 200, { stories: await db.getStories(user.id) });
  }
  if (req.method === "PUT") {
    var stories = lib.body(req).stories;
    if (!Array.isArray(stories)) return lib.send(res, 400, { error: "Expected a list of stories." });
    if (JSON.stringify(stories).length > MAX_BYTES) {
      return lib.send(res, 413, { error: "Your library is too large to save in one go." });
    }
    await db.saveStories(user.id, stories);
    return lib.send(res, 200, { ok: true });
  }
  res.setHeader("Allow", "GET, PUT");
  lib.send(res, 405, { error: "Use GET or PUT for this address." });
});
