# NImbus-Sudiksha-project

# Nimbus//Lab

Multi-tenant mini-IaaS cloud management console built for **Fundamental Cloud Computing (25VA302) — Cloud Hackathon 2026 (Problem 1)**.

![NimbusLab Sign-In & Cluster Topology](docs/screenshots/01-signin-topology.png)

---

## 1. Project Overview
- **Project Name:** NimbusLab (`NIMBUS//LAB`)
- **Student Name:** `<FULL_NAME>`
- **University Roll Number:** `<ROLL_NUMBER>`
- **Problem Chosen:** Problem 1 — NimbusLab (Mini-IaaS Console)
- **Summary:** Multi-tenant mini-IaaS console simulating VM placement, lifecycle, live migration, and event-based billing.

---

## 2. System Parameters
All system parameters are defined in one centralized configuration file: [`lib/config/systemParameters.ts`](lib/config/systemParameters.ts). Both backend modules and React views import from this single source of truth.

| Parameter | Official Value | Config Key |
| :--- | :--- | :--- |
| Physical hosts | `4` (`host-1`..`host-4`, named `nimbus-node-01`..`nimbus-node-04`) | `SYSTEM_PARAMETERS.PHYSICAL_HOST_COUNT` |
| Physical CPU per host | `16` physical cores | `SYSTEM_PARAMETERS.PHYSICAL_CPU_PER_HOST` |
| Physical RAM per host | `32` GB | `SYSTEM_PARAMETERS.PHYSICAL_RAM_GB_PER_HOST` |
| CPU overcommit ratio | `1.5` (`24` vCPU capacity per host, `96` vCPU pool) | `SYSTEM_PARAMETERS.CPU_OVERCOMMIT_RATIO` / `VIRTUAL_CPU_PER_HOST` |
| RAM overcommit | `NOT ALLOWED` (`32` GB strict cap per host, `128` GB pool) | `SYSTEM_PARAMETERS.ALLOW_RAM_OVERCOMMIT` |
| Default placement | `Best-Fit` (admin can switch live to `First-Fit`) | `SYSTEM_PARAMETERS.DEFAULT_ALLOCATION_POLICY` |
| CPU billing rate | `₹3` per vCPU-hour | `SYSTEM_PARAMETERS.BILLING.CPU_RATE_PER_VCPU_HOUR` |
| RAM billing rate | `₹0.50` per GB-hour | `SYSTEM_PARAMETERS.BILLING.RAM_RATE_PER_GB_HOUR` |
| OS image catalogue | Ubuntu 24.04 LTS, Debian 12 Bookworm, Windows Server 2022 Datacenter, CentOS Stream 9 | `SYSTEM_PARAMETERS.OS_IMAGES` |

---

## 3. Technical Architecture

![NimbusLab System Architecture](docs/architecture.png)

| Layer | Technology | Hosting Platform | Service Model | Why Chosen |
| :--- | :--- | :--- | :--- | :--- |
| **Frontend (UI)** | React 18, TypeScript, Vite, Tailwind CSS, Recharts, Lucide React | **Vercel Hobby** (Global Edge CDN) | **PaaS** (Static Edge Hosting) | Fast SPA delivery, zero server management, automatic GitHub deployments. |
| **Backend (API)** | Node.js, TypeScript REST API | **Vercel Serverless Functions** | **FaaS / PaaS** (Serverless Compute) | Stateless per-request scaling, zero idle cost, clean `/api/*` and `/health` routing. |
| **Database & Auth** | PostgreSQL 17, Supabase Auth, Row Level Security (RLS) | **Supabase Free** | **BaaS / DBaaS** (Managed Postgres & Auth) | Persistent storage across cold starts and redeploys, DB-level tenant isolation, and `FOR UPDATE` transactional RPCs. |
| **Source Control** | Git & GitHub | **GitHub Free** (Public Repo) | **SaaS** | Version control, commit hash verification via `/health`, and CI/CD integration with Vercel. |

### UI & Design System
- **Visual Language:** Dark carbon-slate blueprint (`#090b0f` canvas, `#10141c` elevated panels, `#2dd4bf` electric teal accent, `#38bdf8` sky secondary for RAM metrics, `4px` technical corners, dot-grid backdrop).
- **Typography:** `Space Grotesk` for interface headings/prose and `IBM Plex Mono` for tabular metrics, host IDs, and badges.
- **Console Layout:** Fixed left navigation rail (`236px` on desktop, slide-over drawer on mobile) grouped into *Infrastructure* (`Overview`, `Compute VMs`, `Physical Hosts`, `Tenants`), *FinOps & Audit* (`Billing`, `Event Log`), and *System* (`Settings`), paired with a sticky breadcrumb bar.
- **Sign-In Preview & Demo Logins:** Reversed split hero displaying a 4-node cluster topology schematic next to the Operator Console form. The `Demo Logins` popover sits strictly in the Sign-In navbar (never inside the signed-in console header).

### UI Preview

| Cluster Topology & Sign-In | Sandbox Demo Logins Popover | Operator Sign-In Form |
| :---: | :---: | :---: |
| ![Cluster Topology](docs/screenshots/01-signin-topology.png) | ![Demo Logins](docs/screenshots/02-demo-logins.png) | ![Sign-In Form](docs/screenshots/03-signin-form.png) |

*(Add your own live dashboard screenshots here after connecting Supabase and deploying to Vercel.)*

### Key Engineering Principles
- **Centralized Placement & Lifecycle Logic:** Scheduling lives in [`lib/allocation/allocator.ts`](lib/allocation/allocator.ts) (`Best-Fit` and `First-Fit`), consolidation bin packing in [`lib/allocation/consolidation.ts`](lib/allocation/consolidation.ts), lifecycle rules in [`lib/lifecycle/lifecycle.ts`](lib/lifecycle/lifecycle.ts), and billing math in [`lib/billing/billing.ts`](lib/billing/billing.ts) — never inside React components.
- **Zero Direct Browser Writes:** `supabase/migrations/002_hardening_and_bonus.sql` revokes direct `INSERT`, `UPDATE`, `DELETE`, and `TRUNCATE` privileges from `anon` and `authenticated` roles. Every state change goes through an authenticated serverless endpoint into a row-locked (`SELECT ... FOR UPDATE`) PL/pgSQL RPC.
- **Event-Interval Billing:** Invoices are derived strictly from immutable `vm_events` `Running` intervals (never creation timestamps). Raw milliseconds are summed per VM before rounding once to 2 decimals so `total === round2(cpu + ram)` with zero drift.
- **Bonus Features Included:**
  - **Host Consolidation (Bonus 1):** First-Fit Decreasing bin packing packs Running VMs onto fewer nodes, powers off empty hosts (`host-1` remains online if all VMs are idle), and calculates estimated Watts / kWh saved.
  - **Utilization Heatmap Over Time (Bonus 2):** Persists cluster snapshots into `utilization_snapshots` on allocation, lifecycle, migration, and consolidation events.

---

## 4. Proof of Zero Cost
- **Vercel Hobby:** Free tier for personal/non-commercial projects (static SPA CDN + serverless functions).
- **Supabase Free:** Free tier managed PostgreSQL database (500 MB) and Auth.
- **GitHub Free:** Free public repository hosting.
- **Confirmation:** No credit or debit card is required, and no paid plans or trials are used.

---

## 5. Scaling to 800 Users
If 800 students access NimbusLab simultaneously:
1. Static frontend assets are served directly from Vercel's global edge CDN with minimal origin pressure.
2. API requests run inside stateless Vercel Serverless Functions that scale horizontally per request.
3. **What fails first:** Direct PostgreSQL connection caps on Supabase Free and row-lock contention on the 4 `hosts` rows during simultaneous `rpc_allocate_vm` (`SELECT ... FOR UPDATE`) bursts.
4. **How elasticity helps:** Routing DB connections through Supabase's pooler (Supavisor/PgBouncer in transaction mode), keeping RPC transactions concise, paginating `vm_events` fetches in 1,000-row batches, and maintaining indexes on `(tenant_id)`, `(host_id, state)`, and `(vm_id, occurred_at)` keeps latency predictable. *(Note: 800-user load testing was not executed; this is an architectural analysis.)*

---

## 6. Setup and API

### Prerequisites
- Node.js 20+ and npm
- A free [Supabase](https://supabase.com) project
- A free [Vercel](https://vercel.com) account (for deployment)

### Environment Variables (`.env.example`)
Copy `.env.example` to `.env` locally (never commit `.env` or real keys):

| Variable | Scope | Where to Find It |
| :--- | :--- | :--- |
| `VITE_SUPABASE_URL` | Client | Supabase → Project Settings → API → **Project URL** |
| `VITE_SUPABASE_ANON_KEY` | Client | Supabase → Project Settings → API → **anon / public** key |
| `VITE_DEMO_ADMIN_PASSWORD` | Client (optional) | Password for Sign-In `Demo Logins` Admin autofill |
| `VITE_DEMO_TENANT_PASSWORD` | Client (optional) | Password for Sign-In `Demo Logins` Tenant autofill |
| `SUPABASE_URL` | Server-only | Same **Project URL** |
| `SUPABASE_ANON_KEY` | Server-only | Same **anon / public** key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only | Supabase → Project Settings → API → **service_role** key *(never prefix with `VITE_`)* |
| `ROLL_NUMBER` | Server-only | Your university roll number |
| `PROBLEM_NUMBER` | Server-only | `1` |
| `GIT_COMMIT_SHA` | Server-only | Short commit hash (`git rev-parse --short HEAD`) |

### Database Setup (Supabase SQL Editor)
Run both migrations in order:
1. [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql) — Creates tables, indexes, seeded 4 physical hosts, default `Best-Fit` setting, RLS policies, and `FOR UPDATE` RPCs.
2. [`supabase/migrations/002_hardening_and_bonus.sql`](supabase/migrations/002_hardening_and_bonus.sql) — Revokes direct client writes, adds `utilization_snapshots`, and adds `rpc_set_host_power` & `rpc_consolidate_hosts`.

Then create your sandbox accounts in **Supabase Authentication → Users** (`admin@nimbuslab.local`, `tenant-a@nimbuslab.local`, `tenant-b@nimbuslab.local`) and insert matching rows into `public.profiles` (`role`: `'admin'` or `'tenant'`).

### Local Run & Tests
```bash
npm install
cp .env.example .env   # fill in your values
npm test               # runs 17 Vitest cases (14 mandatory + 3 bonus/precision)
npm run typecheck      # tsc --noEmit
npm run build          # production bundle in dist/
npm run dev            # starts local frontend + API middleware
```

### Vercel Deployment
1. Push the project to your own public GitHub repository (verify `.env` and `.env.local` are ignored).
2. Import the repository in **Vercel Hobby**.
3. Add all variables from `.env.example` under **Project Settings → Environment Variables** (Production & Preview).
4. Set `GIT_COMMIT_SHA` to `git rev-parse --short HEAD` and redeploy so `GET /health` matches your latest commit.
5. Verify live:
   - `GET https://<your-app>.vercel.app/health` returns `200` with `{ "roll_no", "problem": 1, "commit" }`.
   - Direct browser PostgREST writes fail (`403`), and Tenant A cannot call admin endpoints (`403`) or view Tenant B's VMs/bills.

### REST API Endpoints
| Method & Path | Auth | Description |
| :--- | :--- | :--- |
| `GET /health` | Public | Returns `{ "roll_no": "...", "problem": 1, "commit": "..." }`. |
| `GET /api/me` | Bearer JWT | Returns authenticated profile (`role`, `tenant_id`) and tenant info. |
| `GET /api/hosts` | Bearer JWT | Returns all 4 physical hosts with live CPU/RAM usage, VM counts, utilization %, and active policy. |
| `POST /api/hosts/consolidate` | Admin JWT | Bonus 1: FFD bin-packing consolidation moving Running VMs onto fewer hosts, powering off empty nodes, and reporting Watts/kWh saved. |
| `PATCH /api/hosts/power` | Admin JWT | Powers an empty host `Powered Off` or brings a host back `Online`. |
| `GET /api/hosts/snapshots` | Bearer JWT | Bonus 2: Returns persisted `utilization_snapshots` rows for the heatmap. |
| `GET /api/vms` | Bearer JWT | Lists VMs (RLS-scoped: tenants see only their own; admin sees all). |
| `POST /api/vms` | Bearer JWT | Validates input, places VM via `Best-Fit` or `First-Fit` in a `FOR UPDATE` transaction, logs `VM_CREATED`, or rejects with exact reason. |
| `PATCH /api/vms/:id` | Bearer JWT | Supports `start`, `stop`, `restart`, `terminate`, and admin-only `migrate` (`targetHostId`). |
| `GET /api/tenants` | Bearer JWT | Lists tenants (admin sees all; tenant sees own). |
| `POST /api/tenants` | Admin JWT | Creates a new tenant workspace. |
| `GET /api/tenants/:id/bill` | Bearer JWT | Computes event-based bill (`₹3/vCPU-hr`, `₹0.50/GB-hr`) across `Running` intervals only. |
| `GET /api/events` | Bearer JWT | Returns persistent `vm_events` audit log (RLS-scoped). |
| `GET /api/settings` & `PATCH /api/settings` | Bearer / Admin | Reads or switches active placement policy (`Best-Fit` / `First-Fit`). |

### Unit Test Suite (`tests/nimbuslab.test.ts` — 17 Cases)
Covers all 14 mandatory test cases (valid VM creation, CPU/RAM rejection, Best-Fit/First-Fit, stop releases resources, restart re-check/auto-migrate, migration success/failure, tenant isolation, zero billing while stopped, separate intervals on restart, official rates, concurrent allocation safety) plus 3 bonus/precision cases (FFD consolidation energy savings, keeping `host-1` online when idle, exact millisecond summing with zero drift).

---

## 7. Important Links
- **Live Demo (Frontend):** `<DEPLOYED_FRONTEND_URL>`
- **Health Endpoint:** `<DEPLOYED_FRONTEND_URL>/health`
- **Public GitHub Repository:** `<PUBLIC_GITHUB_REPO_URL>`
- **Architecture Diagram:** [`docs/architecture.png`](docs/architecture.png)
- **Demo Video (2–3 min):** `<DEMO_VIDEO_URL>`

---

## 8. Declaration
I declare that this project is my own individual work completed for Fundamental Cloud Computing (25VA302) — Cloud Hackathon 2026, and I can explain every file, formula, and architectural decision during the viva.

**AI Tools Used:** `<LIST_AI_TOOLS_USED_OR_NONE>`
