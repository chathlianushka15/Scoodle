<div align="center">

# 🎒 Scoodle

### Every opportunity. One place.

Hackathons · Competitions · Conferences · Scholarships · Webinars · Funding

![Node.js](https://img.shields.io/badge/Node.js-20+-4f6339?style=for-the-badge&logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-c9533f?style=for-the-badge&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-4f6339?style=for-the-badge&logo=mongodb&logoColor=white)
![React](https://img.shields.io/badge/React-19-c9533f?style=for-the-badge&logo=react&logoColor=white)
![JWT](https://img.shields.io/badge/Auth-JWT-4f6339?style=for-the-badge&logo=jsonwebtokens&logoColor=white)

*A student opportunity discovery and application tracking platform*
*BEE-II · CE-1 (Node and Express) and CE-2 (MongoDB, React, Full Stack)*

[The Problem](#-the-problem) · [Features](#-features) · [Architecture](#-architecture) · [Getting Started](#-getting-started) · [API](#-api-overview) · [Team](#-team)

</div>

---

## 🧩 The Problem

Opportunities for students are scattered across dozens of websites, newsletters and college groups. Many are never listed on the big platforms, and students miss deadlines because nothing reminds them or tracks what they applied to.

## 💡 The Solution

Scoodle brings it together in one place:

| | |
|---|---|
| 🔄 **Aggregation** | A pipeline pulls from open APIs and feeds, converts everything to one format and removes duplicates |
| 👥 **Community** | Students submit what no API covers, and an admin approves it before it goes live |
| 🎯 **Smart discovery** | Search, filters, category pages and a *For You* feed ranked by interests |
| 📌 **Tracking** | Saved, applied, shortlisted and rejected, with a days-left countdown |
| 📝 **Apply on Scoodle** | Listings hosted on Scoodle carry their own application form |

---

## ✨ Features

| 🌐 Everyone | 🎓 Students | 🛠️ Admins |
|---|---|---|
| Browse, search, sort and paginate | Signup with a live password strength meter | Approve or reject submissions |
| Filter by type, cost, mode, selection | Profile questions: stream, year, country | Run data aggregation in one click |
| Category pages and a closing-this-week strip | Personalised For You feed | Stats dashboard |
| Detail page with eligibility and source credit | Application tracker with CRUD | Upload posters, attach forms |
| Live counter strip on the home page | Apply through on-site forms | View form responses |

## 📸 Screenshots

| Home | Detail page |
|---|---|
| ![Home](docs/home.png) | ![Detail](docs/detail.png) |

| Tracker | React app |
|---|---|
| ![Tracker](docs/tracker.png) | ![React](docs/react.png) |

---

## 🏗️ Architecture

```mermaid
flowchart LR
    A[Browser] -->|Axios / Fetch| B[Express API]
    B --> C[Middleware: logger, JWT, roles, Multer]
    C --> D[Routes]
    D --> E[Mongoose models]
    E --> F[(MongoDB Atlas)]
    G[Open APIs and feeds] --> H[Fetch scripts]
    H --> I[JSON files]
    I -->|npm run migrate| F
```

**Request flow:** browser → React or Fetch → Express middleware chain → route → Mongoose model → Atlas → JSON response.

## 🧰 Tech Stack

| Layer | Technology |
|---|---|
| Server | Node.js, Express 5 |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JWT, bcryptjs, role-based access |
| Uploads | Multer |
| Classic frontend | HTML, CSS, JavaScript, Fetch API |
| React frontend | React 19, Vite, React Router, Axios, Context API |
| Tools | Postman, ESLint, nodemon, Git and GitHub |

## 📡 Data Sources

| Source | Provides | Access |
|---|---|---|
| confs.tech | Tech conferences | Open GitHub dataset |
| GitNation | Tech conferences | Public API |
| Hack Club | Hackathons and programs | Public API |
| CTFtime | Cybersecurity competitions | Public API |
| Codeforces | Coding contests | Public API |
| Opportunity Desk | Scholarships, fellowships, contests | Public WordPress feed |
| Curated and community entries | Government, funding and more | Sample data and submissions |

> **Honest notes:** every listing credits its source and links to the official page. Curated entries are **sample data** for demonstration. There is no free public API for LinkedIn, Unstop or MyGov listings, so Scoodle makes no claim of integration with them. Always confirm dates, prices and eligibility on the official website.

---

## 🚀 Getting Started

**You need:** Node.js 20 or newer and a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster.

```bash
# 1. Clone and install
git clone https://github.com/chathlianushka15/Scoodle.git
cd Scoodle
npm install

# 2. Configure
cp .env.example .env          # on Windows: copy .env.example .env
# then fill in .env

# 3. Load data into MongoDB
npm run fetch:confs
npm run fetch:live
npm run fetch:contests
npm run fetch:od
npm run migrate

# 4. Start the API and classic site  ->  http://localhost:3000
npm run dev

# 5. Start the React app (new terminal)  ->  http://localhost:5173
cd client
npm install
npm run dev
```

**Environment variables**

| Name | Meaning |
|---|---|
| `PORT` | Server port, default 3000 |
| `JWT_SECRET` | Long random string used to sign tokens |
| `MONGO_URI` | MongoDB Atlas connection string |

**Becoming an admin:** accounts start as students. In Atlas open *Browse Collections*, then `users`, set `role` to `admin`, and log in again.

## 🧪 Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the server with nodemon |
| `npm run lint` | Run ESLint |
| `npm run migrate` | Copy the JSON data into MongoDB (safe to repeat) |
| `npm run fetch:confs` | Conferences from confs.tech |
| `npm run fetch:live` | GitNation and Hack Club |
| `npm run fetch:contests` | CTFtime and Codeforces |
| `npm run fetch:od` | Opportunity Desk |
| `npm run enrich` | Add preview images from each listing's website |

After any fetch script, run `npm run migrate` to copy the new data into MongoDB.

## 📂 Project Structure

```
scoodle/
├── server.js          Express app, middleware, DB connection
├── models/            User, Opportunity, Application, Response
├── routes/            auth, opportunities, applications, feed, responses, admin, stats
├── middleware/        auth (JWT, roles), upload (Multer), errorHandler
├── utils/             connect, AppError, logger, db, meta
├── scripts/           fetchers, migrate, add-forms, ingest
├── public/            classic frontend (HTML, CSS, JS)
├── client/            React frontend (Vite)
│   └── src/           components, context, hooks, pages
├── data/              JSON used by fetch scripts and migration
└── uploads/           uploaded posters
```

## 🔌 API Overview

| Method | Route | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create an account (strong password enforced) |
| POST | `/api/auth/login` | Public | Log in and receive a JWT |
| GET | `/api/auth/me` | Student | Current profile |
| GET | `/api/opportunities` | Public | Search, filter, sort, paginate |
| GET | `/api/opportunities/closing-soon` | Public | Deadlines within 7 days |
| GET | `/api/opportunities/:id` | Public | One opportunity |
| POST | `/api/opportunities` | Student | Submit (pending until approved) |
| PATCH | `/api/opportunities/:id/approve` | Admin | Approve a submission |
| PATCH | `/api/opportunities/:id/form` | Admin | Attach an application form |
| POST | `/api/opportunities/:id/poster` | Admin | Upload a poster with Multer |
| DELETE | `/api/opportunities/:id` | Admin | Delete |
| GET | `/api/feed` | Public | For You feed, ranked when logged in |
| PUT | `/api/feed/interests` | Student | Save interests |
| POST, GET, PATCH, DELETE | `/api/applications` | Student | Tracker CRUD |
| POST | `/api/responses` | Student | Submit an application form |
| GET | `/api/responses/opportunity/:id` | Admin | View form responses |
| GET | `/api/stats` | Public | Home page counter strip |
| GET, POST | `/api/admin/stats`, `/api/admin/ingest` | Admin | Dashboard and aggregation |

## 🔐 Security

- Passwords hashed with bcrypt inside a Mongoose `pre('save')` hook, and hidden from queries by default
- Password strength shown live in the browser and **enforced again on the server**
- JWT authentication with `authenticate` and `requireAdmin` middleware for role-based access
- Validation in Mongoose schemas and routes, `<` and `>` stripped from user text, output escaped in the frontend
- Secrets live in `.env`, which is git-ignored

## 📚 Syllabus Coverage

| Topic | Where to look |
|---|---|
| Node core modules, async/await, fetch | `utils/db.js`, `scripts/*` |
| Express routing, middleware, params, query | `routes/*`, `middleware/*` |
| JWT, hashing, protected and role-based routes | `routes/auth.js`, `middleware/auth.js` |
| File upload | `middleware/upload.js` |
| Schemas, validation, middleware, virtuals, statics | `models/*` |
| Referencing vs embedding, populate | `Application` and `Response` (populate), `User.profile` and `Opportunity.form` (embedded) |
| Aggregation and indexing | `routes/feed.js`, `routes/admin.js`, `models/Opportunity.js` |
| Custom errors and error handling | `utils/AppError.js`, `middleware/errorHandler.js` |
| React components, props, hooks, Context, custom hooks | `client/src` |
| React Router, route params, protected routes | `client/src/App.jsx` |
| Axios, proxy, CORS, auth flow | `client/src/api.js`, `client/vite.config.js` |

## 🚧 Limitations and Future Scope

- The React app covers Explore, Detail, Login and Tracker. Signup, apply forms, Submit, Interests and Admin remain in the classic frontend, and moving them is a page-by-page job
- Several live sources are tech-focused, because no free public API exists for general competitions or government schemes
- Planned: scheduled automatic syncing, email and WhatsApp deadline reminders, AI recommendations, cloud image storage and deployment

---

## 🙏 Credits

Data from confs.tech, GitNation, Hack Club, CTFtime, Codeforces and Opportunity Desk. All listings belong to their respective organisers and link back to the official page.

<div align="center">

Made with ☕ by the Scoodle team

</div>