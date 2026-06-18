const express = require('express');
const router = express.Router();

module.exports = function reservationRoutes(reservationModel) {
  router.get('/', (req, res) => {
    try {
      res.json({ data: reservationModel.getAll() });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.get('/:id', (req, res) => {
    try {
      const res_ = reservationModel.getById(req.params.id);
      if (!res_) return res.status(404).json({ error: 'Reservation not found' });
      res.json({ data: res_ });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/', (req, res) => {
    try {
      const { guestId, roomId, checkInDate, checkOutDate, adults, children, notes } = req.body;
      if (!guestId || !roomId || !checkInDate || !checkOutDate) {
        return res.status(400).json({ error: 'guestId, roomId, checkInDate, checkOutDate are required' });
      }
      if (checkInDate >= checkOutDate) {
        return res.status(400).json({ error: 'checkOutDate must be after checkInDate' });
      }
      const reservation = reservationModel.create({ guestId, roomId, checkInDate, checkOutDate, adults, children, notes });
      res.status(201).json({ data: reservation });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.put('/:id', (req, res) => {
    try {
      const reservation = reservationModel.update(req.params.id, req.body);
      if (!reservation) return res.status(404).json({ error: 'Reservation not found' });
      res.json({ data: reservation });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.delete('/:id', (req, res) => {
    try {
      const deleted = reservationModel.delete(req.params.id);
      if (!deleted) return res.status(404).json({ error: 'Reservation not found' });
      res.json({ data: { success: true } });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/:id/checkin', (req, res) => {
    try {
      const reservation = reservationModel.checkIn(req.params.id);
      if (!reservation) return res.status(400).json({ error: 'Check-in failed — reservation not found or not in confirmed status' });
      res.json({ data: reservation });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/:id/checkout', (req, res) => {
    try {
      const reservation = reservationModel.checkOut(req.params.id);
      if (!reservation) return res.status(400).json({ error: 'Check-out failed — reservation not found or not checked in' });
      res.json({ data: reservation });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  return router;
};
