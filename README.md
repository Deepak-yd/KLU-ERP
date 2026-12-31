# Upgrade preview: start here

Read [Implementation status](docs/IMPLEMENTATION-STATUS.md) for exactly what this increment implements and what remains. This is a separate copy of your current KLU-ERP repository. It is not a production-approved campus system.

## Run the packaged preview on Windows

Install Java 17+ and Node.js 18+. Extract the supplied ZIP. Open PowerShell in the extracted KLU-ERP folder and run:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\run-preview.ps1
````

Choose a local admin password (12+ characters). The initial username is **admin**. Open http://127.0.0.1:5173 when the frontend starts. The backend can take 30–60 seconds to initialize on first boot. The preview stores its own data in `Backend/local-preview/`, never your original MySQL database. Subsequent starts keep the same admin password; JWT sessions are regenerated. Press Ctrl+C in the preview terminal to shut down. Use fictional accounts only. The included frontend is built to proxy to the backend using the preview server.

To rebuild from source: Java 17 JDK and Maven 3.9+; `cd Backend && mvn package`; then `cd ../Frontend && npm ci && npm test && npm run build`. For the packaged same-origin preview set `VITE_API_URL` to an empty value before the build (PowerShell: `$env:VITE_API_URL = ''`). The original MySQL/gateway deployment remains below, but use the explicit `admin-bootstrap` profile with a secure password when creating a new database. Default simulated payment credentials are not enabled outside local-preview.

# KLU ERP — Campus Enterprise Resource Planning & LMS Platform

**KLU ERP** is a full-stack, role-governed university ERP and Learning Management System built with **React 18 (Vite + Tailwind CSS)**, **Java 17 / Spring Boot 3**, **Netflix Eureka Service Registry**, **Spring Cloud API Gateway**, **MySQL 8**, and **Razorpay Checkout**.

The platform standardizes campus access around **4 strictly enforced roles** (`ADMIN`, `STUDENT`, `FACULTY`, `WARDEN`) backed by customizable **Access Packages**, **per-user permission overrides**, and **administrative suspension (view-only ERP lock)** controls.

---

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Repository Structure](#repository-structure)
- [Role Model & Access Packages](#role-model--access-packages)
- [Core Feature Modules](#core-feature-modules)
- [Razorpay ERP Payment Process](#razorpay-erp-payment-process)
- [Local Setup & Running](#local-setup--running)
- [Docker Compose Deployment](#docker-compose-deployment)
- [API Endpoints Overview](#api-endpoints-overview)
- [Testing & CI](#testing--ci)

---

## Architecture Overview

```text
React 18 + Vite (:5173)
        │  HTTP + Bearer JWT
        ▼
Spring Cloud API Gateway (:8080)  ◄──▶  Netflix Eureka Registry (:8761)
  • Global JWT Validation & Header Propagation
  • Resilience4j Circuit Breakers & Fallbacks
  • Deduplicated CORS Headers
        │  lb:// discovery routing
        ▼
Spring Boot ERP Backend (:5000 monolith | :8081–:8085 microservice profiles)
  • Spring Security + RBAC Enforcement Interceptor
  • MySQL 8 (Spring Data JPA / Hibernate)
  • Razorpay SDK + HMAC-SHA256 Verification
```

### Logical Service Profiles

| Service ID | Port | Gateway Route Predicates | Domain Scope |
| :--- | :--- | :--- | :--- |
| `auth-rbac-service` | `8081` | `/api/auth/**`, `/api/rbac/**`, `/api/admin/**` | Authentication, User CRUD, Access Packages, Discipline/Suspensions, Eureka Registry View |
| `academic-exam-service` | `8082` | `/api/academic/**`, `/api/analytics/**`, `/api/dashboard/**`, `/api/lms/**`, `/api/student/**`, `/api/students/**` | Role-Scoped Dashboard, Courses & Subject Sync, Attendance, Marks & CSV Upload, LMS Materials, Student Dossiers, Hall Ticket Eligibility |
| `finance-hr-service` | `8083` | `/api/finance/**`, `/api/admissions/**`, `/api/hr/**` | Fee Ledgers, Razorpay Orders/Verify/Webhooks/Refunds, Fee Waivers, Admissions, HR Leaves & Payroll |
| `campus-klerp-service` | `8084` | `/api/services/**`, `/api/modules/**`, `/api/klerp/**`, `/api/profile/**` | Hostel Gate Passes, Library OPAC, Maintenance Tickets, No-Due Clearance, Transport, Unified Profile |
| `workflow-outbox-service` | `8085` | `/api/workflows/**` | Multi-stage Approval Chains (`W1–W17`), Escalation Sweeps & Domain Event Outbox |

All five service domains can run either as a **single unified Spring Boot process on `:5000`** (with `EUREKA_ENABLED=true` registering as `nexus-backend`) or as **five separate JVM instances on `:8081–:8085`**.

---

## Repository Structure

```text
.
├── .github/workflows/ci.yml       # GitHub Actions pipeline (Eureka, Gateway, Backend, Frontend)
├── api-gateway/                   # Spring Cloud Gateway (:8080) with JWT filter & Resilience4j
├── eureka-server/                 # Netflix Eureka Service Discovery Server (:8761)
├── Backend/                       # Spring Boot 3 / Java 17 ERP API + JPA Entities + Unit Tests
│   ├── src/main/java/com/nexus/backend/
│   │   ├── academic/              # Attendance, marks CSV upload, hall ticket compliance, registrations
│   │   ├── admissions/            # Admissions pipeline (W1)
│   │   ├── analytics/             # Role-scoped dashboard telemetry service
│   │   ├── bootstrap/             # Startup access-package seeding & admin bootstrap runners
│   │   ├── controller/            # Auth, Admin, Dashboard, Discipline, LMS, Profile, RBAC, Registry, Students, Workflows
│   │   ├── dto/                   # Request/Response Java records
│   │   ├── events/                # Domain event bus & outbox persistence
│   │   ├── finance/               # FeeLedgers, RazorpayService/Controller, Waivers, Payments
│   │   ├── governance/            # Grievance, Parent Links, Placement, Research endpoints
│   │   ├── hr/                    # Leaves & Payroll (SoD-protected)
│   │   ├── ids/                   # Institutional ID generators (YY000DDNNNN, FACDDNNNN, WRDNNNN)
│   │   ├── klerp/                 # KLERP modules, Timetable, No-Due Clearance
│   │   ├── model/                 # JPA entities (Users, Students, Faculty, Extended Profiles, Discipline, Packages, Courses, LMS)
│   │   ├── rbac/                  # AccessPackageService, PermissionMatrixService, RbacEnforcementInterceptor, SoD, Audit
│   │   ├── repository/            # Spring Data JPA repositories
│   │   ├── security/              # JWT signing/validation, Spring Security configuration
│   │   └── services/              # Hostel gate passes, library OPAC, maintenance tickets, procurement
│   └── src/main/resources/        # application.properties & microservice profile configs
├── Frontend/                      # React 18 + Vite + Tailwind CSS + Recharts + Framer Motion
│   ├── public/logo.png            # University favicon & branding logo
│   ├── src/
│   │   ├── components/            # Modular UI components grouped by domain:
│   │   │   ├── admin/             # CourseFormModal, PackageCard, PackageFormModal, PermissionMatrixTable, UserDeleteModal, UserFormModal
│   │   │   ├── auth/              # LoginForm (credential-only, no role selector)
│   │   │   ├── dashboard/         # DashboardKpiGrid, DashboardChartsSection, DashboardInsightsPanel, DashboardQuickActions, DashboardRecentActivity
│   │   │   ├── erp/               # KpiStatCard, FourGateComplianceCard, SmartDataGrid, WorkflowTrackerDrawer
│   │   │   ├── finance/           # RazorpayCheckoutModal, StudentQuickPayCard, PaymentTransactionsList
│   │   │   ├── hostel/            # GatePassList, GatePassRequestForm, HostelResidentsTable
│   │   │   ├── layout/            # SidebarNav (dynamic package-driven), TopHeader (search & theme switcher)
│   │   │   ├── lms/               # AssignmentCreateForm, MaterialEditModal, MaterialList, MaterialUploadForm
│   │   │   ├── profile/           # HeroBanner, MetricsGrid, OverviewTabs, Personal, Address, Contact, Identity, Dependents, Qualification, Discipline, Hall, PackageAccess, Security, ExtendedEditModal
│   │   │   ├── students/          # StudentInfoNav, StudentSearchBar, StudentProfilesTable, Profile/Marks/Attendance/Fee/Hostel/Discipline/Timetable/Awards views
│   │   │   └── ui/                # Badge, Card, PageHeader, SummaryStatCard
│   │   ├── context/               # RbacContext, ThemeContext
│   │   ├── layouts/               # DashboardLayout
│   │   ├── pages/                 # Separate route-level pages for View-Only vs Edit/Upload/Manage views
│   │   └── utils/                 # apiFetch client & package module route resolver
│   └── tests/                     # Node native route/shell tests
├── scripts/
│   ├── setup-maven.ps1            # Downloads/installs local Apache Maven 3.9.6 on Windows
│   └── start-cloud-stack.ps1      # Starts Eureka + ERP Services/Backend + API Gateway
├── docker-compose.yml             # Full containerized stack (MySQL, Eureka, 5 Services, Gateway, Frontend)
└── vercel.json                    # Vercel SPA rewrite configuration for Frontend
```

---

## Role Model & Access Packages

Public self-registration is disabled (`POST /api/auth/register` returns HTTP `403`). The login screen accepts **credentials only (username + password)** with no manual role dropdown; the signed JWT and `/api/rbac/me` enforce role and package permissions.

### Supported Roles

| Role | Default Package | Default Capabilities |
| :--- | :--- | :--- |
| **`ADMIN`** | `ADMIN_PACKAGE` | Full User CRUD (`ADMIN`, `STUDENT`, `FACULTY`, `WARDEN`), Access Package CRUD, per-user permission overrides, Course management, Discipline & Suspension locks, Period Locks, Audit Logs, Eureka Services monitor. |
| **`STUDENT`** | `STUDENT_PACKAGE` | **View-only** on academic modules (Records, Courses, Timetable, Attendance, Marks & Hall Ticket, LMS materials & assignments); can request Hostel Out-Passes, submit Maintenance/No-Due requests, and pay fees via Razorpay. |
| **`FACULTY`** | `FACULTY_PACKAGE` | Academic create/edit/upload capabilities (`VIEW`, `CREATE`, `EDIT`, `UPLOAD`) for attendance, marks & CSV import, course materials (multipart upload/download), assignments, plus **Student Information Hub** search. |
| **`WARDEN`** | `WARDEN_PACKAGE` | Full Hostel & Gate Pass management (approve/reject student out-passes with QR generation, inspect student residents), Maintenance ticket resolution, and Student Services approvals. |

### Dynamic Package-Driven Navigation & Page Separation

- Every permitted `ErpModule` in a user's package renders as a dedicated option in the sidebar (`SidebarNav`) and Dashboard Quick Actions (`moduleRoutes.js`).
- **View-Only vs Manage/Upload pages** are separated cleanly into distinct routes and components (for example, `/portal/student/hostel` vs `/portal/services/hostel`, `/portal/lms/materials` vs `/portal/lms/instructor/courses`, `/portal/faculty/attendance-roster` vs `/portal/faculty/attendance`, `/portal/faculty/marks-view` vs `/portal/faculty/marks`).

---

## Core Feature Modules

- **Role-Scoped Campus Dashboard (`/portal/dashboard`)**:
  - Aggregates data strictly relevant to the signed-in role via `/api/dashboard`:
    - *Student*: Personal CGPA/marks, attendance compliance, enrolled courses/materials, fee balance, and own requests.
    - *Faculty*: Department cohort attendance/marks, faculty feedback & authored modules, course activity, and LMS uploads.
    - *Warden*: Hostel block distribution, pending/approved student gate passes, and maintenance ticket status.
    - *Admin*: System-wide user mix, packages, courses, operations breakdown, and live campus feed.
- **Unified Hall & Profile (`/portal/profile`)**:
  - Role-aware summary banner, 4-card KPI grid, and 10 modular tabs: **Personal Information**, **Address Details**, **Contact Information**, **Identity Information**, **Dependents Details**, **Qualification Details**, **Discipline Issues**, **Hall & Campus**, **Package & Access**, and **Security** (self-service password change via `POST /api/profile/password`).
  - Administrators can edit extended student/staff profile details from the Profile page or `Admin -> User Management` (`Details` button).
- **Discipline Issues & ERP View-Only Suspension**:
  - Administrators can log disciplinary issues or suspend any user from **Profile -> Discipline Issues** or **Admin -> User Management (`Suspend` / `Unsuspend`)**.
  - When a user is suspended, `PermissionMatrixService` locks all ERP mutation actions (`CREATE`, `EDIT`, `UPLOAD`, `DELETE`, `APPROVE`, `EXPORT`) while retaining `VIEW` visibility so the user can still inspect their records and suspension reason, and a portal-wide View-Only banner alerts them until an Administrator lifts the suspension.
- **Student Information Hub for Faculty (`/portal/student-records`)**:
  - Combines a multi-column filterable **Student Profiles** table (`Profile ID`, `University ID`, `Department`, `Name`, `Hostel Block`, `Batch Year`, `Status`, `View` eye icon) with an interactive **University ID / Name search bar** and 13 sub-sections powered by `GET /api/students/{id}/dossier`: `Student List`, `Student Profile` (6 detail tabs), `End Exam Result`, `Internal Exam Marks`, `Student Attendance Register`, `Attendance Register Download` (CSV export), `Student CGPA`, `Student Discipline Issues`, `Fee Details By RollNo`, `Student Fee Verification`, `View Hostel Details`, `Student Timetable`, and `Awards & Achievements`.
- **Course -> Subject Auto-Sync & LMS Uploads**:
  - Creating or updating a Course in Admin or Instructor portals automatically synchronizes the linked `Subject` so it appears immediately in **Marks Entry** and **Attendance** without manual database edits.
  - Faculty/Admin can upload PDFs/documents/links via `POST /api/lms/materials` (multipart up to 20 MB), edit metadata, or upload bulk marks via CSV.
- **4-Gate Hall Ticket Compliance (`/portal/exams`) & 6-Node No-Due (`/portal/klerp/nodue`)**:
  - Live compliance verification across Attendance (`>= 75%`), Fee Balance (`= INR 0`), Library Fines, and Course Registration; automatically unlocks when Razorpay clears fees.
- **Institutional ID Formats**:
  - Students: `YY000DDNNNN` (admission year + 2-digit department code + sequence)
  - Faculty: `FACDDNNNN`
  - Wardens: `WRDNNNN`
  - Supported departments (`01–10`): Computer Science, Information Technology, Electronics & Communication, Electrical & Electronics, Mechanical, Civil, Business Administration, Pharmacy, Artificial Intelligence & Data Science, Computer Science & Information Technology.

---

## Razorpay ERP Payment Process

Students and Administrators can pay any due fee ledger item or initiate direct campus fee payments (**Tuition**, **Examination**, **Hostel**, **Transport**, **Library Fine**, **Certification**) through a transparent multi-stage Razorpay workflow:

1. **Fee Trigger**: Open `/portal/finance/fees` directly or follow pre-filled links from **My Hostel**, **Transport**, **Library OPAC**, **No-Due Clearance**, or **Exam Hall Ticket**. If a student has an active `Student.feeDue` balance without an open ledger demand, `GET /api/finance/fees` automatically prepares an open `SEMESTER TUITION FEE` item.
2. **Order Creation (`POST /api/finance/razorpay/create-order` or `/quick-order`)**: Generates a `CREATED` `PaymentTransaction` and Razorpay order ID (supports live Razorpay keys via `RAZORPAY_KEY_ID`/`RAZORPAY_KEY_SECRET` or explicit local-preview Test Gateway mode when using default `rzp_test_NexusErp2026`). Suspended accounts are blocked from initiating transactions.
3. **Interactive Checkout (`RazorpayCheckoutModal`)**:
   - **Step 1 (Order & Method)**: Review order/student summary and pick **UPI / QR**, **Credit/Debit Card**, **NetBanking**, or **Wallets**.
   - **Step 2 (Processing & Verification)**: Executes `POST /api/finance/razorpay/verify` with HMAC-SHA256 signature verification, updating step indicators in real time (or records failures/cancellations via `POST /api/finance/razorpay/fail`).
   - **Step 3 (Receipt & Auto-Sync)**: Captures payment, marks `FeeLedger` as `PAID`/`PARTIAL`, recalculates `Student.feeDue`, updates 6-node `NoDueClearance` (`ACCOUNTS`), publishes a `FEE_PAYMENT_RECEIVED` event, and offers a downloadable GST Receipt.
4. **Webhooks, Waivers (W5) & Refunds (W6)**:
   - Supports Razorpay webhook verification at `/api/finance/razorpay/webhook` (`X-Razorpay-Signature`), student waiver requests (W5), and Segregation-of-Duties-protected Razorpay refunds (W6).

---

## Local Setup & Running

### Prerequisites

- **Java 17** and **Apache Maven 3.9+** (`scripts/setup-maven.ps1` installs Maven 3.9.6 under `%USERPROFILE%\.maven` on Windows if needed)
- **MySQL 8** running on `localhost:3306` with database `nexus_erp`:
  ```sql
  CREATE DATABASE IF NOT EXISTS nexus_erp
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_0900_ai_ci;
  ```
- **Node.js 18/20+** and **npm**

### Option A: Full Cloud Stack (Eureka + Backend + API Gateway + Vite)

In PowerShell, provide your MySQL password and a shared runtime `APP_JWT_SECRET`, then launch the stack using `scripts/start-cloud-stack.ps1`:

```powershell
$env:SPRING_DATASOURCE_USERNAME = "root"
$env:SPRING_DATASOURCE_PASSWORD = Read-Host "MySQL password"

$bytes = New-Object byte[] 32
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$env:APP_JWT_SECRET = [Convert]::ToBase64String($bytes)
$rng.Dispose()

# Start Eureka (:8761), unified ERP Backend (:5000 registered with Eureka), and API Gateway (:8080)
.\scripts\start-cloud-stack.ps1 -SingleBackend
```

*(Omit `-SingleBackend` to launch all 5 microservice Spring profiles on ports `8081–8085` instead of the unified `:5000` backend.)*

Start the Frontend pointing at the API Gateway (`:8080`):

```powershell
cd Frontend
npm ci
$env:VITE_API_URL = "http://localhost:8080"
npm run dev
```

Open:
- **ERP Frontend**: `http://localhost:5173`
- **API Gateway**: `http://localhost:8080`
- **Eureka Dashboard**: `http://localhost:8761`

### Option B: Lightweight Monolith (Backend `:5000` + Vite `:5173`)

If you do not need Eureka/Gateway locally, leave `EUREKA_ENABLED` at its default (`false`):

```powershell
cd Backend
$env:SPRING_DATASOURCE_USERNAME = "root"
$env:SPRING_DATASOURCE_PASSWORD = Read-Host "MySQL password"
mvn spring-boot:run
```

Then in a second terminal:

```powershell
cd Frontend
npm ci
npm run dev
```

By default, `Frontend/src/config.js` falls back to `http://localhost:5000` when `VITE_API_URL` is unset.

### Initial Admin Access & Environment Variables

- **Startup Seeders**:
  - `AccessPackageBootstrapInitializer` (`@Order(1)`) automatically provisions the 4 system packages (`ADMIN_PACKAGE`, `STUDENT_PACKAGE`, `FACULTY_PACKAGE`, `WARDEN_PACKAGE`).
  - `AdminBootstrapInitializer` (`@Order(2)`) creates the initial `admin` account (`username: admin`, initial local setup password `123`) when the `Users` table is empty. Change the password after first sign-in from **Profile -> Security**.
  - Alternatively, use the `admin-bootstrap` profile with `KLU_ERP_ADMIN_PASSWORD` (12+ characters) to seed an admin with a custom password.
- **Key Environment Variables**:
  - `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`
  - `APP_JWT_SECRET` (32+ byte secret shared between Backend and API Gateway)
  - `EUREKA_ENABLED` (`true`/`false`), `EUREKA_URI` (`http://localhost:8761/eureka/`), `GATEWAY_URL` (`http://localhost:8080`)
  - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
  - `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM`, `FRONTEND_URL` (for password-reset email links)
  - `APP_UPLOAD_DIR` (defaults to `uploads/materials`)

---

## Docker Compose Deployment

Launch MySQL, Eureka Server, all 5 microservice containers, API Gateway, and Nginx Frontend together:

```powershell
docker compose up --build -d
```

- Frontend (Nginx): `http://localhost:5173` (proxies `/api/` internally to `api-gateway:8080`)
- API Gateway: `http://localhost:8080`
- Eureka Server: `http://localhost:8761`

---

## API Endpoints Overview

- **Auth & RBAC**: `POST /api/auth/login`, `POST /api/auth/password-reset/request`, `POST /api/auth/password-reset/confirm`, `GET /api/rbac/me`, `/api/rbac/duty-tags`, `/api/rbac/period-locks`, `GET /api/rbac/audit-logs`
- **Admin Governance**: `/api/admin/users`, `/api/admin/courses`, `/api/admin/modules`, `/api/admin/packages`, `GET /api/admin/overview`, `GET /api/admin/eureka`, `/api/admin/discipline` (issues, user suspension, extended profiles)
- **Dashboard & Profile**: `GET /api/dashboard` (alias `/api/analytics`), `GET /api/profile/me`, `POST /api/profile/password`
- **Students & Academics**: `GET /api/students?query=`, `GET /api/students/{id}/dossier`, `GET /api/students/me/**`, `/api/academic/subjects`, `/api/academic/attendance`, `/api/academic/marks`, `/api/academic/marks/upload-csv`, `GET /api/academic/hall-ticket`, `/api/academic/registrations`
- **LMS**: `/api/lms/courses`, `/api/lms/materials` (multipart upload/download), `/api/lms/assignments`
- **Finance & Razorpay**: `/api/finance/fees`, `/api/finance/waivers`, `POST /api/finance/razorpay/create-order`, `POST /api/finance/razorpay/quick-order`, `POST /api/finance/razorpay/verify`, `POST /api/finance/razorpay/fail`, `GET /api/finance/razorpay/receipt/{receiptNo}`, `GET /api/finance/razorpay/transactions`, `POST /api/finance/razorpay/refund`, `POST /api/finance/razorpay/webhook`
- **Hostel, Services & Workflows**: `/api/services/hostel/**`, `/api/services/library/**`, `/api/services/maintenance/**`, `/api/klerp/**`, `/api/workflows/**`

---

## Testing & CI

Run all verification suites locally:

```powershell
# Eureka & API Gateway compilation
cd eureka-server && mvn test-compile
cd ..\api-gateway && mvn test-compile

# ERP Backend unit test suite (22 tests across 10 suites)
cd ..\Backend && mvn test

# Frontend tests & production bundle
cd ..\Frontend
npm test
npm run build
```

GitHub Actions (`.github/workflows/ci.yml`) runs these checks automatically on every push and pull request targeting `main` or `master`.

### Populated private demonstration

This public source release intentionally excludes all prepared demo database snapshots and example account credentials. Use the local-preview profile and set your own admin password and JWT secret. The smoke scripts create fictional data only in an explicitly configured local test environment.
