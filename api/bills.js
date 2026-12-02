const { getSql, WORKSPACE_ID, reply, method } = require("./_lib/db");
function nextDue(first,frequency){
  if(!first)return null;
  const d=new Date(first+"T12:00:00"); const today=new Date(); today.setHours(0,0,0,0);
  const f=String(frequency||"Monthly").toLowerCase();
  let guard=0;
  while(d<today&&guard++<600){
    if(f.includes("week"))d.setDate(d.getDate()+7);
    else if(f.includes("bi"))d.setDate(d.getDate()+14);
    else if(f.includes("year"))d.setFullYear(d.getFullYear()+1);
    else if(f.includes("quarter"))d.setMonth(d.getMonth()+3);
    else d.setMonth(d.getMonth()+1);
  }
  return d.toISOString().slice(0,10);
}
module.exports=async(req,res)=>{
 if(!method(req,res,["GET"]))return;
 try{
  const sql=getSql(); const rows=await sql`SELECT id,first_due_date,frequency,description,estimated_amount::float AS amount,account_name,category_name,active FROM bill_rules WHERE workspace_id=${WORKSPACE_ID} AND active=true ORDER BY sort_order NULLS LAST,description`;
  const bills=rows.map(x=>({...x,next_due:nextDue(x.first_due_date,x.frequency)})).sort((a,b)=>String(a.next_due).localeCompare(String(b.next_due)));
  reply(res,200,{bills});
 }catch(e){reply(res,500,{error:e.message});}
};
