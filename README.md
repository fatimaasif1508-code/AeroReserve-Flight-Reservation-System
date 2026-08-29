# ✈️ AeroReserve — Flight Reservation System

A modern full-stack **flight reservation and airline management system** built with React, TypeScript, Node.js, Express, and MongoDB, featuring an **AI-powered travel assistant** and role-based dashboards for passengers, staff, and administrators.

> **Project Lead:** Fatima Asif
> **Team:** Tuba Jameel & Zubia Naeem

---

## 🌟 Overview

**AeroReserve** is a full-stack airline reservation platform designed to provide a seamless experience for passengers while supporting airline staff and administrators with essential management tools.

Passengers can search and book flights, select seats, manage bookings, cancel reservations, request refunds, check in online, and access their boarding passes.

The system also provides dedicated dashboards for **Staff** and **Administrators**, allowing them to manage flights, passengers, bookings, refunds, and airline operations.

An integrated **AI Travel Assistant** provides conversational assistance for flight and booking-related queries.

---

## ✨ Features

### 👤 Passenger

* 🔐 User registration and login
* ✈️ Search available flights
* 🛫 View flight details
* 💺 Interactive seat selection
* 🎫 Book flights
* 🔄 Return flight booking
* 💳 Payment management
* 📋 View personal bookings
* 🔎 Search booking using PNR
* ❌ Cancel bookings
* 💰 Refund management
* 🛂 Online check-in
* 🎟️ Digital boarding pass
* 🔔 Notifications
* 🌤️ Destination weather information
* 🤖 AI Travel Assistant
* 👤 Profile management

### 👨‍💼 Administrator

* 📊 Admin dashboard
* 👥 User management
* 🔐 Role management
* ✈️ Flight management
* ➕ Add flights
* ✏️ Update flights
* ❌ Cancel flights
* 📋 Booking management
* 💰 Revenue statistics
* 📈 Booking analytics
* 🛫 Popular route analysis
* 💵 Refund management

### 👷 Staff

* 📅 View today's flights
* ✈️ Search and view flights
* 👥 Passenger manifest
* 🎫 Booking verification
* 🛫 Passenger boarding
* 🌤️ Weather information
* 📋 Flight operational information

### 🤖 AI Travel Assistant

The integrated AI assistant helps users interact with AeroReserve using natural language.

It can assist with:

* Flight searches
* Flight information
* Booking-related queries
* User booking information
* Travel-related questions

The assistant is designed to use application data when operational information is required.

---

## 🛠️ Tech Stack

### Frontend

* **React**
* **TypeScript**
* **Vite**
* **React Router**
* **Tailwind CSS**
* **shadcn/ui**
* **Radix UI**
* **Framer Motion**
* **Lucide React**
* **React Hook Form**
* **Zod**
* **Recharts**
* **Sonner**

### Backend

* **Node.js**
* **Express.js**
* **MongoDB**
* **Mongoose**
* **JWT**
* **bcryptjs**
* **CORS**
* **dotenv**

### AI

* **Groq API**
* AI-powered travel assistant

### Development & Deployment

* **Docker**
* **npm**
* **ESLint**
* **PostCSS**
* **Autoprefixer**

---

## 🏗️ System Architecture

```text
                         ┌─────────────────────┐
                         │     AeroReserve      │
                         │ Flight Reservation   │
                         │       System         │
                         └──────────┬──────────┘
                                    │
                    ┌───────────────┴───────────────┐
                    │                               │
             ┌──────▼───────┐               ┌──────▼───────┐
             │   Frontend   │               │    Backend    │
             │ React + TS   │◄──── REST ───►│ Node + Express│
             │ Vite +       │     API       │               │
             │ Tailwind CSS │               └──────┬────────┘
             └──────────────┘                      │
                                                   │
                                           ┌───────▼────────┐
                                           │    MongoDB     │
                                           │    Database    │
                                           └────────────────┘

                              ┌─────────────────┐
                              │  AI Assistant   │
                              │    Groq API     │
                              └─────────────────┘
```

---

## 📁 Project Structure

```text
AeroReserve/
│
├── public/
│
├── src/
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Footer.tsx
│   │   │   └── Navbar.tsx
│   │   │
│   │   ├── ui/
│   │   ├── AITravelAssistant.tsx
│   │   ├── BoardingPass.tsx
│   │   ├── FlightCard.tsx
│   │   ├── NotificationBell.tsx
│   │   ├── SearchWidget.tsx
│   │   ├── SeatMap.tsx
│   │   ├── StatusBadge.tsx
│   │   └── WeatherCard.tsx
│   │
│   ├── context/
│   │   └── AuthContext.tsx
│   │
│   ├── hooks/
│   │   ├── use-mobile.ts
│   │   └── useAirports.ts
│   │
│   ├── lib/
│   │   ├── api.ts
│   │   ├── format.ts
│   │   └── utils.ts
│   │
│   ├── pages/
│   │   ├── Admin.tsx
│   │   ├── Auth.tsx
│   │   ├── Booking.tsx
│   │   ├── CheckIn.tsx
│   │   ├── Dashboard.tsx
│   │   ├── FlightStatus.tsx
│   │   ├── Home.tsx
│   │   ├── Search.tsx
│   │   └── Staff.tsx
│   │
│   ├── App.tsx
│   ├── App.css
│   ├── index.css
│   └── main.tsx
│
├── server/
│   ├── routes/
│   │   ├── admin.js
│   │   ├── ai.js
│   │   ├── auth.js
│   │   ├── bookings.js
│   │   ├── flights.js
│   │   ├── helpers.js
│   │   └── staff.js
│   │
│   ├── db.js
│   ├── index.js
│   ├── middleware.js
│   ├── models.js
│   ├── seed.js
│   ├── utils.js
│   └── warmup.js
│
├── Dockerfile
├── .dockerignore
├── .gitignore
├── eslint.config.js
├── package.json
├── package-lock.json
├── postcss.config.js
├── tailwind.config.js
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## 🔐 Authentication & Authorization

AeroReserve uses authentication and role-based authorization to protect different areas of the application.

### Passenger

Passengers can:

* Search flights
* Create bookings
* Manage reservations
* Check in
* View boarding passes
* Manage their profile

### Staff

Staff members can:

* View flights
* Access passenger manifests
* Verify bookings
* Manage passenger boarding

### Admin

Administrators can:

* Manage users
* Manage roles
* Manage flights
* Manage bookings
* Manage refunds
* View analytics

### User Roles

```text
passenger
staff
admin
```

---

## 🔄 Main Application Routes

| Route            | Description          |
| ---------------- | -------------------- |
| `/`              | Home page            |
| `/auth`          | Login & registration |
| `/search`        | Search flights       |
| `/booking`       | Flight booking       |
| `/check-in`      | Online check-in      |
| `/flight-status` | Flight status        |
| `/dashboard`     | Passenger dashboard  |
| `/admin`         | Admin dashboard      |
| `/staff`         | Staff dashboard      |

---

## 🔌 Backend API

### Authentication

```text
POST /api/auth/register
POST /api/auth/login
POST /api/auth/google
POST /api/auth/verify
POST /api/auth/resend-verification
POST /api/auth/forgot
POST /api/auth/reset
GET  /api/auth/me
PUT  /api/auth/me
```

### Flights

```text
GET  /api/airports
GET  /api/flights/search
GET  /api/flights/status-board
GET  /api/flights/:id

GET  /api/admin/flights
POST /api/admin/flights
PUT  /api/admin/flights/:id
POST /api/admin/flights/:id/cancel
```

### Bookings

```text
POST /api/bookings
GET  /api/bookings/my
GET  /api/bookings/:pnr
POST /api/bookings/:pnr/cancel
POST /api/bookings/:pnr/checkin
```

### Payments & Notifications

```text
GET /api/payments/my
GET /api/notifications
PUT /api/notifications/read
```

### Admin

```text
GET    /api/admin/stats
GET    /api/admin/users
PUT    /api/admin/users/:id/role
DELETE /api/admin/users/:id
GET    /api/admin/bookings
GET    /api/admin/refunds
PUT    /api/admin/refunds/:bookingId
```

### Staff

```text
GET  /api/weather/:city
GET  /api/staff/today
GET  /api/staff/flights
GET  /api/staff/flight/:id/manifest
POST /api/staff/verify
POST /api/staff/board
```

### AI Assistant

```text
POST /api/ai/chat
```

### Health Check

```text
GET /api/health
```

---

## ⚙️ Installation & Setup

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR-USERNAME/AeroReserve-Flight-Reservation-System.git
```

Navigate into the project:

```bash
cd AeroReserve-Flight-Reservation-System
```

---

### 2. Install Dependencies

```bash
npm install
```

---

### 3. Configure Environment Variables

Create a `.env` file in the project root.

```env
MONGODB_URI=your_mongodb_connection_string
PORT=4000
NODE_ENV=development
GROQ_API_KEY=your_groq_api_key
```

### Environment Variables

| Variable       | Description                         |
| -------------- | ----------------------------------- |
| `MONGODB_URI`  | MongoDB database connection string  |
| `PORT`         | Backend server port                 |
| `NODE_ENV`     | Application environment             |
| `GROQ_API_KEY` | API key for the AI travel assistant |

---

## ⚠️ Security

**Never commit your `.env` file to GitHub.**

Make sure your `.gitignore` contains:

```gitignore
.env
.env.local
.env.*.local
node_modules/
dist/
```

Instead, create:

```text
.env.example
```

with placeholder values:

```env
MONGODB_URI=
PORT=4000
NODE_ENV=development
GROQ_API_KEY=
```

---

## ▶️ Running the Application

### Start Backend

```bash
npm run dev:server
```

Backend:

```text
http://localhost:4000
```

### Start Frontend

Open another terminal:

```bash
npm run dev
```

The Vite development server will provide the frontend URL, normally:

```text
http://localhost:5173
```

---

## 🏭 Production Build

Build the frontend:

```bash
npm run build
```

Start the production server:

```bash
npm start
```

---

## 🐳 Docker

Build the Docker image:

```bash
docker build -t aeroreserve .
```

Run the container:

```bash
docker run -p 4000:4000 --env-file .env aeroreserve
```

---

## 🧪 Available Scripts

| Command              | Purpose                           |
| -------------------- | --------------------------------- |
| `npm run dev`        | Start frontend development server |
| `npm run dev:server` | Start backend development server  |
| `npm run build`      | Build production frontend         |
| `npm start`          | Start production server           |
| `npm run lint`       | Run ESLint                        |
| `npm run preview`    | Preview production build          |

---

## 🗄️ Database

AeroReserve uses **MongoDB** as its primary database with **Mongoose** for data modeling.

The backend manages important application entities such as:

* Users
* Flights
* Bookings
* Payments
* Notifications
* Refunds

The project also includes database seeding functionality for populating initial application data.

---

## 💳 Booking Workflow

```text
Search Flights
      │
      ▼
Select Flight
      │
      ▼
Select Seats
      │
      ▼
Enter Passenger Details
      │
      ▼
Payment
      │
      ▼
Booking Confirmation
      │
      ▼
PNR Generated
      │
      ├──────────────► Manage Booking
      │
      ├──────────────► Cancel / Refund
      │
      └──────────────► Online Check-in
                              │
                              ▼
                       Boarding Pass
```

---

## 🤖 AI Travel Assistant Workflow

```text
             User Question
                   │
                   ▼
          AI Travel Assistant
                   │
                   ▼
           Request Processing
                   │
          ┌────────┴────────┐
          │                 │
          ▼                 ▼
    Flight Search      Booking Data
          │                 │
          └────────┬────────┘
                   ▼
           Application Data
                   │
                   ▼
             AI Response
```

---

## 📊 Admin Dashboard

The administrator dashboard provides centralized airline management and analytics.

It includes:

* Total users
* Total flights
* Total bookings
* Revenue
* Cancelled bookings
* Occupancy information
* Pending refunds
* Booking trends
* Popular routes

---

## 🎨 User Interface

AeroReserve follows a modern component-based interface architecture.

The application includes:

* Responsive design
* Reusable React components
* Tailwind CSS styling
* Accessible UI components
* Interactive forms
* Dialogs and modals
* Notification system
* Data visualization
* Interactive seat map
* Boarding pass interface
* Flight cards
* Weather cards

---

## 👥 Team & Contributions

This project was developed collaboratively under the leadership of **Fatima Asif**.

### 👩‍💻 Fatima Asif

**Project Lead & Full-Stack Developer**

Responsibilities:

* Overall project leadership
* Application architecture
* Backend development
* Node.js & Express development
* REST API development
* MongoDB integration
* Authentication & authorization
* AI assistant integration
* Frontend/backend integration
* System integration
* Project coordination

GitHub:
`https://github.com/fatimaasif1508-code`

LinkedIn:
`https://www.linkedin.com/in/fatima-asif-a28ab73ab/`

---

### 🎨 Tuba Jameel

**Frontend Developer & UI/UX Designer**

Responsibilities:

* React frontend development
* TypeScript implementation
* UI component development
* Responsive layouts
* User interface design
* User experience improvements
* Flight search interface
* Booking interface
* Passenger-facing components

---

### 🧪 Zubia Naeem

**QA & Testing / Documentation**

Responsibilities:

* Application testing
* Feature testing
* User workflow testing
* Bug identification and reporting
* Functional verification
* Documentation support
* Project presentation support

---

### 👥 Team Summary

| Member          | Role                                | Main Contribution                                     |
| --------------- | ----------------------------------- | ----------------------------------------------------- |
| **Fatima Asif** | Project Lead & Full-Stack Developer | Backend, APIs, database, AI, integration & leadership |
| **Tuba Jameel** | Frontend Developer & UI/UX Designer | Frontend, UI and user experience                      |
| **Zubia Naeem** | QA & Testing / Documentation        | Testing, verification and documentation               |

---

## 🔮 Future Improvements

Possible future enhancements include:

* 💳 Real payment gateway integration
* 📧 Email booking confirmations
* 📱 Dedicated mobile application
* 🌍 Multi-language support
* 📍 Real-time flight tracking
* 🔔 Push notifications
* 🧠 Advanced AI travel planning
* 📊 Advanced analytics
* ☁️ Cloud deployment
* 🔄 CI/CD pipeline
* 🧪 Automated unit and integration testing
* 🔐 Two-factor authentication

---

## 🤝 Contributing

Contributions and suggestions are welcome.

### Create a feature branch

```bash
git checkout -b feature/your-feature
```

### Make your changes

```bash
git add .
```

### Commit your changes

```bash
git commit -m "Add: your feature"
```

### Push your branch

```bash
git push origin feature/your-feature
```

Then create a Pull Request.

---

## 📜 License

This project is developed for **educational and portfolio purposes**.

Please contact the project team before using the project or its source code for commercial purposes.

---

## ⭐ Acknowledgements

Special thanks to everyone who contributed to the development, testing, documentation, and improvement of **AeroReserve**.

### Project Team

**Fatima Asif** — Project Lead & Full-Stack Developer
**Tuba Jameel** — Frontend Developer & UI/UX Designer
**Zubia Naeem** — QA & Testing / Documentation

---

## 📫 Contact

### Fatima Asif

**GitHub:**
https://github.com/fatimaasif1508-code

**LinkedIn:**
https://www.linkedin.com/in/fatima-asif-a28ab73ab/

---

<p align="center">

### ✈️ AeroReserve

**Smart Flight Reservation & Airline Management System**

Built with ❤️ using React, TypeScript, Node.js, Express, MongoDB & AI

</p>
