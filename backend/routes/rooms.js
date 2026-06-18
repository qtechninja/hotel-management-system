const express = require('express');
const router = express.Router();

module.exports = function roomRoutes(roomModel) {
  router.get('/', (req, res) => {
    try {
      const rooms = roomModel.getAll();
      res.json({ data: rooms });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.patch('/:id/status', (req, res) => {
    try {
      const { status } = req.body;
      const valid = ['available', 'occupied', 'cleaning', 'maintenance'];
      if (!status || !valid.includes(status)) {
        return res.status(400).json({ error: `status must be one of: ${valid.join(', ')}` });
      }
      const room = roomModel.updateStatus(req.params.id, status);
      if (!room) return res.status(404).json({ error: 'Room not found' });
      res.json({ data: room });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  return router;
};
