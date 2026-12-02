const { getSql, WORKSPACE_ID, reply, method } = require("./_lib/db");
module.exports = async (req,res) => {
  if(!method(req,res,["GET","PUT"])) return;
  try {
    const sql=getSql();
    if(req.method==="GET"){
      const month=String(req.query.month||new Date().toISOString().slice(0,7)+"-01");
      const rows=await sql.query("SELECT c.id,c.name,c.group_name,c.category_type,COALESCE(b.amount,0)::float AS budget,COALESCE(SUM(CASE WHEN t.amount<0 THEN -t.amount ELSE t.amount END),0)::float AS actual FROM categories c LEFT JOIN category_budgets b ON b.category_id=c.id AND b.month_start=$2::date LEFT JOIN transactions t ON t.category_id=c.id AND t.workspace_id=c.workspace_id AND t.transaction_date>=$2::date AND t.transaction_date<($2::date+interval '1 month')::date WHERE c.workspace_id=$1 AND c.hide_from_reports=false GROUP BY c.id,b.amount ORDER BY c.group_name,c.name",[WORKSPACE_ID,month]);
      return reply(res,200,{month,categories:rows});
    }
    const b=req.body||{};
    if(!b.category_id||!b.month_start||!Number.isFinite(Number(b.amount))) return reply(res,400,{error:"Category, month and amount are required"});
    const rows=await sql`INSERT INTO category_budgets(workspace_id,category_id,month_start,amount) VALUES(${WORKSPACE_ID},${b.category_id},${b.month_start},${Number(b.amount)}) ON CONFLICT(category_id,month_start) DO UPDATE SET amount=EXCLUDED.amount RETURNING id`;
    reply(res,200,{saved:true,id:rows[0].id});
  }catch(e){reply(res,500,{error:e.message});}
};
