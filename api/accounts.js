const {getSql,WORKSPACE_ID,reply,method}=require("./_lib/db");
module.exports=async(req,res)=>{
 if(!method(req,res,["GET","POST","PUT","DELETE"]))return;
 try{
  const s=getSql();
  if(req.method==="GET"){
   const accounts=await s`SELECT id,name,account_number,institution,account_type,account_class,class_override,current_balance::float,last_balance::float,last_updated,hidden,show_on_dashboard,alert_status FROM accounts WHERE workspace_id=${WORKSPACE_ID} ORDER BY hidden,name`;
   return reply(res,200,{accounts});
  }
  const b=req.body||{};
  if(req.method==="POST"){
   const name=String(b.name||"").trim();
   if(!name)return reply(res,400,{error:"Account name is required"});
   const balance=Number(b.current_balance??0);
   if(!Number.isFinite(balance))return reply(res,400,{error:"Enter a valid starting balance"});
   const rows=await s`INSERT INTO accounts(workspace_id,name,institution,account_type,account_class,current_balance,hidden,show_on_dashboard,sort_order) VALUES(${WORKSPACE_ID},${name},${String(b.institution||"").trim()||null},${String(b.account_type||"").trim()||null},${b.account_class==="Liability"?"Liability":"Asset"},${balance},false,true,COALESCE((SELECT MAX(sort_order)+1 FROM accounts WHERE workspace_id=${WORKSPACE_ID}),0)) ON CONFLICT(workspace_id,name) DO NOTHING RETURNING id`;
   if(!rows.length)return reply(res,409,{error:"An account with that name already exists"});
   return reply(res,201,{saved:true,id:rows[0].id});
  }
  if(req.method==="PUT"){
   if(!b.id||!Number.isFinite(Number(b.current_balance)))return reply(res,400,{error:"Account and valid balance are required"});
   const updated=await s`UPDATE accounts SET current_balance=${Number(b.current_balance)},last_updated=now() WHERE id=${b.id} AND workspace_id=${WORKSPACE_ID} RETURNING id`;
   if(!updated.length)return reply(res,404,{error:"Account not found"});
   return reply(res,200,{saved:true});
  }
  if(req.method==="DELETE"){
   if(!b.id)return reply(res,400,{error:"Account ID is required"});
   const removed=await s`DELETE FROM accounts WHERE id=${b.id} AND workspace_id=${WORKSPACE_ID} RETURNING id`;
   if(!removed.length)return reply(res,404,{error:"Account not found"});
   return reply(res,200,{deleted:true});
  }
 }catch(e){reply(res,500,{error:e.message})}
};