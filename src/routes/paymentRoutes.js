const express = require('express');
const {
    obtenerConfiguracion,
    procesarPago
} = require('../controllers/paymentController');

const router = express.Router();

router.get('/config', obtenerConfiguracion);
router.post('/checkout', procesarPago);

module.exports = router;
