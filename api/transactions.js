const { getSql, WORKSPACE_ID, reply, method } = require("./_lib/db");
module.exports = async (req,res) => {
  if(!method(req,res,["GET","POST"])) return;
  try {
    const sql=getSql();
    if(req.method==="GET"){
      const q=String(req.query.q||"");
      const account=String(req.query.account||"");
      const limit=Math.min(500,Math.max(1,Number(req.query.limit)||150));
      const rows=await sql.query("SELECT id,transaction_date,description,category_name,amount::float,account_name,account_number FROM transactions WHERE workspace_id=$1 AND ($2='' OR description ILIKE '%'||$2||'%' OR category_name ILIKE '%'||$2||'%') AND ($3='' OR account_name=$3) ORDER BY transaction_date DESC,created_at DESC LIMIT $4",[WORKSPACE_ID,q,account,limit]);
      return reply(res,200,{transactions:rows});
    }
    const b=req.body||{};
    if(!b.date||!b.description||!Number.isFinite(Number(b.amount))) return reply(res,400,{error:"Date, description and amount are required"});
    const rows=await sql.query("INSERT INTO transactions(workspace_id,transaction_date,description,category_name,category_id,amount,account_name,account_id) VALUES($1,$2,$3,$4,(SELECT id FROM categories WHERE workspace_id=$1 AND name=$4 LIMIT 1),$5,$6,(SELECT id FROM accounts WHERE workspace_id=$1 AND name=$6 LIMIT 1)) RETURNING id",[WORKSPACE_ID,b.date,b.description,b.category||null,Number(b.amount),b.account||null]);
    reply(res,201,{id:rows[0].id});
  } catch(e){reply(res,500,{error:e.message});}
};
