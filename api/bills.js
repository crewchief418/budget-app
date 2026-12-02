const {getSql,WORKSPACE_ID,reply,method}=require("./_lib/db");
function nextDue(v,f){
 if(!v)return null;
 const raw=String(v).slice(0,10);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(raw))return null;
 const [y,m,d0]=raw.split("-").map(Number);
 const d=new Date(y,m-1,d0,12,0,0,0);
 if(d.getFullYear()!==y||d.getMonth()!==m-1||d.getDate()!==d0)return null;
 const t=new Date();t.setHours(0,0,0,0);
 f=String(f||"Monthly").toLowerCase();let i=0;
 while(d<t&&i++<600){
  if(f.includes("week"))d.setDate(d.getDate()+7);
  else if(f.includes("bi"))d.setDate(d.getDate()+14);
  else if(f.includes("year"))d.setFullYear(d.getFullYear()+1);
  else if(f.includes("quarter"))d.setMonth(d.getMonth()+3);
  else d.setMonth(d.getMonth()+1);
 }
 return Number.isNaN(d.getTime())?null:d.toISOString().slice(0,10);
}
module.exports=async(req,res)=>{
 if(!method(req,res,["GET"]))return;
 try{
  const rows=await getSql()`SELECT id,first_due_date,frequency,description,estimated_amount::float amount,account_name,category_name FROM bill_rules WHERE workspace_id=${WORKSPACE_ID} AND active=true ORDER BY sort_order NULLS LAST,description`;
  reply(res,200,{bills:rows.map(x=>({...x,next_due:nextDue(x.first_due_date,x.frequency)})).sort((a,b)=>String(a.next_due||"9999-12-31").localeCompare(String(b.next_due||"9999-12-31")))});
 }catch(e){reply(res,500,{error:e.message})}
};