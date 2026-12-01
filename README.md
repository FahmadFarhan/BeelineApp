# BeeLineApp

# 🛺 BEELINE — Smart Campus Ride Pooling

**A real-time, student-exclusive ride-pooling platform for BMSCE.**

Beeline connects students travelling along the same routes to share auto-rickshaw rides, split fares, and coordinate pickups seamlessly.

Unlike conventional ride-hailing applications, Beeline focuses on **real-time coordination, affordability, student safety, and trust** rather than managing drivers or vehicles.

---

## ✨ Key Features

- **Verified Student Access** – College email verification with OTP-based authentication and JWT authorization.
- **Route-Based Matching** – Discover students travelling along the same campus transit corridors.
- **Live Ride Pools** – Create or join shared auto rides with configurable capacity and departure times.
- **Find Me (Spot Me)** – Identify fellow riders using pickup landmarks and clothing descriptions.
- **Women-Only Mode** – Dedicated ride pools with server-enforced gender-based access control.
- **Smart Fare Splitting** – Automatic per-person fare calculation, savings estimation, and optional peak/luggage fare buffers.
- **Departure Countdown** – Live countdowns to synchronize pickups and departures.
- **Temporary Ride Chat** – Real-time group messaging, quick actions, and typing indicators for active ride members.
- **SOS Buddy** – Emergency alerts with optional location sharing and admin notifications.
- **Karma & Reputation System** – Reward reliable riders, collect peer feedback, and discourage no-shows and last-minute cancellations.
- **Ride History** – Track completed rides, individual fares, and estimated savings.
- **Notify Me Alerts** – Subscribe to a route and receive real-time notifications when a new pool becomes available.
- **Privacy-First Design** – Temporary meeting details are removed after ride completion or expiration.
- **Dark & Light Themes** – Responsive interface with customizable visual themes.

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite 8, React Router 7 |
| Styling | Vanilla CSS, CSS Custom Properties |
| Backend | Node.js 24, Express 5 |
| Database | MongoDB 9, Mongoose 9 |
| Authentication | JWT, bcryptjs, Email OTP |
| Real-time Communication | Socket.io 4.8 |
| HTTP Client | Axios |
| Icons | Lucide React |

## 🏗️ Architecture & Engineering

- **Real-Time Communication:** Socket.io room-based architecture for live lobby updates, ride coordination, chat, and emergency alerts.
- **Dual-Mode Persistence:** MongoDB with automatic JSON-file fallback when the database is unavailable.
- **Atomic Seat Booking:** MongoDB atomic updates prevent concurrent requests from exceeding ride capacity.
- **ACID Transactions:** Ride completion, karma updates, and ride history operations are handled transactionally.
- **Background Lifecycle Worker:** Automatically manages pool departure, expiration, and completion every 60 seconds.
- **Database Optimization:** Compound indexes, unique constraints, and TTL indexes for efficient queries and automatic data cleanup.
- **Security:** JWT authentication, password hashing, role-based access control, server-side Women-Only enforcement, and API rate limiting.
- **System Health Monitoring:** Live database status, active pool count, connected sockets, and server uptime.

## 👥 Admin & Governance

- Real-time SOS alert monitoring and incident resolution.
- Manage campus routes, corridor availability, and estimated fares.
- Review karma disputes and manage account restrictions.
- Privacy restrictions prevent administrators from accessing private ride conversations and active Find Me details.

## 📂 Project Structure

```text
BEELINE/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── context/
│   │   ├── services/
│   │   └── App.jsx
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── models/
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── middleware/
│   │   └── workers/
│   ├── data/
│   ├── server.js
│   └── package.json
│
└── README.md
```

## 🚀 Getting Started

**1. Clone the repository**

```bash
git clone <repository-url>
cd Beeline
```

**2. Install dependencies**

```bash
cd server
npm install

cd ../client
npm install
```

**3. Configure environment variables**

Create a `.env` file inside the server directory and configure the required database connection, JWT secret, and other environment variables.

**4. Start the backend**

```bash
cd server
npm start
```

**5. Start the frontend**

```bash
cd client
npm run dev
```

Frontend: `http://localhost:5173`

Backend: `http://localhost:5000`

## 🧪 Testing & Reliability

- End-to-end journey testing.
- Concurrent seat-booking and capacity validation.
- Authentication and rate-limiting tests.
- Background worker and automatic expiration tests.
- SOS, karma, and ride-completion validation.
- Database fallback and system health monitoring.

## 🎯 Project Objective

Beeline aims to make everyday campus commuting more affordable, coordinated, and secure by turning individual auto-rickshaw journeys into shared student experiences.

**Less waiting. Fairer fares. Safer rides. Better connections.**

---

*Built for the BMSCE student community.*
