
const crypto = require('crypto');
const { SquareClient, SquareEnvironment } = require('square');

const validarConfiguracion = () => {
    const applicationId = process.env.SQUARE_APPLICATION_ID?.trim();
    const locationId = process.env.SQUARE_LOCATION_ID?.trim();
    const accessToken = process.env.SQUARE_ACCESS_TOKEN?.trim();

    if (!applicationId || !locationId || !accessToken) {
        return { completa: false };
    }

    return { completa: true, applicationId, locationId, accessToken };
};

const obtenerCliente = () => {
    const configuracion = validarConfiguracion();

    if (!configuracion.completa) {
        throw new Error('Square no está configurado completamente.');
    }

    const environment = process.env.SQUARE_ENVIRONMENT === 'production'
        ? SquareEnvironment.Production
        : SquareEnvironment.Sandbox;

    return new SquareClient({
        token: configuracion.accessToken,
        environment
    });
};

const crearPago = async ({ sourceId, amount, referenceId, note }) => {
    const configuracion = validarConfiguracion();

    if (!configuracion.completa) {
        throw new Error('Square no está configurado completamente.');
    }

    const client = obtenerCliente();

    const respuesta = await client.payments.create({
        sourceId,
        idempotencyKey: crypto.randomUUID(),
        amountMoney: {
            amount: BigInt(amount),
            currency: process.env.SQUARE_CURRENCY || 'MXN'
        },
        autocomplete: true,
        locationId: configuracion.locationId,
        referenceId,
        note
    });

    return respuesta.data;
};

const crearEnlacePago = async ({ items, referenceId, note }) => {
    const configuracion = validarConfiguracion();

    if (!configuracion.completa) {
        throw new Error('Square no está configurado completamente.');
    }

    const client = obtenerCliente();

    const lineItems = items.map((item) => ({
        name: item.nombre,
        quantity: String(item.cantidad),
        basePriceMoney: {
            amount: BigInt(Math.round(Number(item.precio) * 100)),
            currency: process.env.SQUARE_CURRENCY || 'MXN'
        }
    }));

    const respuesta = await client.checkout.paymentLinks.create({
        idempotencyKey: crypto.randomUUID(),
        description: 'Compra en MIGBRU',
        order: {
            locationId: configuracion.locationId,
            referenceId,
            lineItems
        },
        paymentNote: note
    });

    const paymentLink = respuesta.paymentLink;

    if (!paymentLink?.url) {
        throw new Error('Square no devolvió el enlace de pago.');
    }

    return {
        url: paymentLink.url,
        paymentLinkId: paymentLink.id,
        orderId: paymentLink.orderId
    };
};

module.exports = {
    validarConfiguracion,
    crearPago,
    crearEnlacePago
};
