const { getSql, reply, method } = require("./_lib/db");
module.exports = async (req, res) => {
  if (!method(req, res, ["GET"])) return;
  try {
    const sql = getSql();
    const rows = await sql`SELECT current_database() AS database, now() AS checked_at`;
    reply(res, 200, { ok: true, database: rows[0].database, checkedAt: rows[0].checked_at });
  } catch (error) {
    reply(res, 500, { ok: false, error: error.message });
  }
};
