# Social Media Content Planner

A NestJS + Nuxt 3 application for scheduling and tracking social media content for multiple real estate agents.

## Features

- **Weekly Schedule Grid** — Visual grid of weeks × agents with color-coded assignment cells
- **Content Library** — Manage reusable content pieces (name, location, month)
- **Agent Management** — Track agents and their service locations
- **Excel Import/Export** — Import and export schedules in the original spreadsheet format
- **Status Tracking** — Posted, Downloaded, Planned, Unplanned, Not Assigned

## Color Guide

| Background | Meaning |
|---|---|
| Gray | Past week |
| Light Yellow | Current week |
| Light Blue | Future week |

| Cell Color | Content Status |
|---|---|
| Green | Posted |
| Blue | Downloaded |
| Yellow | Planned |
| Red | Unplanned |
| Gray | Not Assigned |

## Project Structure

```
probable-invention/
├── backend/        # NestJS REST API (port 3001)
│   └── src/
│       ├── agents/         # Agent entity + CRUD
│       ├── content/        # ContentPiece entity + CRUD
│       ├── schedule/       # WeeklyAssignment entity + grid API
│       └── excel/          # Excel import/export
└── frontend/       # Nuxt 3 SPA (port 3000)
    └── app/
        ├── pages/
        │   ├── index.vue           # Schedule grid
        │   ├── agents/index.vue    # Agent management
        │   └── content/index.vue   # Content library
        ├── components/AppNav.vue
        └── composables/useApi.ts
```

## Getting Started

### Prerequisites

- Node.js 18+
- npm

### Backend Setup

```bash
cd backend
npm install
npm run start:dev   # runs on http://localhost:3001
```

### Frontend Setup

```bash
cd frontend
npm install
npm run dev         # runs on http://localhost:3000
```

## API Endpoints

| Method | Path | Description |
|---|---|---|
| GET/POST/PATCH/DELETE | `/api/agents` | Agent CRUD |
| GET/POST/PATCH/DELETE | `/api/content` | Content piece CRUD (`?month=April`) |
| GET/POST/PATCH/DELETE | `/api/schedule` | Weekly assignments (`?month=April`) |
| POST | `/api/schedule/upsert` | Create or update a single assignment |
| GET | `/api/schedule/usage/:month` | Content usage counts for a month |
| GET | `/api/excel/export?month=April` | Download Excel schedule |
| POST | `/api/excel/import` | Upload Excel file to import |

## Excel Format

The exported Excel file matches the original spreadsheet format with:
- **Left columns**: Content library (name, location, times used)
- **Middle columns**: Agent list (name, location)
- **Right columns**: Weekly grid (weeks × agents, color-coded by status)
- **Bottom**: Color legend
