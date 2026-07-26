# 🏠 Bajrang Realty — Backend API

A complete, production-ready Node.js + Express + Supabase (PostgreSQL) backend for the Bajrang Realty real estate website.

---

## 📁 Folder Structure

```
bajrang-realty-backend/
│
├── api/
│   └── index.js               # Vercel serverless entry point (wraps server.js)
│
├── config/
│   ├── db.js                  # PostgreSQL (Supabase) connection pool
│   └── supabase.js            # Supabase client (Storage only)
│
├── controllers/
│   ├── adminController.js     # Admin login, profile, password
│   ├── enquiryController.js   # Contact form submissions
│   └── propertyController.js  # Property CRUD operations
│
├── middleware/
│   ├── auth.js                # JWT authentication guard
│   ├── errorHandler.js        # Global error handler
│   ├── upload.js              # Multer image upload config (memory storage)
│   └── validate.js            # express-validator helper
│
├── models/
│   ├── Admin.js               # Admin data access
│   ├── Enquiry.js             # Enquiry data access
│   └── Property.js            # Property (+ images) data access
│
├── routes/
│   ├── adminRoutes.js         # /api/admin/*
│   ├── enquiryRoutes.js       # /api/enquiries/*
│   └── propertyRoutes.js      # /api/properties/*
│
├── supabase/
│   └── migrations/            # SQL migration(s) — run against your Supabase project
│
├── utils/
│   ├── seedAdmin.js           # Script to create the first admin user
│   ├── seedProperties.js      # Script to seed sample properties
│   └── storage.js             # Supabase Storage upload/delete helpers
│
├── .env                       # Your environment variables (DO NOT COMMIT)
├── .env.example               # Template for .env
├── .gitignore
├── package.json
├── server.js                  # Express app (entry point for local dev)
└── vercel.json                # Vercel routing config
```

---

## ⚡ Quick Setup (Step by Step)

### Step 1 — Prerequisites

Make sure you have installed:
- [Node.js](https://nodejs.org/) v18 or higher
- A [Supabase](https://supabase.com/) project (free tier is fine)

---

### Step 2 — Clone / Copy the Project

```bash
cd bajrang-realty-backend
```

---

### Step 3 — Install Dependencies

```bash
npm install
```

This installs: `express`, `pg`, `@supabase/supabase-js`, `jsonwebtoken`, `bcryptjs`, `multer`, `cors`, `dotenv`, `express-validator`, and `nodemon`.

---

### Step 4 — Run the SQL Migration

In your Supabase project, open **SQL Editor** and paste/run the contents of
[`supabase/migrations/20260726151500_init_postgres_schema.sql`](supabase/migrations/20260726151500_init_postgres_schema.sql) —
or run it from your machine:

```bash
psql "$DIRECT_URL" -f supabase/migrations/20260726151500_init_postgres_schema.sql
```

This creates the `admins`, `properties`, `property_images`, and `enquiries`
tables (with indexes, foreign keys, constraints, and RLS enabled), and
creates the `property-images` Storage bucket.

---

### Step 5 — Configure Environment Variables

```bash
cp .env.example .env
```

Open `.env` and fill in your Supabase project's values (**Settings → Database**
for the two connection strings, **Settings → API** for the URL/service role key):

```env
PORT=5000
DATABASE_URL=postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres?pgbouncer=true
DIRECT_URL=postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
SUPABASE_STORAGE_BUCKET=property-images
JWT_SECRET=your_very_long_random_secret_key_here
JWT_EXPIRES_IN=7d
ADMIN_EMAIL=admin@bajrangrealty.com
ADMIN_PASSWORD=Admin@12345
MAX_FILE_SIZE=5242880
CLIENT_URL=http://localhost:3000
```

> ⚠️ **`SUPABASE_SERVICE_ROLE_KEY` is a secret** — it bypasses Row Level
> Security. It's only ever used server-side (in `utils/storage.js`) and must
> never be sent to the browser or committed to Git.

---

### Step 6 — Seed the Admin User

This creates the first admin account in your database:

```bash
node utils/seedAdmin.js
```

Expected output:
```
✅ Admin user created successfully!
   Email   : admin@bajrangrealty.com
   Password: Admin@12345
   Role    : superadmin
```

---

### Step 7 — Start the Server

**Development** (with auto-restart on file changes):
```bash
npm run dev
```

**Production**:
```bash
npm start
```

Expected output:
```
✅ Supabase PostgreSQL connected: 2026-07-26T...
🏠 ================================
   BAJRANG REALTY API SERVER
🏠 ================================
✅ Server running on port 5000
🌍 Environment: development
📡 API Base URL: http://localhost:5000
```

---

## 📡 API Endpoints Reference

### 🔐 Admin Auth — `/api/admin`

| Method | Endpoint                     | Access  | Description              |
|--------|------------------------------|---------|--------------------------|
| POST   | `/api/admin/login`           | Public  | Login and get JWT token  |
| GET    | `/api/admin/me`              | Private | Get my profile           |
| PUT    | `/api/admin/change-password` | Private | Change admin password    |
| POST   | `/api/admin/logout`          | Private | Logout (client removes token) |

---

### 🏠 Properties — `/api/properties`

| Method | Endpoint                        | Access  | Description                        |
|--------|---------------------------------|---------|------------------------------------|
| GET    | `/api/properties`               | Public  | Get all properties (with filters)  |
| GET    | `/api/properties/featured`      | Public  | Get featured properties            |
| GET    | `/api/properties/:id`           | Public  | Get a single property              |
| POST   | `/api/properties`               | Private | Create new property (with images)  |
| PUT    | `/api/properties/:id`           | Private | Update property                    |
| DELETE | `/api/properties/:id`           | Private | Delete property + images           |
| PATCH  | `/api/properties/:id/toggle`    | Private | Toggle active/inactive             |

**Public Query Filters for GET `/api/properties`:**
```
?category=apartment        Filter by category
?listingType=buy           buy | rent | lease
?status=ready-to-move      ready-to-move | under-construction | sold
?city=Noida                Filter by city
?isFeatured=true           Only featured listings
?minPrice=50&maxPrice=200  Price range (in Lakh)
?search=noida+sector+62    Full text search (Postgres tsvector/GIN)
?sort=price_asc            price_asc | price_desc | popular
?page=1&limit=12           Pagination
```

`:id` values are UUIDs (e.g. `3fa85f64-5717-4562-b3fc-2c963f66afa6`).

---

### 📩 Enquiries — `/api/enquiries`

| Method | Endpoint              | Access  | Description                   |
|--------|-----------------------|---------|-------------------------------|
| POST   | `/api/enquiries`      | Public  | Submit contact form           |
| GET    | `/api/enquiries`      | Private | List all enquiries (admin)    |
| GET    | `/api/enquiries/:id`  | Private | Get single enquiry            |
| PATCH  | `/api/enquiries/:id`  | Private | Update status/notes           |
| DELETE | `/api/enquiries/:id`  | Private | Delete enquiry                |

---

## 📦 npm Packages Used

| Package                | Purpose                                  |
|-------------------------|-------------------------------------------|
| `express`               | Web framework                              |
| `pg`                    | PostgreSQL client (Supabase database)      |
| `@supabase/supabase-js` | Supabase Storage client                    |
| `jsonwebtoken`          | JWT token generation & verification        |
| `bcryptjs`              | Password hashing                           |
| `multer`                | Multipart form / image upload (in-memory)  |
| `cors`                  | Cross-Origin Resource Sharing              |
| `dotenv`                | Load environment variables from .env       |
| `express-validator`     | Input validation & sanitization            |
| `nodemon`               | Auto-restart server in development         |

---

## 🗄️ Database (Supabase PostgreSQL)

See [`supabase/migrations/20260726151500_init_postgres_schema.sql`](supabase/migrations/20260726151500_init_postgres_schema.sql)
for the full schema. Summary:

- **admins** — staff accounts (`role` is `admin` or `superadmin`). There is no
  separate end-user table — public visitors submit enquiries anonymously.
- **properties** — one row per listing; `location`/`price`/`features` from the
  old Mongo schema are flattened into typed columns with `CHECK` constraints;
  full-text search uses a generated `tsvector` column + GIN index.
- **property_images** — normalized out of the old embedded array, with a
  foreign key to `properties` (`on delete cascade`) and a unique partial index
  ensuring at most one primary image per property.
- **enquiries** — public contact-form submissions, with an optional foreign
  key to the property being asked about (`on delete set null`).

All four tables have Row Level Security **enabled with no policies** — the
Express API connects with a privileged role via `DATABASE_URL`/`DIRECT_URL`
and always bypasses RLS, so this only blocks Supabase's public
anon/authenticated REST API from touching this data directly (nothing in
this project talks to Supabase from the browser).

---

## 🖼️ Image Uploads (Supabase Storage)

Property images are uploaded to the **`property-images`** Storage bucket
(public, so listing photos can be displayed with a plain URL) at
`properties/<generated-filename>`. `middleware/upload.js` uses multer's
in-memory storage (no disk writes at all), and `utils/storage.js` uploads the
buffer to Supabase and returns its public URL — this is what makes uploads
work reliably on Vercel's read-only serverless filesystem.

---

## 🔒 Security Notes

- Never commit your `.env` file to Git
- Use a long, random `JWT_SECRET` in production (min 32 chars)
- Never expose `SUPABASE_SERVICE_ROLE_KEY` to the client — it bypasses RLS
- Change the default admin password immediately after setup
- In production, set `NODE_ENV=production`
- Consider adding rate limiting (`express-rate-limit`) before going live

---

## 🚀 Deployment (Vercel)

This project deploys to Vercel as a single project: `server.js` is exposed as a
serverless function via `api/index.js`, and `vercel.json` rewrites every
request (API routes and the `public/` frontend) to that function — the whole
site lives on one origin.

- [ ] Run the SQL migration against your Supabase project (Step 4 above)
- [ ] Set `NODE_ENV=production`, `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `MAX_FILE_SIZE`, `CLIENT_URL` as Vercel Project → Environment Variables (copy from `.env.example`)
- [ ] Set a strong, unique `JWT_SECRET`
- [ ] Run `vercel` (or connect the Git repo in the Vercel dashboard) to deploy — no build step is required
- [ ] Seed the first admin against your production database: `node utils/seedAdmin.js` (with production env vars loaded)
