<div align="center">

<img src="docs/banner.svg" alt="Scoodle: every opportunity, one place" width="100%" />

<br />

**A full-stack platform that gathers hackathons, scholarships, conferences and contests from open sources into one feed, then helps students find, track and apply.**

<br />

[![CI](https://github.com/chathlianushka15/Scoodle/actions/workflows/ci.yml/badge.svg?branch=react-only)](https://github.com/chathlianushka15/Scoodle/actions)
![Node](https://img.shields.io/badge/Node.js-22-4f6339?style=flat-square&logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-c9533f?style=flat-square&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-4f6339?style=flat-square&logo=mongodb&logoColor=white)
![React](https://img.shields.io/badge/React-19-c9533f?style=flat-square&logo=react&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-cache-4f6339?style=flat-square&logo=redis&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-multi--stage-c9533f?style=flat-square&logo=docker&logoColor=white)

### [🌐 Live demo](https://scoodle.onrender.com/) &nbsp;·&nbsp; [🧭 How it works](#-how-it-works) &nbsp;·&nbsp; [🚀 Run it locally](#-run-it-locally) &nbsp;·&nbsp; [🔌 API](#-api)

<sub>The live demo runs on a free tier, so the first load can take about a minute to wake up.</sub>

</div>

<br />

---

## 💭 Why Scoodle exists

A student looking for opportunities today checks Unstop, MyGov, LinkedIn, a handful of newsletters and college groups, and still misses things. Many listings (a company-sponsored conference, a small fellowship) never reach the big platforms, and nothing remembers which deadline is next.

**Scoodle puts it in one place:**

| 🔄 Gather | 🎯 Discover | 📌 Track | 📝 Apply |
|---|---|---|---|
| Pulls from open APIs and feeds, converts everything to one format and removes duplicates | Search, filters, category pages and a *For You* feed ranked by your interests | Saved, applied, shortlisted, rejected, with a days-left countdown | Hosted listings carry their own application form, answered right on the page |

<br />

## 📸 A look inside

<table>
  <tr>
    <td width="50%"><img src="docs/home.png" alt="Home" /><br /><sub><b>Home</b>: live counter strip, filters, closing this week</sub></td>
    <td width="50%"><img src="docs/detail.png" alt="Detail page" /><br /><sub><b>Detail</b>: eligibility, source credit, apply form</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/tracker.png" alt="Tracker" /><br /><sub><b>Tracker</b>: status, deadlines, notes in one place</sub></td>
    <td width="50%"><img src="docs/register.png" alt="Register" /><br /><sub><b>Sign-up</b>: live password strength meter and profile</sub></td>
  </tr>
</table>

<br />

## ✨ Features

<table>
<tr>
<td valign="top" width="33%">

**🌐 Everyone**
- Browse, search, sort, paginate
- Filter by type, cost, mode, selection
- Category pages for 7 types
- *Closing this week* strip
- Detail page with source credit
- Live stats on the home page

</td>
<td valign="top" width="33%">

**🎓 Students**
- Strong-password sign-up with live meter
- Profile: stream, year, country
- Interests that rank the *For You* feed
- Application tracker with full CRUD
- Apply through on-site forms
- Submit opportunities for review

</td>
<td valign="top" width="33%">

**🛠️ Admins**
- Approve or reject submissions
- Stats dashboard
- One-click data aggregation
- Attach application forms
- Upload posters
- View form responses

</td>
</tr>
</table>

<br />

## 🧭 How it works

### Architecture

```mermaid
flowchart LR
    subgraph Client
      A[React app<br/>Router · Context · Axios]
    end
    subgraph Server["Express API"]
      B[Middleware<br/>Morgan · CORS · JWT · Multer]
      C[Routes]
      D[Mongoose models]
    end
    A -->|REST + JWT| B --> C --> D
    C <-->|cache-aside| R[(Redis)]
    D --> M[(MongoDB Atlas)]
    S[Open APIs and feeds] --> F[Fetch scripts] --> J[normalise + deduplicate] --> M
```

### Caching: cache-aside with invalidation

```mermaid
sequenceDiagram
    participant B as Browser
    participant E as Express
    participant R as Redis
    participant M as MongoDB
    B->>E: GET /api/opportunities?type=hackathon
    E->>R: look up cache key
    alt HIT
        R-->>E: cached JSON
        E-->>B: 200 · X-Cache: HIT
    else MISS
        R-->>E: nothing
        E->>M: query
        M-->>E: documents
        E->>R: store with TTL
        E-->>B: 200 · X-Cache: MISS
    end
    Note over E,R: Any create, approve, edit or delete clears the cache
```

### Data model

```mermaid
erDiagram
    USER ||--o{ APPLICATION : tracks
    USER ||--o{ RESPONSE : submits
    OPPORTUNITY ||--o{ APPLICATION : "saved as"
    OPPORTUNITY ||--o{ RESPONSE : receives
    USER {
        number id
        string email
        string role
        array interests
        object profile "embedded"
    }
    OPPORTUNITY {
        number id
        string type
        string status
        string source
        object form "embedded questions"
    }
    APPLICATION {
        number userId
        number opportunityId
        string status
    }
    RESPONSE {
        number userId
        number opportunityId
        object answers
    }
```

*Referencing* links users, opportunities, applications and responses by id and joins them with `populate`. *Embedding* keeps a profile inside each user and an application form inside each opportunity, because they are always read together.

### Delivery pipeline

```mermaid
flowchart LR
    P[git push] --> G[GitHub Actions]
    G --> L[Lint API]
    G --> B[Build React]
    L --> D[Build Docker image]
    D --> R[Render builds the same Dockerfile and deploys]
```

<br />

## 📡 Where the data comes from

Real listings, credited on every page, linking to the official source.

| Source | Gives | Access |
|---|---|---|
| **confs.tech** | Tech conferences | Open GitHub dataset |
| **GitNation** | Tech conferences | Public API |
| **Hack Club** | Hackathons and programs | Public API |
| **CTFtime** | Cybersecurity competitions | Public API |
| **Codeforces** | Coding contests | Public API |
| **Opportunity Desk** | Scholarships, fellowships, contests | Public WordPress feed |
| **Community and curated** | Government, funding and more | Student submissions, reviewed by an admin, plus sample data |

> **Honest notes.** The curated entries are **sample data for demonstration**, not verified official listings. There is no free public API for LinkedIn, Unstop or MyGov, so Scoodle makes no claim of integrating with them. Always confirm dates, prices and eligibility on the official site.

<br />

## 🧰 Tech stack

| | |
|---|---|
| **Frontend** | React 19, Vite, React Router, Axios, Context API with `useReducer`, custom hooks |
| **Backend** | Node.js 22, Express 5, JWT, bcryptjs, Multer |
| **Data** | MongoDB Atlas, Mongoose (validation, middleware, virtuals, statics, indexes, aggregation) |
| **Performance** | Redis cache-aside with TTL and invalidation |
| **Observability** | Winston structured JSON logs, Morgan request logs |
| **DevOps** | Docker multi-stage build, Docker Compose, GitHub Actions CI, Render |
| **Quality** | ESLint, Postman collection, input validation and sanitisation |

<br />

## 🔐 Engineering highlights

<details>
<summary><b>Security</b></summary>

- Passwords hashed with bcrypt in a Mongoose `pre('save')` hook, and excluded from queries by default
- Password strength shown live in the browser **and enforced again on the server**
- JWT auth with `authenticate` and `requireAdmin` middleware (401 for not logged in, 403 for not allowed)
- Application answers re-validated on the server (required fields, dropdown options)
- User text sanitised on the way in and escaped on the way out
- Secrets live in `.env` and in the host's dashboard, never in the repo or the image

</details>

<details>
<summary><b>Performance</b></summary>

- Cache-aside on the heaviest read endpoints, with `X-Cache: HIT / MISS / BYPASS` response headers
- The cache is optional: if Redis is down, the app falls back to MongoDB
- Compound and text indexes on opportunities, a unique compound index on user and opportunity
- Aggregation pipelines for the *For You* ranking and for admin statistics

</details>

<details>
<summary><b>Reliability</b></summary>

- Every API call is logged with method, URL, status and time, as structured JSON
- Client mistakes (4xx) log as warnings, server faults (5xx) as errors with the stack trace
- A custom `AppError` class and one central error handler
- Each fetch script isolates failures per source, so one broken source never stops the others

</details>

<br />

## 🚀 Run it locally

**You need:** Node.js 20 or newer and a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster. Redis is optional.

```bash
git clone https://github.com/chathlianushka15/Scoodle.git
cd Scoodle
npm install
cp .env.example .env            # Windows: copy .env.example .env, then fill it in

# load real data into MongoDB
npm run fetch:confs && npm run fetch:live && npm run fetch:contests && npm run fetch:od
npm run migrate

npm run dev                     # API on http://localhost:3000

# in a second terminal
cd client && npm install && npm run dev      # React on http://localhost:5173
```

To serve the finished React build from the API on a single port, run `npm run build`, then `npm run dev`.

| Variable | Meaning |
|---|---|
| `PORT` | Server port, default 3000 |
| `JWT_SECRET` | Long random string used to sign tokens |
| `MONGO_URI` | MongoDB Atlas connection string |
| `REDIS_URL` | Optional. Without it the cache is bypassed |

**Becoming an admin:** accounts start as students. In Atlas, open *Browse Collections*, then `users`, set `role` to `admin`, and log in again.

<details>
<summary><b>npm scripts</b></summary>

| Command | What it does |
|---|---|
| `npm run dev` | API with nodemon |
| `npm run build` | Build the React client |
| `npm run lint` | ESLint |
| `npm run migrate` | Copy fetched JSON into MongoDB (safe to repeat) |
| `npm run fetch:confs` | Conferences from confs.tech |
| `npm run fetch:live` | GitNation and Hack Club |
| `npm run fetch:contests` | CTFtime and Codeforces |
| `npm run fetch:od` | Opportunity Desk |
| `npm run enrich` | Preview images from each listing's site |

</details>

<br />

## 🔌 API

<details>
<summary><b>Endpoints</b></summary>

| Method | Route | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create an account (strong password and profile) |
| POST | `/api/auth/login` | Public | Log in, returns a JWT |
| GET | `/api/auth/me` | Student | Current profile |
| GET | `/api/opportunities` | Public | Search, filter, sort, paginate (cached) |
| GET | `/api/opportunities/closing-soon` | Public | Deadlines within 7 days (cached) |
| GET | `/api/opportunities/:id` | Public | One opportunity |
| POST | `/api/opportunities` | Student | Submit, pending until approved |
| PATCH | `/api/opportunities/:id/approve` | Admin | Approve a submission |
| PATCH | `/api/opportunities/:id/form` | Admin | Attach an application form |
| POST | `/api/opportunities/:id/poster` | Admin | Upload a poster |
| DELETE | `/api/opportunities/:id` | Admin | Delete |
| GET | `/api/feed` | Public | *For You* feed, ranked when logged in |
| GET | `/api/feed/tags` | Public | All tags (cached) |
| PUT | `/api/feed/interests` | Student | Save interests |
| GET, POST, PATCH, DELETE | `/api/applications` | Student | Tracker CRUD |
| POST | `/api/responses` | Student | Submit an application form |
| GET | `/api/responses/opportunity/:id` | Admin | Read responses |
| GET | `/api/stats` | Public | Home page numbers (cached) |
| GET | `/api/admin/stats` | Admin | Dashboard numbers |
| POST | `/api/admin/ingest` | Admin | Run aggregation |

</details>

<br />

## 📂 Project structure

```
scoodle/
├── server.js            Express app: middleware, routes, serves the React build
├── models/              User · Opportunity · Application · Response
├── routes/              auth · opportunities · applications · feed · responses · admin · stats
├── middleware/          JWT and roles · Multer upload · error handler
├── utils/               connect · AppError · logger · cache · meta · db
├── scripts/             data fetchers · migrate · ingest
├── client/src/          components · context · hooks · pages
├── Dockerfile           multi-stage build
├── docker-compose.yml   API + Redis
└── .github/workflows/   CI pipeline
```

<br />

## 📚 Syllabus map

<details>
<summary><b>Where each topic lives in the code</b></summary>

| Topic | Where |
|---|---|
| Node core modules, async/await, fetch | `utils/`, `scripts/` |
| Express routing, middleware, params, query | `routes/`, `middleware/` |
| JWT, hashing, protected and role-based routes | `routes/auth.js`, `middleware/auth.js` |
| File upload | `middleware/upload.js` |
| Mongoose schemas, validation, middleware, virtuals, statics | `models/` |
| Referencing vs embedding, populate | `Application`, `Response` · `User.profile`, `Opportunity.form` |
| Aggregation, indexing, compound indexes | `routes/feed.js`, `routes/admin.js`, `models/Opportunity.js` |
| Custom errors | `utils/AppError.js`, `middleware/errorHandler.js` |
| React components, props, hooks, Context, custom hooks | `client/src/` |
| React Router, route params, protected routes | `client/src/App.jsx` |
| Axios, proxy, CORS, auth flow, forms, pagination | `client/src/api.js`, `client/vite.config.js`, `pages/` |
| Winston, Morgan, structured logging | `utils/logger.js` |
| Caching, Redis, cache strategies | `utils/cache.js` |
| Docker, Compose, CI/CD, deployment | `Dockerfile`, `docker-compose.yml`, `.github/workflows/ci.yml` |

</details>

<br />

## 🧭 Limitations and roadmap

Honest about where it stands:

- Several live sources are tech-focused, because no free public API exists for general competitions or government schemes
- Fetch scripts write JSON that is then copied into MongoDB, and uploaded posters live on the server's disk
- The free hosting tier sleeps when idle and resets its filesystem on redeploy

What comes next:

- [x] Real data from open APIs, deduplicated and credited
- [x] React frontend with auth context and protected routes
- [x] Redis caching, structured logging, Docker and CI
- [ ] Fetch scripts write directly to MongoDB, on a schedule
- [ ] Cloud storage for posters
- [ ] Email or WhatsApp deadline reminders
- [ ] AI-assisted recommendations
- [ ] Browser extension: save an opportunity from any page

<br />


## 🙏 Credits

Listings come from confs.tech, GitNation, Hack Club, CTFtime, Codeforces and Opportunity Desk. Everything belongs to its respective organisers and links back to the official page.

<div align="center">

<br />

**Discover everything. Track everything. Miss nothing.**

<sub>Built with ☕ and a lot of stickers for BEE-II · Back End Engineering</sub>

</div>