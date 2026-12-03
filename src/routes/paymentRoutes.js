const express = require('express');
const {
    obtenerConfiguracion,
    procesarPago,
    obtenerHistorial,
    obtenerEstadoPedido
} = require('../controllers/paymentController');

const router = express.Router();

router.get('/config', obtenerConfiguracion);
router.post('/checkout', procesarPago);
router.get('/history', (req, res, next) => {
    if (!req.session?.user?.id) {
        return res.status(401).json({ mensaje: 'Debes iniciar sesión para consultar tus compras.' });
    }
    return next();
}, obtenerHistorial);
router.get('/orders/:id', (req, res, next) => {
    if (!req.session?.user?.id) {
        return res.status(401).json({ mensaje: 'Debes iniciar sesión para consultar este pedido.' });
    }
    return next();
}, obtenerEstadoPedido);

module.exports = router;
