const { getSql, WORKSPACE_ID, reply, method } = require("./_lib/db");
module.exports=async(req,res)=>{
 if(!method(req,res,["GET","PUT"]))return;
 try{
  const sql=getSql();
  if(req.method==="GET"){
   const rows=await sql`SELECT settings FROM app_settings WHERE workspace_id=${WORKSPACE_ID}`;
   return reply(res,200,{settings:rows[0]?.settings||{}});
  }
  const settings=req.body?.settings||{};
  await sql`INSERT INTO app_settings(workspace_id,settings,updated_at) VALUES(${WORKSPACE_ID},${JSON.stringify(settings)}::jsonb,now()) ON CONFLICT(workspace_id) DO UPDATE SET settings=app_settings.settings||EXCLUDED.settings,updated_at=now()`;
  reply(res,200,{saved:true});
 }catch(e){reply(res,500,{error:e.message});}
};
