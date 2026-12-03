
const orderQueries = require('../database/orderQueries');
const {
    validarConfiguracion,
    crearEnlacePago
} = require('../services/paymentService');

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
        environment: process.env.SQUARE_ENVIRONMENT === 'production'
            ? 'production'
            : 'sandbox'
    });
};

const procesarPago = async (req, res) => {
    let pedidoId = null;

    try {
        if (!req.session?.user?.id) {
            return res.status(401).json({
                mensaje: 'Debes iniciar sesión para realizar una compra.'
            });
        }

        const items = req.body.items;

        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                mensaje: 'El carrito está vacío o no es válido.'
            });
        }

        if (items.length > 50) {
            return res.status(400).json({
                mensaje: 'El carrito contiene demasiados productos.'
            });
        }

        for (const item of items) {
            const productoId = Number(item.productoId);
            const cantidad = Number(item.cantidad);

            if (!Number.isInteger(productoId) || productoId <= 0) {
                return res.status(400).json({
                    mensaje: 'Uno de los productos no es válido.'
                });
            }

            if (!Number.isInteger(cantidad) || cantidad <= 0) {
                return res.status(400).json({
                    mensaje: 'Una de las cantidades no es válida.'
                });
            }
        }

        const productosUnicos = new Set(
            items.map(item => Number(item.productoId))
        );

        if (productosUnicos.size !== items.length) {
            return res.status(400).json({
                mensaje: 'El carrito contiene productos duplicados.'
            });
        }

        const pedido = await orderQueries.createPendingOrder({
            usuarioId: req.session.user.id,
            items
        });

        pedidoId = pedido.pedidoId;

        const enlace = await crearEnlacePago({
            items: pedido.items.map(item => ({
                nombre: item.nombre,
                precio: item.precio,
                cantidad: item.cantidad
            })),
            referenceId: String(pedidoId),
            note: `Pedido MIGBRU #${pedidoId}`,
            redirectUrl: process.env.APP_URL
                ? new URL(`/products?pedido=${pedidoId}`, process.env.APP_URL).toString()
                : undefined
        });

        await orderQueries.updatePaymentLink({
            pedidoId,
            squareOrderId: enlace.orderId,
            paymentLinkId: enlace.paymentLinkId
        });

        return res.status(201).json({
            mensaje: 'Enlace de pago creado correctamente.',
            pedidoId,
            total: pedido.total,
            moneda: process.env.SQUARE_CURRENCY || 'MXN',
            url: enlace.url
        });

    } catch (error) {
        if (pedidoId !== null) {
            try {
                await orderQueries.updateOrderStatus({
                    pedidoId,
                    estado: 'error'
                });
            } catch (updateError) {
                console.error('No se pudo actualizar el pedido:', updateError);
            }
        }

        if (error.message === 'INVALID_PRODUCT' ||
            error.message === 'INVALID_QUANTITY') {
            return res.status(400).json({
                mensaje: 'Los datos de uno de los productos no son válidos.'
            });
        }

        if (error.message === 'PRODUCT_NOT_FOUND') {
            return res.status(404).json({
                mensaje: 'Uno de los productos no fue encontrado.'
            });
        }

        if (error.message === 'OUT_OF_STOCK') {
            return res.status(409).json({
                mensaje: 'No hay existencias suficientes de uno de los productos.'
            });
        }

        console.error('Error al crear el enlace de pago:', error);

        return res.status(500).json({
            mensaje: 'No fue posible crear el enlace de pago.'
        });
    }
};

const obtenerHistorial = async (req, res) => {
    try {
        const pedidos = await orderQueries.getUserOrderHistory(req.session.user.id);
        return res.json({ pedidos });
    } catch (error) {
        console.error('Error al obtener el historial de compras:', error);
        return res.status(500).json({ mensaje: 'No fue posible obtener el historial de compras.' });
    }
};

const obtenerEstadoPedido = async (req, res) => {
    const pedidoId = Number(req.params.id);
    if (!Number.isInteger(pedidoId) || pedidoId <= 0) {
        return res.status(400).json({ mensaje: 'El pedido indicado no es válido.' });
    }

    try {
        const pedido = await orderQueries.getUserOrder({
            pedidoId,
            usuarioId: req.session.user.id
        });
        if (!pedido) {
            return res.status(404).json({ mensaje: 'No se encontró el pedido.' });
        }
        return res.json(pedido);
    } catch (error) {
        console.error('Error al consultar el estado del pedido:', error);
        return res.status(500).json({ mensaje: 'No fue posible consultar el estado del pedido.' });
    }
};

module.exports = {
    obtenerConfiguracion,
    procesarPago,
    obtenerHistorial,
    obtenerEstadoPedido
};
