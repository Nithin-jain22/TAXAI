-- TaxAI Prototype — Supabase PostgreSQL Schema (ap-south-1)
-- Run this in Supabase Dashboard -> SQL Editor

create extension if not exists "pgcrypto";

-- 1. Businesses
create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid references auth.users(id) on delete cascade,
  owner_phone text not null,
  business_name text not null,
  gstin text,
  state_code text not null default '29',
  business_type text not null default 'Retail',
  financial_year text not null default 'FY 2026-27',
  invoice_prefix text not null default 'TX-2627-',
  upi_id text,
  opening_cash numeric(14,2) not null default 0,
  opening_bank numeric(14,2) not null default 0,
  created_at timestamptz not null default now()
);

-- 2. Staff Members & RBAC
create table if not exists public.staff_members (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  phone text not null,
  role text not null check (role in ('OWNER', 'BILLING_STAFF', 'CA_AUDITOR')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. Items (Catalog with HSN/SAC, Purchase Price & Selling Price)
create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  category text not null,
  hsn_sac text not null,
  unit text not null default 'PCS',
  gst_rate numeric(5,2) not null default 18,
  purchase_price numeric(14,2) not null,
  selling_price numeric(14,2) not null,
  stock_qty numeric(12,2) not null default 0,
  low_stock_alert numeric(12,2) not null default 5,
  created_at timestamptz not null default now()
);

-- 4. Parties (Customers & Suppliers)
create table if not exists public.parties (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  party_type text not null check (party_type in ('CUSTOMER', 'SUPPLIER', 'BOTH')),
  phone text,
  gstin text,
  state_code text not null default '29',
  balance numeric(14,2) not null default 0, -- positive = receivable, negative = payable
  created_at timestamptz not null default now()
);

-- 5. Sales Invoices (POS)
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  invoice_no text not null,
  invoice_date date not null,
  party_id uuid references public.parties(id),
  party_name text not null,
  party_gstin text,
  party_state_code text not null default '29',
  is_b2b boolean not null default false,
  payment_mode text not null check (payment_mode in ('CASH', 'BANK_UPI', 'CREDIT')),
  taxable_total numeric(14,2) not null,
  cgst_total numeric(14,2) not null default 0,
  sgst_total numeric(14,2) not null default 0,
  igst_total numeric(14,2) not null default 0,
  grand_total numeric(14,2) not null,
  total_cogs numeric(14,2) not null default 0,
  gross_profit numeric(14,2) not null default 0,
  line_items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 6. Purchases & External Business Tax Claims (Pre-Audit)
create table if not exists public.purchases_and_claims (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  vendor_name text not null,
  vendor_gstin text,
  invoice_no text not null,
  invoice_date date not null,
  hsn_sac text,
  description text not null,
  claim_type text not null check (claim_type in (
    'ITC_ELIGIBLE_INPUT',
    'ITC_ELIGIBLE_CAPITAL',
    'ITC_ELIGIBLE_SERVICE',
    'BLOCKED_CREDIT_17_5',
    'ITR_DEDUCTIBLE_ONLY'
  )),
  taxable_value numeric(14,2) not null,
  gst_rate numeric(5,2) not null default 0,
  cgst numeric(14,2) not null default 0,
  sgst numeric(14,2) not null default 0,
  igst numeric(14,2) not null default 0,
  total_amount numeric(14,2) not null,
  payment_mode text not null check (payment_mode in ('CASH', 'BANK_UPI', 'CREDIT')),
  source text not null default 'MANUAL', -- MANUAL | OCR | INVENTORY
  created_at timestamptz not null default now()
);

-- 7. Operating Expenses
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  expense_date date not null,
  category text not null,
  description text not null,
  amount numeric(14,2) not null,
  payment_mode text not null check (payment_mode in ('CASH', 'BANK_UPI')),
  tax_claim_eligible boolean not null default true,
  created_at timestamptz not null default now()
);

-- 8. Cash & Bank Ledger
create table if not exists public.cash_bank_txns (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  txn_date date not null,
  account text not null check (account in ('CASH', 'BANK_UPI')),
  direction text not null check (direction in ('IN', 'OUT')),
  amount numeric(14,2) not null,
  category text not null,
  note text,
  created_at timestamptz not null default now()
);

-- Basic Row Level Security (Owner access)
alter table public.businesses enable row level security;
alter table public.staff_members enable row level security;
alter table public.items enable row level security;
alter table public.parties enable row level security;
alter table public.invoices enable row level security;
alter table public.purchases_and_claims enable row level security;
alter table public.expenses enable row level security;
alter table public.cash_bank_txns enable row level security;

create policy "owner_manage_business" on public.businesses
  for all using (auth.uid() = owner_user_id);

create policy "owner_manage_items" on public.items
  for all using (business_id in (select id from public.businesses where owner_user_id = auth.uid()));

create policy "owner_manage_parties" on public.parties
  for all using (business_id in (select id from public.businesses where owner_user_id = auth.uid()));

create policy "owner_manage_invoices" on public.invoices
  for all using (business_id in (select id from public.businesses where owner_user_id = auth.uid()));

create policy "owner_manage_purchases" on public.purchases_and_claims
  for all using (business_id in (select id from public.businesses where owner_user_id = auth.uid()));

create policy "owner_manage_expenses" on public.expenses
  for all using (business_id in (select id from public.businesses where owner_user_id = auth.uid()));

create policy "owner_manage_cash_bank" on public.cash_bank_txns
  for all using (business_id in (select id from public.businesses where owner_user_id = auth.uid()));

create policy "owner_manage_staff" on public.staff_members
  for all using (business_id in (select id from public.businesses where owner_user_id = auth.uid()));
