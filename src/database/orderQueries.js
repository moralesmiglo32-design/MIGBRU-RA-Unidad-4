
const db = require('../config/database');

const createPendingOrder = async ({ usuarioId, items }) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const productosPedido = [];
        let total = 0;

        for (const item of items) {
            const productoId = Number(item.productoId);
            const cantidad = Number(item.cantidad);

            if (!Number.isInteger(productoId) || productoId <= 0) {
                throw new Error('INVALID_PRODUCT');
            }

            if (!Number.isInteger(cantidad) || cantidad <= 0) {
                throw new Error('INVALID_QUANTITY');
            }

            const [rows] = await connection.query(
                'SELECT id, nombre, precio, stock FROM productos WHERE id = ? FOR UPDATE',
                [productoId]
            );

            const producto = rows[0];

            if (!producto) {
                throw new Error('PRODUCT_NOT_FOUND');
            }

            if (Number(producto.stock) < cantidad) {
                throw new Error('OUT_OF_STOCK');
            }

            const precio = Number(producto.precio);
            const subtotal = Number((precio * cantidad).toFixed(2));

            total += subtotal;

            productosPedido.push({
                productoId: producto.id,
                nombre: producto.nombre,
                precio,
                cantidad,
                subtotal
            });
        }

        total = Number(total.toFixed(2));

        const [pedidoResult] = await connection.query(
            `INSERT INTO pedidos (usuario_id, total, estado)
             VALUES (?, ?, 'pendiente')`,
            [usuarioId, total]
        );

        const pedidoId = pedidoResult.insertId;

        for (const producto of productosPedido) {
            await connection.query(
                `INSERT INTO detalle_pedidos
                (pedido_id, producto_id, nombre_producto, precio_unitario, cantidad, subtotal)
                VALUES (?, ?, ?, ?, ?, ?)`,
                [
                    pedidoId,
                    producto.productoId,
                    producto.nombre,
                    producto.precio,
                    producto.cantidad,
                    producto.subtotal
                ]
            );
        }

        await connection.commit();

        return {
            pedidoId,
            total,
            items: productosPedido
        };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

const updatePaymentLink = async ({ pedidoId, squareOrderId, paymentLinkId }) => {
    const [result] = await db.query(
        `UPDATE pedidos
         SET square_order_id = ?, payment_link_id = ?
         WHERE id = ?`,
        [squareOrderId, paymentLinkId, pedidoId]
    );

    return result.affectedRows;
};

const updateOrderStatus = async ({ pedidoId, estado }) => {
    const [result] = await db.query(
        'UPDATE pedidos SET estado = ? WHERE id = ?',
        [estado, pedidoId]
    );

    return result.affectedRows;
};

const confirmOrderPayment = async ({ squareOrderId, paymentId, amount, currency }) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const [rows] = await connection.query(
            `SELECT id, total, estado, payment_id
             FROM pedidos
             WHERE square_order_id = ?
             FOR UPDATE`,
            [squareOrderId]
        );

        const pedido = rows[0];

        if (!pedido) {
            throw new Error('ORDER_NOT_FOUND');
        }

        if (pedido.estado === 'pagado') {
            await connection.commit();
            return { actualizado: false, motivo: 'ALREADY_PAID' };
        }

        const totalEsperado = Math.round(Number(pedido.total) * 100);

        if (Number(amount) !== totalEsperado || currency !== (process.env.SQUARE_CURRENCY || 'MXN')) {
            throw new Error('PAYMENT_AMOUNT_MISMATCH');
        }

        const [detalles] = await connection.query(
            `SELECT producto_id, cantidad
             FROM detalle_pedidos
             WHERE pedido_id = ?`,
            [pedido.id]
        );

        for (const detalle of detalles) {
            const [resultado] = await connection.query(
                `UPDATE productos
                 SET stock = stock - ?
                 WHERE id = ? AND stock >= ?`,
                [detalle.cantidad, detalle.producto_id, detalle.cantidad]
            );

            if (resultado.affectedRows !== 1) {
                throw new Error('INSUFFICIENT_STOCK_AT_PAYMENT');
            }
        }

        await connection.query(
            `UPDATE pedidos
             SET estado = 'pagado', payment_id = ?
             WHERE id = ?`,
            [paymentId, pedido.id]
        );

        await connection.commit();

        return { actualizado: true };

    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

module.exports = {
    createPendingOrder,
    updatePaymentLink,
    updateOrderStatus,
    confirmOrderPayment
};
