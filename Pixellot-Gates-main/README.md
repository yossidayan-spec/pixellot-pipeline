# Pixellot Pipeline Management App

A full-stack sales pipeline management application for Pixellot's sales team.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 (App Router), TypeScript, TailwindCSS |
| Backend | Next.js API Routes |
| Database | PostgreSQL 16 |
| ORM | Prisma |
| Auth | JWT (jose) + bcrypt |
| Charts | Recharts |
| Excel | ExcelJS |

---

## Quick Start (Recommended: Docker)

### Option A — Docker Compose (Full Stack)

```bash
git clone <repo-url> pixellot-pipeline
cd pixellot-pipeline

cp .env.example .env
# Edit .env with a strong JWT_SECRET

docker compose up --build -d
```

The app will be available at **http://localhost:3000**

---

### Option B — Local Development

#### Prerequisites
- Node.js 18+
- PostgreSQL 16 running locally (or via Docker)

#### 1. Start PostgreSQL (Docker)

```bash
docker compose -f docker-compose.dev.yml up -d
```

Or use your own PostgreSQL instance.

#### 2. Install dependencies

```bash
cd pixellot-pipeline
npm install
```

#### 3. Configure environment

```bash
cp .env.example .env
```

Edit `.env`:

```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/pixellot_pipeline"
JWT_SECRET="your-super-secret-jwt-key-at-least-32-chars"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

Generate a strong JWT secret:
```bash
openssl rand -base64 32
```

#### 4. Set up database

```bash
# Generate Prisma client
npx prisma generate

# Create tables (development)
npx prisma db push

# OR run migrations (production)
npx prisma migrate deploy

# Seed with default users and sample data
npm run db:seed
```

#### 5. Run the app

```bash
npm run dev
```

App available at **http://localhost:3000**

---

## Default Login Credentials

After seeding, you can log in with:

| Role | Email | Password |
|------|-------|----------|
| Super Admin | superadmin@pixellot.tv | SuperAdmin123! |
| Admin | admin@pixellot.tv | Admin123! |
| Sales User | sales@pixellot.tv | Sales123! |
| CS User | cs@pixellot.tv | CS123! |
| Viewer | viewer@pixellot.tv | Viewer123! |

> **Important:** Change all passwords immediately in production!

---

## Authentication

- Only `@pixellot.tv` email addresses are allowed
- Passwords require: 8+ chars, 1 uppercase, 1 number
- JWT tokens expire in 8 hours
- Login rate limited: 10 attempts/15 min per IP, 5 per email
- Tokens stored as httpOnly cookies (not accessible via JS)

---

## User Roles

| Role | Capabilities |
|------|-------------|
| **SUPER_ADMIN** | Everything ADMIN can do + Upload bulk opportunity data + Download template |
| **ADMIN** | Full CRUD on users and opportunities, assign ownership, admin dashboard |
| **USER** | Create opportunities, edit own/assigned opportunities, view own dashboard |
| **VIEWER** | Read-only access. Optional `seeAllOpportunities` flag for full visibility |

---

## Application Structure

```
src/
├── app/
│   ├── (auth)/login/          # Login page
│   ├── (dashboard)/
│   │   ├── dashboard/         # Pipeline metrics & charts
│   │   ├── opportunities/     # Opportunities list
│   │   ├── opportunities/[id] # Opportunity detail & editor
│   │   └── admin/             # User management + data upload
│   └── api/
│       ├── auth/              # Login, logout, me
│       ├── users/             # User CRUD
│       ├── opportunities/     # Opportunity CRUD, export, upload
│       └── dashboard/         # Dashboard metrics
├── components/
│   ├── layout/                # Sidebar, Header
│   ├── ui/                    # Modal, Badge, Avatar, EmptyState
│   ├── dashboard/             # MetricsCards, PipelineChart
│   └── opportunities/         # PipelineBar, TaskList
├── lib/
│   ├── auth.ts                # JWT, session helpers
│   ├── prisma.ts              # Prisma client singleton
│   ├── excel.ts               # Export/import Excel
│   ├── rate-limit.ts          # In-memory rate limiter
│   ├── utils.ts               # Formatting helpers
│   └── validations.ts         # Zod schemas
└── types/index.ts             # TypeScript types & constants
```

---

## Key Features

### Dashboard
- Total ARR and TCV across all stages
- Opportunities count
- Deals closing this quarter
- Bar charts: ARR by stage, count by stage
- Stage summary table
- Export to Excel

### Opportunities
- Sortable, filterable, paginated table
- Create, edit, delete (role-based)
- Export to Excel
- Search by name, filter by stage

### Opportunity Detail
- Visual 4-stage pipeline bar with steps (1-2-3 per stage)
- Click steps to advance the stage
- Logo upload
- Financial details (ARR, TCV, duration, contract type)
- Key dates
- Owner assignment (Sales + CS)
- Monday.com deep link button (opens in new tab)
- Rich notes field
- Task management (CRUD, status tracking)

### Admin Panel
- User management (create, edit, delete, activate)
- Role assignment
- `seeAllOpportunities` flag per user
- **Super Admin**: Bulk upload via Excel, download template

---

## Security

| Threat | Mitigation |
|--------|-----------|
| SQL Injection | Prisma parameterized queries |
| XSS | React (auto-escaping) + input validation |
| CSRF | SameSite cookie, no sensitive GET mutations |
| Brute Force | Per-IP and per-email rate limiting |
| Session Hijacking | httpOnly, Secure, SameSite cookies |
| Input Validation | Zod schemas on all API inputs |
| Auth Bypass | JWT middleware on all protected routes |
| Privilege Escalation | Role checks on every sensitive API route |

---

## Deployment

### Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Configure secrets
vercel env add DATABASE_URL production
vercel env add JWT_SECRET production

# Deploy
vercel --prod
```

Make sure to run migrations on your production database before deployment:
```bash
DATABASE_URL="<prod-url>" npx prisma migrate deploy
DATABASE_URL="<prod-url>" npm run db:seed
```

### AWS (EC2 + RDS)

1. Create a PostgreSQL RDS instance
2. Launch an EC2 instance (t3.small+)
3. Install Docker on EC2
4. Copy project files (or use CI/CD)
5. Set environment variables
6. Run `docker compose up -d`

Use an Application Load Balancer + ACM certificate for HTTPS.

### Environment Variables Reference

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `JWT_SECRET` | Yes | Secret for signing JWTs (32+ chars) |
| `NEXT_PUBLIC_APP_URL` | No | Public URL (default: http://localhost:3000) |
| `NODE_ENV` | No | `development` or `production` |

---

## Database Management

```bash
# Open Prisma Studio (visual DB browser)
npm run db:studio

# Create a new migration
npx prisma migrate dev --name <migration-name>

# Reset database (DESTRUCTIVE)
npx prisma migrate reset

# Re-seed
npm run db:seed
```

---

## Excel Upload Format

The bulk upload (Super Admin) expects an Excel file with these columns:

| Column | Required | Notes |
|--------|----------|-------|
| Opportunity Name | Yes | Used as unique identifier |
| ARR (USD) | No | Numeric |
| TCV (USD) | No | Numeric |
| Contract Duration (mo) | No | Integer |
| Contract Type | No | CaaS, Per Game, CAPEX + License, Other |
| Target Next Stage Date | No | YYYY-MM-DD |
| Target Signature Date | No | YYYY-MM-DD |
| Sales Owner Email | No | Must be existing user |
| CS Owner Email | No | Must be existing user |
| Monday Board URL | No | Full URL |
| Monday Group URL | No | Full URL |
| Notes | No | Free text |

Download the template from the Admin Panel → Upload Data tab.

---

## Development Commands

```bash
npm run dev          # Start dev server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint
npm run db:generate  # Regenerate Prisma client
npm run db:push      # Push schema to DB (dev only)
npm run db:migrate   # Run migrations (production)
npm run db:seed      # Seed database
npm run db:studio    # Open Prisma Studio
```
