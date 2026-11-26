# TaxAI — Billing to Pre-Auditing Prototype (₹0/mo Stack)

Full-featured Indian MSME POS Billing, Accounting, Profit Tracking, and Pre-Audit SaaS prototype built with Next.js (App Router, strict TypeScript), Tailwind CSS, Decimal.js, Supabase, SheetJS (`xlsx`), and Gemini Free Tier OCR.

## Quick Start in VS Code

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.
- **Works immediately without API keys** (Demo OTP is `123456`, data persists in `localStorage`).
- **Add Supabase + Gemini keys** in `.env.local` anytime to enable cloud Postgres + live AI Bill OCR.

## Database Setup (Supabase Free Tier)
1. Create a free project in **Mumbai (`ap-south-1`)** at https://supabase.com.
2. Open **SQL Editor** and run `supabase/schema.sql`.
3. Copy Project URL & Anon Key into `.env.local`.
# TAXAI
