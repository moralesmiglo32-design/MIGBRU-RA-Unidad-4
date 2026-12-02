
const crypto = require('crypto');
const orderQueries = require('../database/orderQueries');

const recibirWebhook = async (req, res) => {
    try {
        const signatureKey = process.env.SQUARE_WEBHOOK_SIGNATURE_KEY;
        const webhookUrl = process.env.SQUARE_WEBHOOK_URL;
        const signature = req.get('x-square-hmacsha256-signature');

        // Verificar que existan los datos necesarios
        if (!signatureKey || !webhookUrl || !signature) {
            console.log('Webhook: datos faltantes', {
                signatureKey: !!signatureKey,
                webhookUrl: !!webhookUrl,
                signature: !!signature
            });

            return res.status(401).send('Webhook no configurado o sin firma.');
        }

        // Obtener el cuerpo original de la solicitud
        const body = req.body.toString('utf8');

        // Calcular la firma esperada
        const expectedSignature = crypto
            .createHmac('sha256', signatureKey)
            .update(webhookUrl + body)
            .digest('base64');

        const received = Buffer.from(signature);
        const expected = Buffer.from(expectedSignature);

        // Comparar las firmas
        if (
            received.length !== expected.length ||
            !crypto.timingSafeEqual(received, expected)
        ) {
            console.log('Webhook: firma no válida.');

            return res.status(401).send('Firma no válida.');
        }

        console.log('Webhook: firma verificada correctamente.');

        // Interpretar el evento recibido
        const event = JSON.parse(body);

        if (event.type !== 'payment.updated') {
            return res.status(200).send('Evento recibido.');
        }

        const payment = event.data?.object?.payment;

        if (!payment || payment.status !== 'COMPLETED') {
            return res.status(200).send('Pago todavía no completado.');
        }

        if (!payment.order_id || !payment.id || !payment.amount_money) {
            return res.status(400).send('Datos de pago incompletos.');
        }

        // Confirmar el pago y actualizar el pedido
        await orderQueries.confirmOrderPayment({
            squareOrderId: payment.order_id,
            paymentId: payment.id,
            amount: payment.amount_money.amount,
            currency: payment.amount_money.currency
        });

        console.log('Webhook: pago confirmado correctamente.');

        return res.status(200).send('Pago confirmado.');

    } catch (error) {
        console.error('Error en webhook de Square:', error.message);
        return res.status(500).send('Error al procesar el webhook.');
    }
};

module.exports = { recibirWebhook };
