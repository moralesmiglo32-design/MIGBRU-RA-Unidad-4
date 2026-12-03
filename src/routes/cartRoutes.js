const express = require('express');
const { obtenerCarrito, actualizarCarrito } = require('../controllers/cartController');

const router = express.Router();

router.use((req, res, next) => {
    if (!req.session?.user?.id) {
        return res.status(401).json({ mensaje: 'Debes iniciar sesión para usar el carrito.' });
    }
    return next();
});

router.get('/', obtenerCarrito);
router.put('/', actualizarCarrito);

module.exports = router;
