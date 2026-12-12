# OneSpace – College Facility Issue Reporting & Campus Management System

OneSpace is a full-stack web application built with **React (Vite)**, **Spring Boot**, **Spring Security (JWT)**, **Spring Data JPA / Hibernate**, and **PostgreSQL** (`onespace_db`).

## Repository Structure

- `backend/` — Spring Boot REST API (port `8081`)
- `frontend-copy/` — React + Vite SPA (port `5173`)

## Prerequisites

- **Java 26** (or JDK matching `backend/pom.xml`)
- **Maven** (or included Maven Wrapper `backend/mvnw.cmd` / `backend/mvnw`)
- **PostgreSQL** running on `localhost:5432` with database `onespace_db`
- **Node.js** (v22+) & **npm**

## 1. Database Setup

Ensure PostgreSQL is running and the database exists:

```sql
CREATE DATABASE onespace_db;
```

Hibernate (`spring.jpa.hibernate.ddl-auto=update`) updates tables cleanly without dropping existing data. On startup, `ApplicationConfig` ensures roles (`STUDENT`, `STAFF`, `ADMIN`), default categories, venues, equipment, timetable entries, and default `active` / `approval_status` values exist without hardcoding account credentials in source code.

## 2. Backend Configuration (Credentials & Secrets)

Database passwords, JWT secrets, and initial admin bootstrap credentials are **never** hardcoded in tracked files. Configure them via **environment variables** or an uncommitted `backend/application-local.properties` file:

### Option A: Local properties file (gitignored)

```powershell
Copy-Item backend/application-local.properties.example backend/application-local.properties
```

Edit `backend/application-local.properties`:

```properties
spring.datasource.password=YOUR_POSTGRES_PASSWORD
app.jwt.secret=REPLACE_WITH_AT_LEAST_32_CHARACTER_RANDOM_SECRET_KEY
# Optional first-admin bootstrap (used only if no ADMIN account exists yet):
app.admin.bootstrap-email=admin@onespace.edu
app.admin.bootstrap-password=REPLACE_WITH_STRONG_ADMIN_PASSWORD
app.admin.bootstrap-name=Campus Administrator
app.admin.bootstrap-id=ADM-0001
```

### Option B: Environment variables

```powershell
$env:DB_PASSWORD = "YOUR_POSTGRES_PASSWORD"
$env:JWT_SECRET = "REPLACE_WITH_AT_LEAST_32_CHARACTER_RANDOM_SECRET_KEY"
# Optional first-admin bootstrap (when no ADMIN user exists yet):
$env:ADMIN_BOOTSTRAP_EMAIL = "admin@onespace.edu"
$env:ADMIN_BOOTSTRAP_PASSWORD = "REPLACE_WITH_STRONG_ADMIN_PASSWORD"
$env:ADMIN_BOOTSTRAP_NAME = "Campus Administrator"
$env:ADMIN_BOOTSTRAP_ID = "ADM-0001"
```

Optional overrides: `DB_URL` (default `jdbc:postgresql://localhost:5432/onespace_db`), `DB_USERNAME` (default `postgres`), `JWT_EXPIRATION_MS` (default `86400000`).

## 3. Running the Backend

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

The backend runs on `http://localhost:8081`.

## 4. Installing & Running the Frontend

```powershell
cd frontend-copy
npm install
npm run dev
```

*(Optional: copy `frontend-copy/.env.example` to `frontend-copy/.env` to customize `VITE_API_BASE_URL`.)*

The React development server runs on `http://localhost:5173`.

## 5. Role-Based Registration & Account Flows

- **Initial Admin (`/login/admin` -> `/admin/dashboard`):** One initial `ADMIN` account is seeded automatically on startup from environment variables (`ADMIN_BOOTSTRAP_EMAIL` / `ADMIN_USERNAME` and `ADMIN_BOOTSTRAP_PASSWORD` / `ADMIN_PASSWORD`) or uncommitted `backend/application-local.properties`, and logs in immediately with email or Admin identifier (`ADM-001`).
- **Staff Registration & Admin Approval (`/register/staff`, `/login/staff` -> `/staff/dashboard`):** Staff members independently submit their own registration request (`POST /api/auth/register-staff`), which creates a `PENDING` `STAFF` account and notifies the Admin (`GET /api/admin/staff-requests/notifications`). Applicants can check their registration status at any time (`GET /api/auth/staff-status?email=...`), and Admin reviews and clicks **Approve** (`PATCH /api/admin/staff-requests/{id}/approve`) or **Reject** (`PATCH /api/admin/staff-requests/{id}/reject`) under **Admin Dashboard → Staff Management → Pending Registration Requests**.
- **Student Registration & Login (`/register/student`, `/login/student` -> `/student-dashboard`):** Students register independently (`POST /api/auth/register`) and access only Student Portal features.

## 6. Running Tests & Checks

### Backend Unit & Integration Tests

```powershell
cd backend
.\mvnw.cmd test
```

*(In offline/restricted environments with pre-cached Maven dependencies, use `.\mvnw.cmd -o test`.)*

### Frontend Lint & Production Build

```powershell
cd frontend-copy
npm run lint
npm run build
```

## Key Integrated API Endpoints

- **Auth:** `POST /api/auth/register`, `POST /api/auth/register-staff`, `GET /api/auth/staff-status`, `POST /api/auth/login`
- **Admin Staff Requests (`ADMIN`):** `GET /api/admin/staff-requests`, `GET /api/admin/staff-requests/summary`, `GET /api/admin/staff-requests/notifications`, `PATCH /api/admin/staff-requests/{id}/approve`, `PATCH /api/admin/staff-requests/{id}/reject`
- **Users & Staff:** `GET/PUT /api/users/profile`, `PUT /api/users/change-password`, `GET /api/users` (Admin), `GET /api/users/staff` (Admin), `PATCH /api/users/staff/{id}/status` (Admin)
- **Complaints / Issues:** `POST /api/issues`, `GET /api/issues`, `GET /api/issues/stats`, `GET /api/issues/{id}`, `POST /api/issues/{id}/assign` (Admin), `PATCH /api/issues/{id}/priority` (Admin), `PATCH /api/issues/{id}/status` (Admin/Staff), `GET /api/issues/{id}/history`
- **Reference Data:** `GET /api/categories`, `GET /api/venues`, `GET /api/equipment`
- **Bookings:** `POST /api/bookings`, `GET /api/bookings`, `GET /api/bookings/my`, `PATCH /api/bookings/{id}/status` (Admin), `PATCH /api/bookings/{id}/cancel`
- **Timetable & Notifications:** `GET/POST /api/timetable`, `PATCH /api/timetable/{id}/room` (Admin), `GET/POST /api/timetable/notifications`
