const {getSql,WORKSPACE_ID,reply,method}=require("./_lib/db");
function nextDue(v,f){if(!v)return null;const raw=v instanceof Date?v.toISOString().slice(0,10):String(v).slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(raw))return null;const [y,m,d0]=raw.split("-").map(Number);const d=new Date(y,m-1,d0,12);if(d.getFullYear()!==y||d.getMonth()!==m-1||d.getDate()!==d0)return null;const today=new Date();today.setHours(0,0,0,0);f=String(f||"Monthly").toLowerCase();let i=0;while(d<today&&i++<600){if(f.includes("bi"))d.setDate(d.getDate()+14);else if(f.includes("week"))d.setDate(d.getDate()+7);else if(f.includes("year"))d.setFullYear(d.getFullYear()+1);else if(f.includes("quarter"))d.setMonth(d.getMonth()+3);else d.setMonth(d.getMonth()+1)}return Number.isNaN(d.getTime())?null:d.toISOString().slice(0,10)}
function validDate(v){
 if(v===null||v===undefined||v==="")return null;
 const raw=String(v).slice(0,10);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(raw))return undefined;
 const [y,m,d]=raw.split("-").map(Number);
 const dt=new Date(y,m-1,d,12);
 return dt.getFullYear()===y&&dt.getMonth()===m-1&&dt.getDate()===d?raw:undefined;
}
module.exports=async(req,res)=>{
 if(!method(req,res,["GET","POST","PUT","DELETE"]))return;
 try{
  const s=getSql(),b=req.body||{};
  if(req.method==="GET"){
   const rows=await s`SELECT id,first_due_date,frequency,description,estimated_amount::float amount,account_name,category_name FROM bill_rules WHERE workspace_id=${WORKSPACE_ID} AND active=true ORDER BY sort_order NULLS LAST,description`;
   return reply(res,200,{bills:rows.map(x=>({...x,next_due:nextDue(x.first_due_date,x.frequency)})).sort((a,b)=>String(a.next_due||"9999-12-31").localeCompare(String(b.next_due||"9999-12-31")))});
  }
  if(req.method==="POST"||req.method==="PUT"){
   const description=String(b.description||"").trim();
   const amount=Number(b.amount??b.estimated_amount);
   const due=validDate(b.first_due_date);
   if(!description)return reply(res,400,{error:"Bill name is required"});
   if(!Number.isFinite(amount)||amount<0)return reply(res,400,{error:"Enter a valid bill amount"});
   if(due===undefined)return reply(res,400,{error:"Enter a valid due date"});
   const frequency=String(b.frequency||"Monthly").trim();
   if(!["Weekly","Biweekly","Monthly","Quarterly","Yearly"].includes(frequency))return reply(res,400,{error:"Choose a supported frequency"});
   const account=String(b.account_name||"").trim()||null;
   const category=String(b.category_name||"").trim()||null;
   if(req.method==="POST"){
    const rows=await s`INSERT INTO bill_rules(workspace_id,first_due_date,frequency,description,estimated_amount,account_name,category_name,active,sort_order) VALUES(${WORKSPACE_ID},${due},${frequency},${description},${amount},${account},${category},true,COALESCE((SELECT MAX(sort_order)+1 FROM bill_rules WHERE workspace_id=${WORKSPACE_ID}),0)) RETURNING id`;
    return reply(res,201,{saved:true,id:rows[0].id});
   }
   if(!b.id)return reply(res,400,{error:"Bill ID is required"});
   const rows=await s`UPDATE bill_rules SET first_due_date=${due},frequency=${frequency},description=${description},estimated_amount=${amount},account_name=${account},category_name=${category},active=true WHERE id=${b.id} AND workspace_id=${WORKSPACE_ID} RETURNING id`;
   if(!rows.length)return reply(res,404,{error:"Bill not found"});
   return reply(res,200,{saved:true});
  }
  if(req.method==="DELETE"){
   if(!b.id)return reply(res,400,{error:"Bill ID is required"});
   const rows=await s`DELETE FROM bill_rules WHERE id=${b.id} AND workspace_id=${WORKSPACE_ID} RETURNING id`;
   if(!rows.length)return reply(res,404,{error:"Bill not found"});
   return reply(res,200,{deleted:true});
  }
 }catch(e){reply(res,500,{error:e.message})}
};