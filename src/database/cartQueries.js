const db = require('../config/database');

const getCart = async (usuarioId) => {
    const [rows] = await db.query(
        `SELECT p.id, p.nombre, p.precio, p.imagen, p.stock, c.cantidad
         FROM carrito_items c
         INNER JOIN productos p ON p.id = c.producto_id
         WHERE c.usuario_id = ?
         ORDER BY c.actualizado_en ASC`,
        [usuarioId]
    );

    return rows.map((row) => ({
        id: row.id,
        nombre: row.nombre,
        precio: Number(row.precio),
        imagen: row.imagen,
        stock: row.stock,
        cantidad: row.cantidad
    }));
};

const replaceCart = async ({ usuarioId, items }) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const validItems = [];
        for (const item of items) {
            const [rows] = await connection.query(
                'SELECT id, stock FROM productos WHERE id = ? FOR UPDATE',
                [item.productoId]
            );
            const producto = rows[0];

            if (!producto) {
                throw new Error('PRODUCT_NOT_FOUND');
            }
            if (item.cantidad > Number(producto.stock)) {
                throw new Error('OUT_OF_STOCK');
            }

            validItems.push(item);
        }

        await connection.query(
            'DELETE FROM carrito_items WHERE usuario_id = ?',
            [usuarioId]
        );

        for (const item of validItems) {
            await connection.query(
                `INSERT INTO carrito_items (usuario_id, producto_id, cantidad)
                 VALUES (?, ?, ?)`,
                [usuarioId, item.productoId, item.cantidad]
            );
        }

        await connection.commit();
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }

    return getCart(usuarioId);
};

module.exports = {
    getCart,
    replaceCart
};
