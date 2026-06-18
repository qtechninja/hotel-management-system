module.exports = function makeReservationModel(db) {
  const withGuest = `
    SELECT r.*, g.firstName, g.lastName, g.email, g.phone,
           rm.number AS roomNumber, rm.type AS roomType, rm.ratePerNight
    FROM reservations r
    JOIN guests g ON g.id = r.guestId
    JOIN rooms rm ON rm.id = r.roomId
  `;

  return {
    getAll() {
      return db.prepare(`${withGuest} ORDER BY r.checkInDate DESC`).all();
    },
    getById(id) {
      return db.prepare(`${withGuest} WHERE r.id = ?`).get(id);
    },
    create({ guestId, roomId, checkInDate, checkOutDate, adults, children, notes }) {
      const stmt = db.prepare(
        `INSERT INTO reservations (guestId, roomId, checkInDate, checkOutDate, adults, children, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      );
      const result = stmt.run(guestId, roomId, checkInDate, checkOutDate, adults || 1, children || 0, notes || null);
      return this.getById(result.lastInsertRowid);
    },
    update(id, { guestId, roomId, checkInDate, checkOutDate, adults, children, notes, status }) {
      const existing = db.prepare('SELECT * FROM reservations WHERE id = ?').get(id);
      if (!existing) return null;
      const stmt = db.prepare(
        `UPDATE reservations SET guestId=?, roomId=?, checkInDate=?, checkOutDate=?,
         adults=?, children=?, notes=?, status=? WHERE id=?`
      );
      stmt.run(
        guestId ?? existing.guestId,
        roomId ?? existing.roomId,
        checkInDate ?? existing.checkInDate,
        checkOutDate ?? existing.checkOutDate,
        adults ?? existing.adults,
        children ?? existing.children,
        notes ?? existing.notes,
        status ?? existing.status,
        id
      );
      return this.getById(id);
    },
    delete(id) {
      const result = db.prepare('DELETE FROM reservations WHERE id = ?').run(id);
      return result.changes > 0;
    },
    checkIn(id) {
      const now = new Date().toISOString();
      const result = db.prepare(
        `UPDATE reservations SET status='checked_in', actualCheckIn=? WHERE id=? AND status='confirmed'`
      ).run(now, id);
      if (result.changes === 0) return null;
      const res = this.getById(id);
      db.prepare(`UPDATE rooms SET status='occupied' WHERE id=?`).run(res.roomId);
      return res;
    },
    checkOut(id) {
      const now = new Date().toISOString();
      const result = db.prepare(
        `UPDATE reservations SET status='checked_out', actualCheckOut=? WHERE id=? AND status='checked_in'`
      ).run(now, id);
      if (result.changes === 0) return null;
      const res = this.getById(id);
      db.prepare(`UPDATE rooms SET status='cleaning' WHERE id=?`).run(res.roomId);
      return res;
    },
  };
};
