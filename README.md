# Event Ops Planner (MVP)

Map-based planning tool for events to plan **where to place people/assets**, draw **zones/routes**, and produce **shareable/exportable** plans for stakeholders (XA Security + Parking).

This is **not** an ERP. It’s a planning + briefing tool.

## What This App Does

- Open a real-world map at a site/venue
- Draw:
  - Zones (restricted, staff-only, parking, staging)
  - Routes (pedestrian flow, shuttle, emergency access)
- Place assets/people:
  - Guards, supervisors, posts, gates, cones, barricades, cameras, entrances/exits
- Label and annotate
- Save versions
- Share a read-only link
- Export PNG/PDF for briefings

---

## Tech Stack

### Frontend

- **Vue 3** + **Vite** + **TypeScript**
- **Tailwind CSS**
- **Pinia** (state)
- **Leaflet** (map)
- **Leaflet-Geoman** (draw/edit polygons, polylines, markers)

### Backend (easy mode)

- **Supabase**
  - Auth (email/password)
  - Postgres DB (sites, plans, share links)
  - Storage (exports, optional floorplans later)
  - RLS (access control)

### Data Strategy

- Store each plan as a **JSONB** document:
  - markers (people/assets)
  - polygons (zones)
  - polylines (routes)
  - labels/notes
- Use relational tables only for: users, sites, share links, plan versions.

### Hosting

- Frontend: **Vercel** or **Netlify**
- Backend: **Supabase** hosted

---

## Milestones (build in order)

### Milestone 0: Setup (Day 1)

- [ ] Create repo + base structure
- [ ] Vue 3 + Vite + TS + Tailwind
- [ ] Supabase project + env vars
- [ ] Basic layout (navbar, pages)

**Deliverable:** App runs locally and connects to Supabase.

---

### Milestone 1: Plan Editor (Week 1)

- [ ] Map view + site search/center
- [ ] Drawing tools (Leaflet-Geoman)
  - [ ] markers: place + drag
  - [ ] polylines: routes
  - [ ] polygons: zones
- [ ] Properties panel for selected item:
  - type, label, notes
- [ ] Save/load plan JSON to Supabase

**Deliverable:** Create and save a plan at a site.

---

### Milestone 2: People/Asset Placement System (Week 2)

- [ ] Icon/type library (guards, cones, gates, etc.)
- [ ] Custom fields per type (minimal):
  - Guard: name/call-sign, role, shift
  - Gate: status, notes
  - Zone: category, notes
- [ ] Duplicate/copy tools (place many posts fast)
- [ ] Layers toggle (zones/routes/people)

**Deliverable:** It’s fast to plan staffing and assets.

---

### Milestone 3: Sharing (Week 2–3)

- [ ] Generate share link token for a plan
- [ ] Read-only viewer page (no edit tools)
- [ ] Optional later: password/expiry

**Deliverable:** Stakeholders can view without logging in.

---

### Milestone 4: Export (Week 3)

- [ ] Export PNG of map + overlays
- [ ] Export PDF (optional after PNG)
  - cover page: site/title/date/version
  - plan image(s)

**Deliverable:** Printable briefing pack.

---

### Milestone 5: Versioning + Roles (Week 4)

- [ ] Plan version increments on save
- [ ] Roles: Admin/Editor/Viewer
- [ ] Audit fields: updated_by, updated_at

**Deliverable:** Realistic for client usage.

---

## Repo Structure

```text
event-ops-planner/
  apps/
    web/
      src/
        components/
        pages/
        lib/
        stores/
        assets/icons/
      public/
      vite.config.ts
      package.json
  supabase/
    migrations/
    policies.sql
    seed.sql
  docs/
    demo-script.md
    screenshots/
  .env.example
  README.md
```

---

## Database Tables (Supabase)

### sites

- id (uuid)
- name (text)
- center_lat (numeric)
- center_lng (numeric)
- zoom (int)
- created_by (uuid)
- created_at (timestamp)

### plans

- id (uuid)
- site_id (uuid)
- title (text)
- plan_json (jsonb) // markers, polygons, polylines
- version (int default 1)
- updated_by (uuid)
- updated_at (timestamp)

### share_links

- id (uuid)
- plan_id (uuid)
- token (text unique)
- is_active (boolean default true)
- expires_at (timestamp nullable)
- created_by (uuid)
- created_at (timestamp)

---

## Assets You Need (MVP)

Create your own SVG icons:

- guard, supervisor, post
- gate, barricade, cone
- camera, first aid
- entrance, exit
- parking

Demo data:

- 1–2 real sites (or generic)
- 2 saved plans for instant demo

---

## Non-Goals (do not build yet)

- Real-time collaboration
- Incident reporting/ticketing
- Payroll/invoicing
- Inventory procurement
- GPS tracking

---

## Getting Started

### Prereqs

- Node 18+
- Supabase project

### Install

```bash
cd apps/web
npm install
```

### Configure env

Create `apps/web/.env` from `.env.example`:

```env
VITE_SUPABASE_URL="https://YOUR_PROJECT.supabase.co"
VITE_SUPABASE_ANON_KEY="YOUR_ANON_KEY"
VITE_APP_NAME="Event Ops Planner"
VITE_SHARE_BASE_URL="http://localhost:5173"
```

### Run

```bash
npm run dev
```

---

## Demo Script (3 minutes)

1. Open site on map
2. Place posts/guards at entrances
3. Draw restricted zone + pedestrian route
4. Save version
5. Share link
6. Export PNG
