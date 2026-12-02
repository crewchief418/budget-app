const { getSql, WORKSPACE_ID, reply, method } = require("./_lib/db");
module.exports = async (req, res) => {
  if (!method(req, res, ["GET"])) return;
  try {
    const sql = getSql();
    const [accountRows, recent, budgetRows, totals, bills] = await Promise.all([
      sql`SELECT id,name,account_type,account_class,current_balance,show_on_dashboard FROM accounts WHERE workspace_id=${WORKSPACE_ID} AND hidden=false ORDER BY show_on_dashboard DESC,name`,
      sql`SELECT transaction_date,description,category_name,amount,account_name FROM transactions WHERE workspace_id=${WORKSPACE_ID} ORDER BY transaction_date DESC,created_at DESC LIMIT 8`,
      sql`SELECT c.name,c.group_name,c.category_type,COALESCE(b.amount,0)::float AS budget,COALESCE(SUM(CASE WHEN t.amount < 0 THEN -t.amount ELSE t.amount END),0)::float AS actual FROM categories c LEFT JOIN category_budgets b ON b.category_id=c.id AND b.month_start=date_trunc('month',CURRENT_DATE)::date LEFT JOIN transactions t ON t.category_id=c.id AND t.workspace_id=c.workspace_id AND t.transaction_date>=date_trunc('month',CURRENT_DATE)::date AND t.transaction_date<(date_trunc('month',CURRENT_DATE)+interval '1 month')::date WHERE c.workspace_id=${WORKSPACE_ID} AND c.category_type='Expense' AND c.hide_from_reports=false GROUP BY c.id,b.amount ORDER BY actual DESC,c.name`,
      sql`SELECT COALESCE(SUM(CASE WHEN account_class='Asset' THEN current_balance ELSE 0 END),0)::float AS assets,COALESCE(SUM(CASE WHEN account_class='Liability' THEN current_balance ELSE 0 END),0)::float AS liabilities FROM accounts WHERE workspace_id=${WORKSPACE_ID} AND hidden=false`,
      sql`SELECT description,estimated_amount::float AS amount,first_due_date,frequency FROM bill_rules WHERE workspace_id=${WORKSPACE_ID} AND active=true ORDER BY sort_order NULLS LAST,description LIMIT 8`
    ]);
    const [flow] = await sql`SELECT COALESCE(SUM(CASE WHEN amount>0 THEN amount ELSE 0 END),0)::float AS income,COALESCE(SUM(CASE WHEN amount<0 THEN -amount ELSE 0 END),0)::float AS spending FROM transactions WHERE workspace_id=${WORKSPACE_ID} AND transaction_date>=date_trunc('month',CURRENT_DATE)::date AND transaction_date<(date_trunc('month',CURRENT_DATE)+interval '1 month')::date`;
    reply(res,200,{accounts:accountRows,recent,budgets:budgetRows,netWorth:{assets:totals[0].assets,liabilities:totals[0].liabilities,netWorth:totals[0].assets-totals[0].liabilities},month:{income:flow.income,spending:flow.spending,cashFlow:flow.income-flow.spending},bills});
  } catch(error) { reply(res,500,{error:error.message}); }
};
