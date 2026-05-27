-- ============================================
-- R.L. SOHOL GENERAL CONTRACTOR, INC.
-- Field Report App — Supabase Database Schema
-- Run this entire file in your Supabase SQL Editor
-- ============================================

-- PROJECTS table
create table if not exists projects (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  location text,
  status text default 'Active',
  phase text,
  progress integer default 0,
  created_at timestamp with time zone default now()
);

-- USERS table (extends Supabase auth)
create table if not exists profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text not null,
  role text not null,
  created_at timestamp with time zone default now()
);

-- DAILY REPORTS table
create table if not exists daily_reports (
  id uuid default gen_random_uuid() primary key,
  project_id uuid references projects(id) on delete cascade,
  superintendent_id uuid references profiles(id),
  superintendent_name text,
  date date not null,
  weather text,
  site_condition text,
  temp_high integer,
  temp_low integer,
  crew_count integer,
  subcontractors text,
  work_completed text not null,
  materials_delivered text,
  delays_issues text,
  safety_incident text default 'None',
  safety_notes text,
  general_notes text,
  submitted_at timestamp with time zone default now()
);

-- Seed initial project
insert into projects (name, location, status, phase, progress)
values ('GAVC Renovations 2026', 'Plainfield, IL', 'Active', 'Renovation', 34)
on conflict do nothing;

-- Row level security (keeps data safe)
alter table projects enable row level security;
alter table profiles enable row level security;
alter table daily_reports enable row level security;

-- Policies: authenticated users can read/write
create policy "Authenticated users can view projects" on projects
  for select using (auth.role() = 'authenticated');

create policy "Authenticated users can view reports" on daily_reports
  for select using (auth.role() = 'authenticated');

create policy "Authenticated users can insert reports" on daily_reports
  for insert with check (auth.role() = 'authenticated');

create policy "Users can view all profiles" on profiles
  for select using (auth.role() = 'authenticated');

create policy "Users can insert own profile" on profiles
  for insert with check (auth.uid() = id);

-- ============================================
-- ADD PHOTOS COLUMN TO DAILY REPORTS
-- Run this in Supabase SQL Editor if already set up
-- ============================================
alter table daily_reports add column if not exists photos text;

-- ============================================
-- STORAGE BUCKET FOR REPORT PHOTOS
-- ============================================
insert into storage.buckets (id, name, public)
values ('report-photos', 'report-photos', true)
on conflict do nothing;

create policy "Authenticated users can upload photos" on storage.objects
  for insert with check (auth.role() = 'authenticated' and bucket_id = 'report-photos');

create policy "Anyone can view report photos" on storage.objects
  for select using (bucket_id = 'report-photos');

-- ADD COMPLETED COLUMN (run in Supabase SQL Editor)
alter table daily_reports add column if not exists completed boolean default false;
alter table daily_reports add column if not exists photos text;

-- UPDATE POLICY to allow updates
create policy "Authenticated users can update reports" on daily_reports
  for update using (auth.role() = 'authenticated');
