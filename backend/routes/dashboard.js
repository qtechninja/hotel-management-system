const express = require('express');
const router = express.Router();

module.exports = function dashboardRoutes(db) {
  router.get('/summary', (req, res) => {
    try {
      const today = new Date().toISOString().slice(0, 10);

      const totalRooms = db.prepare('SELECT COUNT(*) AS c FROM rooms').get().c;
      const occupiedRooms = db.prepare("SELECT COUNT(*) AS c FROM rooms WHERE status='occupied'").get().c;
      const cleaningRooms = db.prepare("SELECT COUNT(*) AS c FROM rooms WHERE status='cleaning'").get().c;
      const maintenanceRooms = db.prepare("SELECT COUNT(*) AS c FROM rooms WHERE status='maintenance'").get().c;

      const arrivalsToday = db.prepare(
        `SELECT r.id, r.checkInDate, r.checkOutDate, r.status, r.adults, r.children,
                g.firstName, g.lastName, rm.number AS roomNumber, rm.type AS roomType
         FROM reservations r
         JOIN guests g ON g.id = r.guestId
         JOIN rooms rm ON rm.id = r.roomId
         WHERE r.checkInDate = ? AND r.status IN ('confirmed','checked_in')
         ORDER BY r.createdAt`
      ).all(today);

      const departuresToday = db.prepare(
        `SELECT r.id, r.checkInDate, r.checkOutDate, r.status, r.adults,
                g.firstName, g.lastName, rm.number AS roomNumber, rm.type AS roomType
         FROM reservations r
         JOIN guests g ON g.id = r.guestId
         JOIN rooms rm ON rm.id = r.roomId
         WHERE r.checkOutDate = ? AND r.status IN ('confirmed','checked_in')
         ORDER BY r.createdAt`
      ).all(today);

      const revenueToday = db.prepare(
        `SELECT COALESCE(SUM(f.amount), 0) AS total
         FROM folio f
         JOIN reservations r ON r.id = f.reservationId
         WHERE DATE(f.createdAt) = ?`
      ).get(today).total;

      const revenueWeek = db.prepare(
        `SELECT COALESCE(SUM(amount), 0) AS total FROM folio
         WHERE DATE(createdAt) >= DATE(?, '-7 days')`
      ).get(today).total;

      const revenueMonth = db.prepare(
        `SELECT COALESCE(SUM(amount), 0) AS total FROM folio
         WHERE strftime('%Y-%m', createdAt) = strftime('%Y-%m', ?)`
      ).get(today).total;

      const checkedInToday = db.prepare(
        `SELECT COUNT(*) AS c FROM reservations WHERE DATE(actualCheckIn) = ?`
      ).get(today).c;

      const checkedOutToday = db.prepare(
        `SELECT COUNT(*) AS c FROM reservations WHERE DATE(actualCheckOut) = ?`
      ).get(today).c;

      const occupancyRate = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

      res.json({
        data: {
          occupancyRate,
          totalRooms,
          occupiedRooms,
          cleaningRooms,
          maintenanceRooms,
          availableRooms: totalRooms - occupiedRooms - cleaningRooms - maintenanceRooms,
          arrivalsToday,
          departuresToday,
          revenueToday,
          revenueWeek,
          revenueMonth,
          checkedInToday,
          checkedOutToday,
        },
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  return router;
};
