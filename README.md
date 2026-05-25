# 🏨 Room Booking System

A full-stack room and resource booking platform built with **Next.js** (frontend) and **Express + MongoDB** (backend). It supports role-based access for **Admins** and **Cashiers**, with real-time availability tracking, calendar-based date/time selection, and automated booking confirmation emails.

---

## ✨ Features

- 📅 **Calendar booking** — visual month calendar with colour-coded availability (free / partial / full)
- 🕐 **24-hour time slots** — 30-minute granularity, with only available slots shown
- 👥 **Role-based access** — Admin and Cashier roles with different permissions
- 📧 **Email confirmations** — automatic booking confirmation sent to customers via Nodemailer
- 🔒 **Auth** — JWT-based authentication with HTTP-only cookies
- 📋 **Booking management** — create, view, and cancel bookings with a reason
- 🏢 **Resource management** — Admins can create and edit rooms, halls, and equipment
- 🌐 **Timezone-aware** — availability correctly computed for any user timezone

---

## 🛠 Tech Stack

### Frontend
| Tech | Version | Purpose |
|------|---------|---------|
| Next.js | 16 | React framework (App Router) |
| TypeScript | 5 | Type safety |
| Tailwind CSS | 4 | Styling |
| ShadCN UI | latest | UI components |
| TanStack Query | 5 | Data fetching & caching |
| date-fns | 4 | Date manipulation |
| Axios | 1 | HTTP client |

### Backend
| Tech | Version | Purpose |
|------|---------|---------|
| Express | 5 | HTTP server |
| TypeScript | 6 | Type safety |
| MongoDB + Mongoose | 9 | Database |
| JWT | 9 | Authentication |
| Nodemailer | 8 | Email notifications |
| Helmet + Rate Limiter | latest | Security |
| tsx | 4 | TypeScript runner |

---

## 📁 Project Structure

```
Room booking system/
├── frontend/                  # Next.js App Router
│   ├── app/
│   │   ├── (auth)/            # Login page
│   │   └── (dashboard)/       # Protected pages
│   │       ├── resources/     # Resource list + booking page
│   │       ├── bookings/      # Booking management
│   │       └── calendar/      # Daily timeline view
│   ├── components/ui/         # ShadCN UI components
│   └── lib/                   # axios instance, utils
│
└── backend/                   # Express REST API
    └── src/
        ├── config/            # DB connection
        ├── controllers/       # Route handlers
        ├── middleware/        # Auth, error handling
        ├── models/            # Mongoose models
        ├── routes/            # API routes
        ├── services/          # Business logic
        └── utils/             # Helpers (email, response, etc.)
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js ≥ 18
- MongoDB (local or Atlas)
- npm

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd "Room booking system"
```

### 2. Setup Backend

```bash
cd backend
cp .env.example .env
# Edit .env with your MongoDB URI, JWT secret, and email credentials
npm install
npm run dev        # starts on http://localhost:5000
```

### 3. Setup Frontend

```bash
cd frontend
npm install
npm run dev        # starts on http://localhost:3000
```

---

## ⚙️ Environment Variables

### Backend (`backend/.env`)

```env
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/room-booking
JWT_SECRET=your_jwt_secret_here
JWT_EXPIRE=7d
EMAIL_HOST=smtp.example.com
EMAIL_PORT=587
EMAIL_USER=your@email.com
EMAIL_PASS=your_email_password
```

> See [`backend/.env.example`](./backend/.env.example) for all required fields.

---

## 🔑 API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/auth/login` | Login and receive JWT cookie |
| `POST` | `/api/auth/logout` | Clear auth cookie |
| `GET`  | `/api/auth/me` | Get current logged-in user |

### Resources
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET`  | `/api/resources` | List all resources |
| `POST` | `/api/resources` | Create resource (Admin) |
| `PUT`  | `/api/resources/:id` | Update resource (Admin) |

### Bookings
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET`  | `/api/bookings` | List all bookings |
| `POST` | `/api/bookings` | Create a booking |
| `PUT`  | `/api/bookings/:id/cancel` | Cancel booking with reason |

### Availability
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET`  | `/api/availability/month` | Month-level day statuses |
| `GET`  | `/api/availability/day` | Booked time slots for a day |

---

## 👤 Roles & Permissions

| Feature | Admin | Cashier |
|---------|-------|---------|
| Login | ✅ | ✅ |
| View resources | ✅ | ✅ |
| Create / edit resources | ✅ | ❌ |
| View bookings | ✅ | ✅ |
| Create bookings | ✅ | ✅ |
| Cancel bookings | ❌ | ✅ |

---

## 📄 License

MIT
