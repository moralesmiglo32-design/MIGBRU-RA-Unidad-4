const express = require('express');
const {
    registrar,
    verificarRegistro,
    reenviarCodigo,
    iniciarSesion,
    verificarLogin,
    cerrarSesion,
    obtenerSesion
} = require('../controllers/authController');

const router = express.Router();

router.post('/register', registrar);
router.post('/verify-code', verificarRegistro);
router.post('/resend-code', reenviarCodigo);
router.post('/login', iniciarSesion);
router.post('/verify-login-code', verificarLogin);
router.post('/logout', cerrarSesion);
router.get('/session', obtenerSesion);

module.exports = router;
