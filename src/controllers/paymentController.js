const crypto = require('crypto');
const productQueries = require('../database/productQueries');
const orderQueries = require('../database/orderQueries');
const { validarConfiguracion, crearPago } = require('../services/paymentService');

const obtenerConfiguracion = (req, res) => {
    const configuracion = validarConfiguracion();

    if (!configuracion.completa) {
        return res.status(503).json({
            mensaje: 'El pago con Square no está configurado completamente.'
        });
    }

    return res.json({
        applicationId: configuracion.applicationId,
        locationId: configuracion.locationId,
        environment: process.env.SQUARE_ENVIRONMENT === 'production' ? 'production' : 'sandbox'
    });
};

const procesarPago = async (req, res) => {
    try {
        const productoId = Number(req.body.productoId);
        const cantidad = Number(req.body.cantidad ?? 1);
        const sourceId = req.body.sourceId?.trim();

        if (!Number.isInteger(productoId) || productoId <= 0) {
            return res.status(400).json({ mensaje: 'El producto no es válido.' });
        }
        if (!Number.isInteger(cantidad) || cantidad <= 0) {
            return res.status(400).json({ mensaje: 'La cantidad no es válida.' });
        }
        if (!sourceId) {
            return res.status(400).json({ mensaje: 'Falta el token seguro de pago.' });
        }

        const producto = await productQueries.getProductById(productoId);
        if (!producto) {
            return res.status(404).json({ mensaje: 'Producto no encontrado.' });
        }
        if (Number(producto.stock) < cantidad) {
            return res.status(409).json({ mensaje: 'No hay existencias suficientes.' });
        }

        const total = Number((Number(producto.precio) * cantidad).toFixed(2));
        const amount = Math.round(total * 100);

        const pago = await crearPago({
            sourceId,
            amount,
            referenceId: String(productoId),
            note: `${cantidad} unidad(es) de ${producto.nombre}`
        });

        const paymentId = pago.payment?.id || crypto.randomUUID();

        const pedidoId = await orderQueries.createOrder({
            usuarioId: req.session?.user?.id || null,
            productoId,
            cantidad,
            total,
            estado: 'pagado',
            paymentId
        });

        return res.status(201).json({
            mensaje: 'Pago realizado correctamente.',
            pedidoId,
            paymentId,
            total
        });
    } catch (error) {
        if (error.message === 'PRODUCT_NOT_FOUND') {
            return res.status(404).json({ mensaje: 'Producto no encontrado.' });
        }
        if (error.message === 'OUT_OF_STOCK') {
            return res.status(409).json({ mensaje: 'No hay existencias suficientes.' });
        }

        console.error('Error al procesar pago:', error);
        return res.status(500).json({ mensaje: 'No fue posible procesar el pago.' });
    }
};

module.exports = { obtenerConfiguracion, procesarPago };
