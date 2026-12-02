const { getSql, WORKSPACE_ID, reply, method } = require("./_lib/db");
module.exports=async(req,res)=>{
 if(!method(req,res,["GET","POST"]))return;
 try{
  const sql=getSql();
  if(req.method==="GET"){
   const goals=await sql`SELECT id,name,target_amount::float,current_saved::float,icon,funding_account,is_primary,active FROM savings_goals WHERE workspace_id=${WORKSPACE_ID} AND active=true ORDER BY is_primary DESC,sort_order NULLS LAST,name`;
   return reply(res,200,{goals});
  }
  const b=req.body||{};
  if(!b.name)return reply(res,400,{error:"Goal name is required"});
  const rows=await sql`INSERT INTO savings_goals(workspace_id,name,target_amount,current_saved,icon,funding_account) VALUES(${WORKSPACE_ID},${b.name},${Number(b.target_amount)||0},${Number(b.current_saved)||0},${b.icon||null},${b.funding_account||null}) RETURNING id`;
  reply(res,201,{id:rows[0].id});
 }catch(e){reply(res,500,{error:e.message});}
};
