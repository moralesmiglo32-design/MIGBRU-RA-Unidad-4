const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const {
    getUserByEmail,
    createUser,
    setVerificationCode,
    verifyUserCode,
    setLoginCode,
    verifyLoginCode
} = require('../database/userQueries');

const correoValido = (correo) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
const crearCodigo = () => String(crypto.randomInt(100000, 1000000));

const enviarCodigo = async (correo, codigo, asunto, titulo) => {
    const transport = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
        }
    });

    await transport.sendMail({
        from: `MIGBRU <${process.env.EMAIL_USER}>`,
        to: correo,
        subject: asunto,
        html: `<div style="font-family:Arial,sans-serif;color:#172554"><h2>${titulo}</h2><p>Tu código de seguridad es:</p><p style="font-size:28px;font-weight:bold;letter-spacing:6px;color:#0284c7">${codigo}</p><p>Este código expirará pronto. No lo compartas con nadie.</p></div>`
    });
};

const registrar = async (req, res) => {
    try {
        const nombre = req.body.nombre?.trim();
        const correo = req.body.correo?.trim().toLowerCase();
        const password = req.body.password;

        if (!nombre || !correo || !password) {
            return res.status(400).json({ mensaje: 'Todos los campos son obligatorios.' });
        }
        if (!correoValido(correo)) {
            return res.status(400).json({ mensaje: 'Ingresa un correo electrónico válido.' });
        }
        if (password.length < 8) {
            return res.status(400).json({ mensaje: 'La contraseña debe tener al menos 8 caracteres.' });
        }

        if (await getUserByEmail(correo)) {
            return res.status(409).json({ mensaje: 'Ya existe una cuenta con ese correo.' });
        }

        const codigo = crearCodigo();
        const expiracion = new Date(Date.now() + 15 * 60 * 1000);
        const passwordHash = await bcrypt.hash(password, 10);

        await createUser({
            nombre,
            correo,
            password: passwordHash,
            isVerified: false,
            verificationCode: codigo,
            verificationCodeExpires: expiracion
        });

        await enviarCodigo(correo, codigo, 'Verifica tu cuenta MIGBRU', 'Verificación de registro');

        return res.status(201).json({
            requiereVerificacion: true,
            correo,
            mensaje: 'Cuenta creada. Ingresa el código de 6 dígitos enviado a tu correo.'
        });
    } catch (error) {
        console.error('Error al registrar usuario:', error);
        return res.status(500).json({ mensaje: 'No fue posible completar el registro.' });
    }
};

const verificarRegistro = async (req, res) => {
    try {
        const correo = req.body.correo?.trim().toLowerCase();
        const codigo = String(req.body.codigo || '').trim();

        if (!correo || !/^\d{6}$/.test(codigo)) {
            return res.status(400).json({ mensaje: 'Ingresa un código válido de 6 dígitos.' });
        }

        const usuario = await getUserByEmail(correo);
        if (!usuario) {
            return res.status(404).json({ mensaje: 'No existe una cuenta con ese correo.' });
        }
        if (usuario.isVerified) {
            return res.status(400).json({ mensaje: 'Esta cuenta ya está verificada.' });
        }
        if (new Date(usuario.verificationCodeExpires).getTime() <= Date.now()) {
            return res.status(400).json({ mensaje: 'El código expiró. Solicita uno nuevo.' });
        }

        const verificado = await verifyUserCode(correo, codigo);
        if (!verificado) {
            return res.status(400).json({ mensaje: 'El código no coincide.' });
        }

        req.session.user = {
            id: usuario.id,
            nombre: usuario.nombre,
            correo: usuario.correo
        };
        return res.json({
            mensaje: 'Correo verificado. Tu sesión está iniciada.',
            usuario: req.session.user
        });
    } catch (error) {
        console.error('Error al verificar registro:', error);
        return res.status(500).json({ mensaje: 'No fue posible verificar el código.' });
    }
};

const reenviarCodigo = async (req, res) => {
    try {
        const correo = req.body.correo?.trim().toLowerCase();
        if (!correo || !correoValido(correo)) {
            return res.status(400).json({ mensaje: 'Ingresa un correo válido.' });
        }

        const usuario = await getUserByEmail(correo);
        if (!usuario || usuario.isVerified) {
            return res.status(404).json({ mensaje: 'No hay una cuenta pendiente de verificación con ese correo.' });
        }

        const codigo = crearCodigo();
        const expiracion = new Date(Date.now() + 15 * 60 * 1000);
        await setVerificationCode(correo, codigo, expiracion);
        await enviarCodigo(correo, codigo, 'Nuevo código MIGBRU', 'Verificación de registro');

        return res.json({ mensaje: 'Se envió un nuevo código de verificación.' });
    } catch (error) {
        console.error('Error al reenviar código:', error);
        return res.status(500).json({ mensaje: 'No fue posible reenviar el código.' });
    }
};

const iniciarSesion = async (req, res) => {
    try {
        const correo = req.body.correo?.trim().toLowerCase();
        const password = req.body.password;

        if (!correo || !password) {
            return res.status(400).json({ mensaje: 'Ingresa tu correo y contraseña.' });
        }

        const usuario = await getUserByEmail(correo);
        if (!usuario || !(await bcrypt.compare(password, usuario.password))) {
            return res.status(401).json({ mensaje: 'Correo o contraseña incorrectos.' });
        }
        if (!usuario.isVerified) {
            return res.status(403).json({ requiereVerificacion: true, correo, mensaje: 'Debes verificar tu correo antes de iniciar sesión.' });
        }

        const codigo = crearCodigo();
        const expiracion = new Date(Date.now() + 10 * 60 * 1000);
        await setLoginCode(correo, codigo, expiracion);
        await enviarCodigo(correo, codigo, 'Código de acceso MIGBRU', 'Verificación de inicio de sesión');

        return res.json({ requiereCodigoLogin: true, correo, mensaje: 'Ingresa el código de 6 dígitos enviado a tu correo.' });
    } catch (error) {
        console.error('Error al iniciar sesión:', error);
        return res.status(500).json({ mensaje: 'No fue posible iniciar sesión.' });
    }
};

const verificarLogin = async (req, res) => {
    try {
        const correo = req.body.correo?.trim().toLowerCase();
        const codigo = String(req.body.codigo || '').trim();

        if (!correo || !/^\d{6}$/.test(codigo)) {
            return res.status(400).json({ mensaje: 'Ingresa un código válido de 6 dígitos.' });
        }

        const usuario = await getUserByEmail(correo);
        if (!usuario) {
            return res.status(404).json({ mensaje: 'No existe una cuenta con ese correo.' });
        }
        if (!usuario.loginCodeExpires || new Date(usuario.loginCodeExpires).getTime() <= Date.now()) {
            return res.status(400).json({ mensaje: 'El código expiró. Vuelve a iniciar sesión.' });
        }

        if (!(await verifyLoginCode(correo, codigo))) {
            return res.status(400).json({ mensaje: 'El código no coincide.' });
        }

        req.session.user = { id: usuario.id, nombre: usuario.nombre, correo: usuario.correo };
        return res.json({ mensaje: 'Inicio de sesión exitoso.', usuario: req.session.user });
    } catch (error) {
        console.error('Error al verificar inicio de sesión:', error);
        return res.status(500).json({ mensaje: 'No fue posible confirmar el acceso.' });
    }
};

const cerrarSesion = (req, res) => {
    req.session.destroy((error) => {
        if (error) return res.status(500).json({ mensaje: 'No fue posible cerrar sesión.' });
        res.clearCookie('migbru_session');
        return res.json({ mensaje: 'Sesión cerrada correctamente.' });
    });
};

const obtenerSesion = (req, res) => {
    if (!req.session.user) return res.status(401).json({ autenticado: false });
    return res.json({ autenticado: true, usuario: req.session.user });
};

module.exports = {
    registrar,
    verificarRegistro,
    reenviarCodigo,
    iniciarSesion,
    verificarLogin,
    cerrarSesion,
    obtenerSesion
};
