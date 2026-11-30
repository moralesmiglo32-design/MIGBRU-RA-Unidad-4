const db = require('../config/database');

// Buscar un usuario por su correo
const getUserByEmail = async (correo) => {
    const [rows] = await db.query(
        'SELECT * FROM usuarios WHERE correo = ?',
        [correo]
    );

    return rows[0];
};

// Registrar un usuario
const createUser = async (usuario) => {
    const { nombre, correo, password, isVerified, verificationCode, verificationCodeExpires } = usuario;

    const [result] = await db.query(
        `INSERT INTO usuarios
         (nombre, correo, password, isVerified, verificationCode, verificationCodeExpires)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [nombre, correo, password, isVerified, verificationCode, verificationCodeExpires]
    );

    return result.insertId;
};

// Establecer código de verificación
const setVerificationCode = async (correo, code, expires) => {
    await db.query(
        `UPDATE usuarios
         SET verificationCode = ?, verificationCodeExpires = ?
         WHERE correo = ?`,
        [code, expires, correo]
    );
};

// Verificar código de usuario
const verifyUserCode = async (correo, code) => {
    const [result] = await db.query(
        `UPDATE usuarios
         SET isVerified = TRUE, verificationCode = NULL, verificationCodeExpires = NULL
         WHERE correo = ? AND verificationCode = ?
           AND verificationCodeExpires > NOW()`,
        [correo, code]
    );

    return result.affectedRows > 0;
};

// Establecer código de inicio de sesión
const setLoginCode = async (correo, code, expires) => {
    await db.query(
        `UPDATE usuarios
         SET loginCode = ?, loginCodeExpires = ?
         WHERE correo = ?`,
        [code, expires, correo]
    );
};

// Verificar código de inicio de sesión
const verifyLoginCode = async (correo, code) => {
    const [result] = await db.query(
        `UPDATE usuarios
         SET loginCode = NULL, loginCodeExpires = NULL
         WHERE correo = ? AND loginCode = ?
           AND loginCodeExpires > NOW()`,
        [correo, code]
    );

    return result.affectedRows > 0;
};

module.exports = {
    getUserByEmail,
    createUser,
    setVerificationCode,
    verifyUserCode,
    setLoginCode,
    verifyLoginCode
};
