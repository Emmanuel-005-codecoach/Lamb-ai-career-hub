# LAMB — AI Career Hub (MERN Stack)

**LAMB (AI Career Hub)** is a full-stack MERN (MongoDB, Express.js, React, Node.js) career platform built for students, freshers, and recruiters. It preserves the original LAMB branding, colors, logo, and Bootstrap 5 layout while adding persistent MongoDB storage, JWT authentication, role-based access control, a structured resume builder with PDF export, and server-side AI career coaching.

---

## Key Features

- **Authentication & Role-Based Access Control:**
  - Registration and login with `bcryptjs` password hashing and JWT tokens.
  - Distinct **Student / Fresher** and **Recruiter** roles with protected routes and server-side authorization.
- **Role-Aware Dashboard:**
  - Students view application counts, saved resumes, interview sessions, recent applications, and skill-matched job recommendations.
  - Recruiters view posted jobs, open positions, applicant totals, shortlisted counts, and recent candidates.
- **Jobs Portal & Applications:**
  - Browse, search, and filter jobs by keyword, location, and type.
  - Students apply to open positions with optional saved resumes and cover notes (duplicate applications prevented).
  - Recruiters create, edit, close/reopen, and delete their job postings and manage applicant statuses (`applied`, `shortlisted`, `interview`, `rejected`, `hired`).
- **Community Feed:**
  - Publish posts with categories and tags, toggle likes, add comments, and delete own posts—all persisted in MongoDB.
- **User Profile:**
  - Edit headline, bio, location, company/phone, skills, education, projects, and update account password.
- **Resume Builder & PDF Export:**
  - Create, edit, and store multiple structured resumes in MongoDB with a live ATS-friendly preview and browser print/PDF export (`@media print`).
- **AI Career Assistant & Interview Preparation:**
  - Server-side integration with **Google Gemini** or **OpenAI** (API keys never exposed to the browser) for career recommendations, skill gap analysis, saved resume feedback, interview question generation, and answer evaluation.
- **About & Contact Pages:**
  - Responsive informational page and a validated contact form stored in MongoDB.

---

## Project Structure

```text
AI CAREER HUB/
├── package.json              # Root helper scripts
├── README.md
├── (original static HTML/CSS/JS prototype files preserved untouched)
├── server/                   # Node.js + Express + Mongoose backend
│   ├── .env.example
│   ├── package.json
│   ├── src/
│   │   ├── app.js            # Express app setup, middleware, routes
│   │   ├── index.js          # MongoDB connection & server entrypoint
│   │   ├── config/           # DB and environment helpers
│   │   ├── models/           # User, Job, Application, Post, Resume, InterviewSession, ContactMessage
│   │   ├── middleware/       # JWT auth, role guards, error handler
│   │   ├── services/         # Server-side Gemini / OpenAI AI client
│   │   ├── controllers/      # Route handlers
│   │   ├── routes/           # REST API routers
│   │   └── seed/seedData.js  # Idempotent sample data seeder
│   └── tests/                # Automated API & DB integration tests
└── client/                   # React + Vite + React Router + Bootstrap 5
    ├── public/images/        # Preserved LAMB logo & hero illustration
    ├── vite.config.js        # Proxies /api requests to Express (:5000)
    └── src/
        ├── api/client.js     # Fetch wrapper with Bearer JWT handling
        ├── context/          # AuthContext
        ├── components/       # Navbar, Footer, ProtectedRoute, JobCard, PostCard, StatusAlert
        └── pages/            # Landing, Login, Register, Dashboard, Jobs, JobDetails,
                              # Feed, Profile, ResumeBuilder, AIAssistant, InterviewPrep, About, Contact
```

---

## Prerequisites

- **Node.js** v18+ (tested with Node v24.18.0) and **npm**
- **MongoDB** (either [MongoDB Community Server](https://www.mongodb.com/try/download/community) running locally, or a free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) cluster URI)
- **Optional (for AI Features):** A **Google Gemini API key** (`GEMINI_API_KEY`) or **OpenAI API key** (`OPENAI_API_KEY`)

---

## Installation & Setup

### 1. Install Dependencies

From the project root (`e:\AI CAREER HUB`):

```bash
npm run install:all
```

*(On Windows PowerShell if `npm.ps1` script execution is restricted, run `npm.cmd run install:all`.)*

### 2. Configure Environment Variables

Create `server/.env` from `server/.env.example`:

```bash
cp server/.env.example server/.env
```

Edit `server/.env`:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

# Local MongoDB or MongoDB Atlas connection string
MONGODB_URI=mongodb://127.0.0.1:27017/lamb_career_hub

# Long random secret string for signing JWT tokens
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRES_IN=7d

# Server-Side AI Configuration (choose gemini or openai)
AI_PROVIDER=gemini
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash

# Or use OpenAI instead:
# AI_PROVIDER=openai
# OPENAI_API_KEY=your_openai_api_key_here
# OPENAI_MODEL=gpt-4o-mini
```

> **Note on AI Keys:** All AI API calls run exclusively on the Express server. If neither `GEMINI_API_KEY` nor `OPENAI_API_KEY` is configured, `/api/ai/status` reports `configured: false` and AI endpoints return HTTP `503` with clear setup instructions rather than generating fake responses.

### 3. Seed Sample Data (Optional)

Once MongoDB is running and `server/.env` is configured, populate sample accounts, jobs, posts, and a starter resume:

```bash
npm run seed
```

Demo credentials created by the seeder (all passwords: `Password@123`):
- **Student:** `student@lamb.dev`
- **Recruiter 1:** `recruiter@lamb.dev`
- **Recruiter 2:** `hiring@cloudscale.dev`

### 4. Run the Application (Development)

Open two terminals in the project root:

**Terminal 1 — Backend API (`http://localhost:5000`):**
```bash
npm run dev:server
```

**Terminal 2 — React Frontend (`http://localhost:5173`):**
```bash
npm run dev:client
```

Then open `http://localhost:5173` in your browser.

### Production Build

```bash
npm run build:client
NODE_ENV=production npm --prefix server start
```

When `NODE_ENV=production` and `client/dist` exists, Express serves the compiled React frontend and API together on `PORT`.

---

## Running Tests

Run the automated backend integration test suite (uses `mongodb-memory-server` and `supertest`, no external DB required):

```bash
npm run test:server
```

---

## Troubleshooting

- **`querySrv ECONNREFUSED _mongodb._tcp.<cluster>.mongodb.net` on Windows:**
  - Your router/ISP DNS server is refusing SRV DNS lookups used by `mongodb+srv://` URIs.
  - `server/src/config/db.js` automatically retries SRV connections using `8.8.8.8` and `1.1.1.1`. You can also fix it by setting Windows IPv4 DNS to `8.8.8.8` / `1.1.1.1` (then running `ipconfig /flushdns`), or by copying the standard `mongodb://...` (non-SRV) connection string from MongoDB Atlas **Connect → Drivers** (selecting an older Node.js driver version).
  - Also ensure your IP address (or `0.0.0.0/0` for development) is allowed under **MongoDB Atlas → Network Access**.

---

## REST API Reference

### Health & Contact
- `GET /api/health` — API health check
- `POST /api/contact` — Save contact inquiry to MongoDB

### Auth & Profile
- `POST /api/auth/register` — Register `student` or `recruiter` account
- `POST /api/auth/login` — Authenticate and receive JWT
- `GET /api/auth/me` — Get current authenticated user *(Protected)*
- `PUT /api/auth/password` — Change account password *(Protected)*
- `GET /api/users/profile` — Get current user profile *(Protected)*
- `PUT /api/users/profile` — Update bio, skills, education, projects *(Protected)*
- `GET /api/users/:id` — Public profile summary
- `GET /api/dashboard` — Role-tailored dashboard stats & lists *(Protected)*

### Jobs & Applications
- `GET /api/jobs` — Search & filter jobs (`search`, `location`, `jobType`, `status`, `mine`)
- `GET /api/jobs/:id` — Job details & current student's application status
- `POST /api/jobs` — Create job *(Recruiter only)*
- `PUT /api/jobs/:id` — Update job *(Recruiter owner only)*
- `DELETE /api/jobs/:id` — Delete job & applications *(Recruiter owner only)*
- `POST /api/jobs/:id/apply` — Submit job application *(Student only)*
- `GET /api/applications/me` — List student's applications *(Student only)*
- `GET /api/jobs/:id/applications` — List job applicants *(Recruiter owner only)*
- `PATCH /api/applications/:id/status` — Update application status *(Recruiter owner only)*

### Community Feed
- `GET /api/posts` — List posts (`search`, `category`)
- `POST /api/posts` — Publish post *(Protected)*
- `POST /api/posts/:id/like` — Toggle like *(Protected)*
- `POST /api/posts/:id/comments` — Add comment *(Protected)*
- `DELETE /api/posts/:id` — Delete post *(Author only)*

### Resumes
- `GET /api/resumes` — List saved resumes *(Protected)*
- `POST /api/resumes` — Create resume *(Protected)*
- `GET /api/resumes/:id` — Get resume *(Owner only)*
- `PUT /api/resumes/:id` — Update resume *(Owner only)*
- `DELETE /api/resumes/:id` — Delete resume *(Owner only)*

### AI Career Assistant & Interview Prep
- `GET /api/ai/status` — Check whether server AI key is configured
- `POST /api/ai/recommendations` — Generate career role recommendations & roadmap *(Protected)*
- `POST /api/ai/skill-suggestions` — Analyze missing skills for a target role *(Protected)*
- `POST /api/ai/resume-feedback` — Generate ATS feedback and persist on saved resume *(Protected)*
- `POST /api/ai/interview-questions` — Generate & save practice `InterviewSession` *(Protected)*
- `GET /api/ai/interview-sessions` — List saved interview sessions *(Protected)*
- `POST /api/ai/interview-sessions/:sessionId/evaluate` — Evaluate & score an answer *(Protected)*
- `DELETE /api/ai/interview-sessions/:sessionId` — Delete interview session *(Owner only)*
