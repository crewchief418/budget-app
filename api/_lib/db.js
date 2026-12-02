const { neon } = require("@neondatabase/serverless");
const WORKSPACE_ID = "00000000-0000-4000-8000-000000000001";
function getSql() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured");
  return neon(process.env.DATABASE_URL);
}
function reply(res, status, body) {
  res.status(status).setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}
function method(req, res, allowed) {
  if (!allowed.includes(req.method)) {
    res.setHeader("Allow", allowed.join(", "));
    reply(res, 405, { error: "Method not allowed" });
    return false;
  }
  return true;
}
module.exports = { getSql, WORKSPACE_ID, reply, method };
