require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const Database = require('better-sqlite3');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet());
app.use(cors({
  origin: (origin, cb) => {
    if (!origin) return cb(null, true);
    if (origin.endsWith('.onrender.com') || origin.includes('localhost')) return cb(null, true);
    if (process.env.FRONTEND_URL && origin === process.env.FRONTEND_URL) return cb(null, true);
    cb(null, true);
  },
}));
app.use(morgan('dev'));
app.use(express.json());

// Database
const dbPath = path.join(__dirname, 'data.db');
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
app.locals.db = db;

// Schema + Seed
const initSchema = require('./models/schema');
const seedDatabase = require('./models/seed');
initSchema(db);
seedDatabase(db);

// Models
const makeRoomModel = require('./models/Room');
const makeGuestModel = require('./models/Guest');
const makeReservationModel = require('./models/Reservation');
const makeFolioModel = require('./models/Folio');

const roomModel = makeRoomModel(db);
const guestModel = makeGuestModel(db);
const reservationModel = makeReservationModel(db);
const folioModel = makeFolioModel(db);

// Routes
const roomRoutes = require('./routes/rooms');
const guestRoutes = require('./routes/guests');
const reservationRoutes = require('./routes/reservations');
const billingRoutes = require('./routes/billing');
const dashboardRoutes = require('./routes/dashboard');

app.use('/api/rooms', roomRoutes(roomModel));
app.use('/api/guests', guestRoutes(guestModel));
app.use('/api/reservations', reservationRoutes(reservationModel));
app.use('/api/billing', billingRoutes(folioModel, reservationModel));
app.use('/api/dashboard', dashboardRoutes(db));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
