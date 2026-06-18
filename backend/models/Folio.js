module.exports = function makeFolioModel(db) {
  return {
    getByReservation(reservationId) {
      return db.prepare('SELECT * FROM folio WHERE reservationId = ? ORDER BY createdAt ASC').all(reservationId);
    },
    create(reservationId, { description, amount, type }) {
      const stmt = db.prepare(
        'INSERT INTO folio (reservationId, description, amount, type) VALUES (?, ?, ?, ?)'
      );
      const result = stmt.run(reservationId, description, amount, type || 'other');
      return db.prepare('SELECT * FROM folio WHERE id = ?').get(result.lastInsertRowid);
    },
    delete(id) {
      return db.prepare('DELETE FROM folio WHERE id = ?').run(id).changes > 0;
    },
  };
};
