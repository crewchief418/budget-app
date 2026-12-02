# Moran Budget

Private, mobile-friendly budget app using Vercel serverless API routes and Neon Postgres.

## Current migration approach
- The original Google Apps Script files (`backend` and the former `index.html`) are retained in Git history and on the main branch while the replacement is built on `migration-foundation`.
- `migrations/001_initial_schema.sql` is the initial relational schema.
- The app uses a single default workspace today; all business tables are workspace-scoped so multi-user workspaces can be added without reshaping the data.
- Workbook import is designed to run in browser-side batches. The original workbook is not committed to GitHub.

## Environment
Configure `DATABASE_URL` in Vercel for Production, Preview, and Development. Use the Neon pooled connection string for application traffic. Keep credentials out of source control.

## Deploy
Vercel is linked to `crewchief418/budget-app`. Pushing to `main` deploys production; pushes to `migration-foundation` create a preview deployment.

## Workbook mapping
- Accounts -> `accounts`
- Categories + month columns -> `categories`, `category_budgets`
- Transactions -> `transactions`
- AutoCat -> `auto_cat_rules`
- Bill Payment Tracker setup rows -> `bill_rules`
- Debt Payoff Planner -> `debt_plan_settings`, `debt_plan_items`
- Savings Goals -> `savings_goals`
- Balance History / Net Worth History -> corresponding history tables
- Insights, Spending Trends, Monthly Budget, Yearly Budget, Weekly Analysis, Weekly Trends, Category Tracker, Categories By Month, Budget Calendar and Net Worth Snapshot are report/calculation surfaces rebuilt from normalized source records rather than copied as static sheets.
