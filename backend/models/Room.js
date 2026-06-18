module.exports = function makeRoomModel(db) {
  return {
    getAll() {
      return db.prepare('SELECT * FROM rooms ORDER BY floor, number').all();
    },
    getById(id) {
      return db.prepare('SELECT * FROM rooms WHERE id = ?').get(id);
    },
    updateStatus(id, status) {
      const result = db.prepare('UPDATE rooms SET status = ? WHERE id = ?').run(status, id);
      if (result.changes === 0) return null;
      return db.prepare('SELECT * FROM rooms WHERE id = ?').get(id);
    },
  };
};
