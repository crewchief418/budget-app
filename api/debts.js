const { getSql, WORKSPACE_ID, reply, method } = require("./_lib/db");
module.exports=async(req,res)=>{
 if(!method(req,res,["GET","PUT"]))return;
 try{
  const sql=getSql();
  if(req.method==="GET"){
   const [settings,debts]=await Promise.all([
    sql`SELECT strategy,monthly_payoff_goal::float FROM debt_plan_settings WHERE workspace_id=${WORKSPACE_ID}`,
    sql`SELECT id,account_name,interest_rate::float,minimum_payment::float,priority_rank,starting_balance::float,current_balance::float,enabled FROM debt_plan_items WHERE workspace_id=${WORKSPACE_ID} ORDER BY enabled DESC,priority_rank NULLS LAST,account_name`
   ]);
   return reply(res,200,{settings:settings[0]||{strategy:"Ranked",monthly_payoff_goal:0},debts});
  }
  const b=req.body||{};
  await sql`INSERT INTO debt_plan_settings(workspace_id,strategy,monthly_payoff_goal,updated_at) VALUES(${WORKSPACE_ID},${b.strategy||"Ranked"},${Number(b.monthly_payoff_goal)||0},now()) ON CONFLICT(workspace_id) DO UPDATE SET strategy=EXCLUDED.strategy,monthly_payoff_goal=EXCLUDED.monthly_payoff_goal,updated_at=now()`;
  reply(res,200,{saved:true});
 }catch(e){reply(res,500,{error:e.message});}
};
