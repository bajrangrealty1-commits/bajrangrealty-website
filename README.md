# 🏠 Bajrang Realty — Backend API

A complete, production-ready Node.js + Express + MongoDB backend for the Bajrang Realty real estate website.

---

## 📁 Folder Structure

```
bajrang-realty-backend/
│
├── api/
│   └── index.js               # Vercel serverless entry point (wraps server.js)
│
├── config/
│   └── db.js                  # MongoDB connection
│
├── controllers/
│   ├── adminController.js     # Admin login, profile, password
│   ├── enquiryController.js   # Contact form submissions
│   └── propertyController.js  # Property CRUD operations
│
├── middleware/
│   ├── auth.js                # JWT authentication guard
│   ├── errorHandler.js        # Global error handler
│   ├── upload.js              # Multer image upload config
│   └── validate.js            # express-validator helper
│
├── models/
│   ├── Admin.js               # Admin user schema
│   ├── Enquiry.js             # Contact enquiry schema
│   └── Property.js            # Property listing schema
│
├── routes/
│   ├── adminRoutes.js         # /api/admin/*
│   ├── enquiryRoutes.js       # /api/enquiries/*
│   └── propertyRoutes.js      # /api/properties/*
│
├── uploads/
│   └── properties/            # Uploaded property images stored here
│
├── utils/
│   ├── seedAdmin.js           # Script to create the first admin user
│   ├── seedProperties.js      # Script to seed sample properties
│   └── uploadPath.js          # Resolves the upload directory (Vercel /tmp fallback)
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
- [Node.js](https://nodejs.org/) v16 or higher
- [MongoDB](https://www.mongodb.com/try/download/community) running locally  
  *(or use [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) for cloud)*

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

This installs: `express`, `mongoose`, `jsonwebtoken`, `bcryptjs`, `multer`, `cors`, `dotenv`, `express-validator`, and `nodemon`.

---

### Step 4 — Configure Environment Variables

```bash
cp .env.example .env
```

Open `.env` and update these values:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/bajrang_realty
JWT_SECRET=your_very_long_random_secret_key_here
JWT_EXPIRES_IN=7d
ADMIN_EMAIL=admin@bajrangrealty.com
ADMIN_PASSWORD=Admin@12345
MAX_FILE_SIZE=5242880
UPLOAD_PATH=./uploads/properties
CLIENT_URL=http://localhost:3000
```

> 💡 **MongoDB Atlas users**: Replace `MONGO_URI` with your Atlas connection string:  
> `mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/bajrang_realty`

---

### Step 5 — Seed the Admin User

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

### Step 6 — Start the Server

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
✅ MongoDB Connected: localhost
🏠 ================================
   BAJRANG REALTY API SERVER
🏠 ================================
✅ Server running on port 5000
🌍 Environment: development
📡 API Base URL: http://localhost:5000
```

---

## 🔌 Connect Your Frontend

In your `script.js` contact form submission, replace the `setTimeout` with a real API call:

```javascript
// In your existing contactForm submit handler — replace the setTimeout with:
const contactForm = document.getElementById('contactForm');

contactForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const submitButton = contactForm.querySelector('button[type="submit"]');
  const buttonText = submitButton.querySelector('span');
  buttonText.textContent = 'Sending...';
  submitButton.disabled = true;

  try {
    const response = await fetch('http://localhost:5000/api/enquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: contactForm.querySelector('[name="name"]').value,
        email: contactForm.querySelector('[name="email"]').value,
        phone: contactForm.querySelector('[name="phone"]').value,
        message: contactForm.querySelector('[name="message"]').value,
      }),
    });

    const data = await response.json();

    if (data.success) {
      buttonText.textContent = '✓ Enquiry Sent Successfully!';
      submitButton.style.background = 'linear-gradient(135deg, #48BB78 0%, #38A169 100%)';
      setTimeout(() => {
        contactForm.reset();
        buttonText.textContent = 'Send Enquiry';
        submitButton.disabled = false;
        submitButton.style.background = '';
      }, 3000);
    } else {
      buttonText.textContent = 'Failed. Try again.';
      submitButton.disabled = false;
    }
  } catch (err) {
    buttonText.textContent = 'Network error. Try again.';
    submitButton.disabled = false;
  }
});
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
?search=noida+sector+62    Full text search
?sort=price_asc            price_asc | price_desc | popular
?page=1&limit=12           Pagination
```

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

## 🧪 Postman Testing Examples

### 1. Admin Login
```
POST http://localhost:5000/api/admin/login
Content-Type: application/json

{
  "email": "admin@bajrangrealty.com",
  "password": "Admin@12345"
}
```
**Response:** Copy the `token` value — you'll need it for all Private routes.

---

### 2. Submit Contact Enquiry (Public)
```
POST http://localhost:5000/api/enquiries
Content-Type: application/json

{
  "name": "Rahul Sharma",
  "email": "rahul@example.com",
  "phone": "+91 98765 43210",
  "message": "I am interested in 2BHK apartments in Sector 62, Noida."
}
```

---

### 3. Create a Property (Admin — use form-data in Postman)
```
POST http://localhost:5000/api/properties
Authorization: Bearer <your_token_here>
Content-Type: multipart/form-data

Fields:
  title        = "Luxurious 3BHK in Sector 62, Noida"
  description  = "A stunning 3BHK apartment with modern amenities in the heart of Noida..."
  category     = "apartment"
  listingType  = "buy"
  status       = "ready-to-move"
  isFeatured   = "true"
  location     = {"address":"Sector 62","city":"Noida","state":"Uttar Pradesh","pincode":"201309"}
  price        = {"amount":85,"currency":"₹","unit":"Lakh","label":"onwards"}
  features     = {"bedrooms":3,"bathrooms":2,"area":1450,"areaUnit":"sq ft","parking":true,"furnished":"Semi-Furnished"}
  amenities    = ["Swimming Pool","Gym","24/7 Security","Power Backup","Lift"]
  images       = [attach image files here]
```
> In Postman: Select **Body → form-data**, set `images` key type to **File**, and attach up to 10 images.

---

### 4. Get All Properties with Filters (Public)
```
GET http://localhost:5000/api/properties?category=apartment&city=Noida&minPrice=50&maxPrice=150&page=1&limit=6
```

---

### 5. Update Enquiry Status (Admin)
```
PATCH http://localhost:5000/api/enquiries/<enquiry_id>
Authorization: Bearer <your_token_here>
Content-Type: application/json

{
  "status": "contacted",
  "adminNotes": "Called Rahul at 3pm, interested in Sector 62 property. Follow up next week."
}
```

---

## 📦 npm Packages Used

| Package             | Purpose                              |
|---------------------|--------------------------------------|
| `express`           | Web framework                        |
| `mongoose`          | MongoDB ODM (Object Data Modeling)   |
| `jsonwebtoken`      | JWT token generation & verification  |
| `bcryptjs`          | Password hashing                     |
| `multer`            | Multipart form / image file uploads  |
| `cors`              | Cross-Origin Resource Sharing        |
| `dotenv`            | Load environment variables from .env |
| `express-validator` | Input validation & sanitization      |
| `nodemon`           | Auto-restart server in development   |

---

## 🔒 Security Notes

- Never commit your `.env` file to Git
- Use a long, random `JWT_SECRET` in production (min 32 chars)
- Change the default admin password immediately after setup
- In production, set `NODE_ENV=production`
- Consider adding rate limiting (`express-rate-limit`) before going live
- For production image storage, use AWS S3 or Cloudinary instead of local disk

---

## 🚀 Deployment (Vercel)

This project deploys to Vercel as a single project: `server.js` is exposed as a
serverless function via `api/index.js`, and `vercel.json` rewrites every
request (API routes, the `public/` frontend, and `/uploads/*`) to that
function — so the whole site now lives on one origin instead of the old
split (Firebase Hosting for the frontend + a separately hosted Express API).

- [ ] Set `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `MAX_FILE_SIZE`, `UPLOAD_PATH`, `CLIENT_URL` as Vercel Project → Environment Variables (copy from `.env.example`)
- [ ] Use MongoDB Atlas (cloud) — Vercel functions can't reach a `localhost` MongoDB
- [ ] Set a strong, unique `JWT_SECRET`
- [ ] Update `CLIENT_URL` if the site is ever split across domains again (same-origin deployments don't need it)
- [ ] Run `vercel` (or connect the Git repo in the Vercel dashboard) to deploy — no build step is required
- [ ] Seed the first admin against your production database: `MONGO_URI=<atlas-uri> node utils/seedAdmin.js`

### ⚠️ Property image uploads on Vercel

Vercel's serverless functions run on a **read-only filesystem** except for
`/tmp`, which is writable but **wiped after every cold start and not shared
across function instances**. The existing `multer` disk-storage upload code
still runs (it now writes to `/tmp` on Vercel instead of throwing), so
create/update-property requests won't crash — but uploaded images are **not
durable** in production: they can disappear at any time and won't be
consistently served back.

**This must be migrated later** to persistent object storage — Supabase
Storage or Cloudinary are the two reasonable options — before uploads can be
relied on in production. That migration is intentionally out of scope here.
