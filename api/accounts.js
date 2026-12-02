const { getSql, WORKSPACE_ID, reply, method } = require("./_lib/db");
module.exports = async (req,res) => {
  if(!method(req,res,["GET"])) return;
  try {
    const sql=getSql();
    const rows=await sql`SELECT id,name,account_number,institution,account_type,account_class,class_override,current_balance::float,last_balance::float,last_updated,hidden,show_on_dashboard,alert_status FROM accounts WHERE workspace_id=${WORKSPACE_ID} ORDER BY hidden,name`;
    reply(res,200,{accounts:rows});
  } catch(e){reply(res,500,{error:e.message});}
};
