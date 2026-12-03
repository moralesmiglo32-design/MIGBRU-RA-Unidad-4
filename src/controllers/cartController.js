const cartQueries = require('../database/cartQueries');

const obtenerCarrito = async (req, res) => {
    try {
        const items = await cartQueries.getCart(req.session.user.id);
        return res.json({ items });
    } catch (error) {
        console.error('Error al obtener el carrito:', error);
        return res.status(500).json({ mensaje: 'No fue posible obtener el carrito.' });
    }
};

const actualizarCarrito = async (req, res) => {
    try {
        const items = req.body.items;
        if (!Array.isArray(items) || items.length > 50) {
            return res.status(400).json({ mensaje: 'El carrito no es válido.' });
        }

        const productosVistos = new Set();
        for (const item of items) {
            if (!item || typeof item !== 'object') {
                return res.status(400).json({ mensaje: 'Uno de los productos no es válido.' });
            }
            const productoId = Number(item.productoId);
            const cantidad = Number(item.cantidad);
            if (!Number.isInteger(productoId) || productoId <= 0 ||
                !Number.isInteger(cantidad) || cantidad <= 0) {
                return res.status(400).json({ mensaje: 'Uno de los productos o cantidades no es válido.' });
            }
            if (productosVistos.has(productoId)) {
                return res.status(400).json({ mensaje: 'El carrito contiene productos duplicados.' });
            }
            productosVistos.add(productoId);
        }

        const resultado = await cartQueries.replaceCart({
            usuarioId: req.session.user.id,
            items: items.map((item) => ({
                productoId: Number(item.productoId),
                cantidad: Number(item.cantidad)
            }))
        });
        return res.json({ items: resultado });
    } catch (error) {
        if (error.message === 'PRODUCT_NOT_FOUND') {
            return res.status(404).json({ mensaje: 'Uno de los productos no fue encontrado.' });
        }
        if (error.message === 'OUT_OF_STOCK') {
            return res.status(409).json({ mensaje: 'No hay existencias suficientes de uno de los productos.' });
        }

        console.error('Error al actualizar el carrito:', error);
        return res.status(500).json({ mensaje: 'No fue posible actualizar el carrito.' });
    }
};

module.exports = {
    obtenerCarrito,
    actualizarCarrito
};
