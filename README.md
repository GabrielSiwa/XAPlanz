# Event Ops Planner (MVP)

Map-based planning tool for events to plan **where to place people/assets**, draw **zones/routes**, and produce **shareable/exportable** plans for stakeholders (XA Security + Parking).

## What This App Does

- Open a real-world map at a site/venue
- Draw:
  - Zones (restricted, staff-only, parking, staging)
  - Routes (pedestrian flow, shuttle, emergency access)
- Place assets/people:
  - People, posts, gates, cones, barricades, entrances/exits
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

- Frontend: **Vercel** or **Netlify** (FUTURE UPDATES) 
- Backend: **Supabase** hosted


## Non-Goals (do not build yet)

- Real-time collaboration
- Incident reporting/ticketing
- Payroll/invoicing
- Inventory procurement
- GPS tracking

---
