const express = require('express');
const router = express.Router();

module.exports = function guestRoutes(guestModel) {
  router.get('/', (req, res) => {
    try {
      res.json({ data: guestModel.getAll() });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.get('/:id', (req, res) => {
    try {
      const guest = guestModel.getById(req.params.id);
      if (!guest) return res.status(404).json({ error: 'Guest not found' });
      res.json({ data: guest });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/', (req, res) => {
    try {
      const { firstName, lastName, email, phone, idNumber } = req.body;
      if (!firstName || !lastName || !email || !phone) {
        return res.status(400).json({ error: 'firstName, lastName, email, and phone are required' });
      }
      const guest = guestModel.create({ firstName, lastName, email, phone, idNumber });
      res.status(201).json({ data: guest });
    } catch (err) {
      if (err.message.includes('UNIQUE')) {
        return res.status(409).json({ error: 'A guest with this email already exists' });
      }
      res.status(500).json({ error: err.message });
    }
  });

  router.put('/:id', (req, res) => {
    try {
      const { firstName, lastName, email, phone, idNumber } = req.body;
      if (!firstName || !lastName || !email || !phone) {
        return res.status(400).json({ error: 'firstName, lastName, email, and phone are required' });
      }
      const guest = guestModel.update(req.params.id, { firstName, lastName, email, phone, idNumber });
      if (!guest) return res.status(404).json({ error: 'Guest not found' });
      res.json({ data: guest });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  return router;
};
