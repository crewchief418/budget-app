const { getSql, WORKSPACE_ID, reply, method } = require("./_lib/db");
module.exports = async (req,res) => {
  if(!method(req,res,["GET","POST"])) return;
  try {
    const sql=getSql();
    if(req.method==="GET"){
      const rows=await sql`SELECT id,name,group_name,category_type,hide_from_reports FROM categories WHERE workspace_id=${WORKSPACE_ID} ORDER BY group_name,name`;
      return reply(res,200,{categories:rows});
    }
    const body=req.body||{};
    if(!body.name) return reply(res,400,{error:"Category name is required"});
    const rows=await sql`INSERT INTO categories(workspace_id,name,group_name,category_type) VALUES(${WORKSPACE_ID},${body.name},${body.group_name||null},${body.category_type||"Expense"}) ON CONFLICT(workspace_id,name) DO UPDATE SET group_name=EXCLUDED.group_name,category_type=EXCLUDED.category_type RETURNING id,name`;
    reply(res,201,{category:rows[0]});
  } catch(e){reply(res,500,{error:e.message});}
};
