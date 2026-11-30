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

const crearPago = async ({ sourceId, amount, referenceId, note }) => {
    const configuracion = validarConfiguracion();

    if (!configuracion.completa) {
        throw new Error('Square no está configurado completamente.');
    }

    const environment = process.env.SQUARE_ENVIRONMENT === 'production'
        ? SquareEnvironment.Production
        : SquareEnvironment.Sandbox;

    const client = new SquareClient({
        token: configuracion.accessToken,
        environment
    });

    const respuesta = await client.payments.create({
        sourceId,
        idempotencyKey: crypto.randomUUID(),
        amountMoney: {
            amount: BigInt(amount),
            currency: 'MXN'
        },
        autocomplete: true,
        locationId: configuracion.locationId,
        referenceId,
        note
    });

    return respuesta.data;
};

module.exports = {
    validarConfiguracion,
    crearPago
};
