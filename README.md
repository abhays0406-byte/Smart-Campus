# 🎓 Smart Campus

A full-stack college management system built with the PERN stack (PostgreSQL, Express, React, Node.js).

## 🚀 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19 + Vite, Tailwind CSS v4, Recharts, Lucide React |
| Backend | Node.js v24, Express v5 |
| Database | PostgreSQL v18 |
| Auth | JWT + bcrypt |

---

## 👥 User Roles & Portals

| Role | Portal | Access |
|------|--------|--------|
| super_admin / college_admin | `/dashboard` | Full system management |
| director | `/director` | College-wide overview, fees, reports |
| dean | `/dean` | Academic overview, all departments |
| hod | `/hod` | Department management, teacher attendance |
| teacher | `/teacher` | Mark attendance, view timetable |
| student | `/student` | Attendance, exams, fees, timetable |
| parent | `/parent` | Child's attendance, exams, fees |

---

## 📁 Project Structure

```
Smart Campus/
├── frontend/        # React + Vite frontend
│   └── src/
│       ├── pages/   # All portal pages
│       ├── layouts/ # MainLayout, Sidebar, Navbar
│       └── services/# Axios API instance
├── backend/         # Express backend
│   └── src/
│       ├── routes/  # All API routes
│       ├── controllers/
│       ├── middleware/
│       └── config/  # DB connection
└── database/        # SQL setup & seed files
    ├── neon_setup.sql
    └── insert_*.sql
```

---

## ⚙️ Local Setup

### Prerequisites
- Node.js v18+
- PostgreSQL

### 1. Clone the repo
```bash
git clone https://github.com/abhays0406-byte/Smart-Campus.git
cd Smart-Campus
```

### 2. Backend setup
```bash
cd backend
npm install
cp .env.example .env
# Fill in your .env values
npm run dev
```

### 3. Frontend setup
```bash
cd frontend
npm install
cp .env.example .env
# Fill in your .env values
npm run dev
```

### 4. Environment Variables

**server/.env**
```
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=smart_campus
DB_USER=postgres
DB_PASSWORD=your_password
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

**client/.env**
```
VITE_API_URL=http://localhost:5000/api
```

---

## 🌐 Deployment

| Service | Platform | Free Tier |
|---------|----------|-----------|
| Frontend | [Vercel](https://vercel.com) | ✅ |
| Backend | [Render](https://render.com) | ✅ |
| Database | [Neon](https://neon.tech) | ✅ |

### Deploy Steps
1. **Neon** — Create project, import your PostgreSQL dump
2. **Render** — Connect GitHub repo, set root dir to `server`, add env variables
3. **Vercel** — Connect GitHub repo, set root dir to `client`, add `VITE_API_URL`

---

## ✨ Key Features

- **Multi-role auth** — Email, phone number, and Employee ID login support
- **Auto parent account** — When a student is added with guardian phone, parent account is auto-created
- **Live teacher attendance** — Real-time tracking of which teachers marked attendance today
- **Low attendance alerts** — Students below 75% highlighted across HOD, Dean, Director portals
- **CSV exports** — Director can download Students, Attendance, and Fees reports
- **Responsive UI** — Works on mobile and desktop

---

## 📊 Database Schema (Key Tables)

```
users, student_profiles, teacher_profiles, departments,
timetable, attendance, examinations, exam_results,
fee_structures, fee_payments, notices, guardian_student
```

---

## 🔐 Security

- Passwords hashed with bcrypt
- JWT-based authentication
- `.env` files excluded from version control
- Sensitive credentials stored as environment variables only
