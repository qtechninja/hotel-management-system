module.exports = function makeGuestModel(db) {
  return {
    getAll() {
      return db.prepare('SELECT * FROM guests ORDER BY lastName, firstName').all();
    },
    getById(id) {
      return db.prepare('SELECT * FROM guests WHERE id = ?').get(id);
    },
    create({ firstName, lastName, email, phone, idNumber }) {
      const stmt = db.prepare(
        'INSERT INTO guests (firstName, lastName, email, phone, idNumber) VALUES (?, ?, ?, ?, ?)'
      );
      const result = stmt.run(firstName, lastName, email, phone, idNumber || null);
      return db.prepare('SELECT * FROM guests WHERE id = ?').get(result.lastInsertRowid);
    },
    update(id, { firstName, lastName, email, phone, idNumber }) {
      const stmt = db.prepare(
        'UPDATE guests SET firstName=?, lastName=?, email=?, phone=?, idNumber=? WHERE id=?'
      );
      const result = stmt.run(firstName, lastName, email, phone, idNumber || null, id);
      if (result.changes === 0) return null;
      return db.prepare('SELECT * FROM guests WHERE id = ?').get(id);
    },
  };
};
