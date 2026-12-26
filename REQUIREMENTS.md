# NimbusLab Requirement Checklist (Cloud Hackathon 2026 — Problem 1)

## System Parameters (Centralized in `lib/config/systemParameters.ts`)
- [x] Physical hosts: 4
- [x] Physical CPU per host: 16 cores
- [x] Physical RAM per host: 32 GB
- [x] CPU overcommit ratio: 1.5 (24 vCPU per host)
- [x] RAM overcommit: NOT ALLOWED
- [x] Default placement: Best-Fit (switchable to First-Fit)
- [x] CPU billing: ₹3 / vCPU-hour
- [x] RAM billing: ₹0.50 / GB-hour

## Core Modules
- [x] Supabase Auth + Admin/Tenant RBAC + PostgreSQL RLS
- [x] 4-host management dashboard with live DB-derived metrics
- [x] VM creation & validation with exact rejection reasons
- [x] Separate testable Best-Fit & First-Fit allocation engine
- [x] Lifecycle (`Running` / `Stopped` / `Terminated`) + Stop releases resources + Restart re-checks/auto-migrates
- [x] Admin-only live migration with `FOR UPDATE` transactional safety
- [x] Authoritative `vm_events` audit log
- [x] Event-based metering & billing (no double counting, zero drift)

## REST API
- [x] `GET /health`
- [x] `GET /api/hosts`
- [x] `POST /api/vms`
- [x] `PATCH /api/vms/:id`
- [x] `GET /api/tenants/:id/bill`

## Bonus Features
- [x] Bonus 1: Host Consolidation (FFD bin-packing + energy saved)
- [x] Bonus 2: Utilization Heatmap Over Time (`utilization_snapshots`)

## Submission Items (To Complete by Project Owner)
- [ ] Create Supabase project & run migrations `001` and `002`
- [ ] Configure `.env` and Vercel environment variables
- [ ] Create public GitHub repo and push commits from your own account
- [ ] Deploy on Vercel Hobby and verify `GET /health`
- [ ] Record 2–3 minute demo video and submit form
