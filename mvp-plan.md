# MVP Plan: Hotel Management System

## Description
A web-based hotel management demo featuring live room availability, reservations, guest check-in/out, and a billing dashboard for front-desk staff.

## Tech Stack
- **frontend**: React + Vite + Tailwind CSS
- **backend**: Node.js + Express
- **database**: SQLite (better-sqlite3)
- **testing**: Playwright

## Features
1. Room Grid — visual floor-plan grid showing real-time room status (available, occupied, cleaning, maintenance) with color coding
2. Reservations — create, edit, and cancel bookings with date-range picker, guest details, and room type selection
3. Guest Check-In / Check-Out — one-click flow that updates room status instantly and logs timestamps
4. Billing & Folio — auto-calculated invoice per stay (room rate × nights + extras), printable PDF receipt
5. Front-Desk Dashboard — today's arrivals, departures, occupancy rate, and revenue summary at a glance

## Pages
- Dashboard
- Rooms
- Reservations
- Guests
- Billing

## API Endpoints
- GET /api/rooms
- PATCH /api/rooms/:id/status
- GET /api/reservations
- POST /api/reservations
- PUT /api/reservations/:id
- DELETE /api/reservations/:id
- POST /api/reservations/:id/checkin
- POST /api/reservations/:id/checkout
- GET /api/guests
- POST /api/guests
- GET /api/billing/:reservationId
- POST /api/billing/:reservationId/charges
- GET /api/dashboard/summary

## Data Models
### Room
Fields: id, number, type, floor, ratePerNight, status, createdAt

### Guest
Fields: id, firstName, lastName, email, phone, idNumber, createdAt

### Reservation
Fields: id, guestId, roomId, checkInDate, checkOutDate, status, adults, children, notes, createdAt

### Folio
Fields: id, reservationId, description, amount, type, createdAt
