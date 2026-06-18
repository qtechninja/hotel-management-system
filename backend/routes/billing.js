const express = require('express');
const router = express.Router();

module.exports = function billingRoutes(folioModel, reservationModel) {
  router.get('/:reservationId', (req, res) => {
    try {
      const reservation = reservationModel.getById(req.params.reservationId);
      if (!reservation) return res.status(404).json({ error: 'Reservation not found' });
      const charges = folioModel.getByReservation(req.params.reservationId);
      const total = charges.reduce((sum, c) => sum + c.amount, 0);
      const nights = Math.max(1, Math.round(
        (new Date(reservation.checkOutDate) - new Date(reservation.checkInDate)) / 86400000
      ));
      res.json({ data: { reservation, charges, total, nights } });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/:reservationId/charges', (req, res) => {
    try {
      const reservation = reservationModel.getById(req.params.reservationId);
      if (!reservation) return res.status(404).json({ error: 'Reservation not found' });
      const { description, amount, type } = req.body;
      if (!description || amount == null) {
        return res.status(400).json({ error: 'description and amount are required' });
      }
      if (typeof amount !== 'number' || amount <= 0) {
        return res.status(400).json({ error: 'amount must be a positive number' });
      }
      const charge = folioModel.create(req.params.reservationId, { description, amount, type });
      res.status(201).json({ data: charge });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.delete('/:reservationId/charges/:chargeId', (req, res) => {
    try {
      const deleted = folioModel.delete(req.params.chargeId);
      if (!deleted) return res.status(404).json({ error: 'Charge not found' });
      res.json({ data: { success: true } });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  return router;
};
