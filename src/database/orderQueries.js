const db = require('../config/database');

const createOrder = async ({ usuarioId, productoId, cantidad, total, estado, paymentId }) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const [productos] = await connection.query(
            'SELECT id, nombre, precio, stock FROM productos WHERE id = ? FOR UPDATE',
            [productoId]
        );

        const producto = productos[0];
        if (!producto) {
            throw new Error('PRODUCT_NOT_FOUND');
        }

        if (Number(producto.stock) < cantidad) {
            throw new Error('OUT_OF_STOCK');
        }

        const [pedidoResult] = await connection.query(
            `INSERT INTO pedidos (usuario_id, producto_id, cantidad, total, estado, payment_id)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [usuarioId, productoId, cantidad, total, estado, paymentId]
        );

        await connection.query(
            'UPDATE productos SET stock = stock - ? WHERE id = ?',
            [cantidad, productoId]
        );

        await connection.commit();
        return pedidoResult.insertId;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

module.exports = { createOrder };
