document.addEventListener('DOMContentLoaded', () => {
    const productsContainer = document.getElementById('products-container');
    const paymentPanel = document.getElementById('payment-panel');
    const paymentSummary = document.getElementById('payment-summary');
    const paymentMessage = document.getElementById('payment-message');
    const payButton = document.getElementById('pay-button');
    const cancelButton = document.getElementById('cancel-payment');

    let productoSeleccionado = null;
    let payments = null;
    let card = null;

    const loadProducts = async () => {
        try {
            const response = await fetch('/api/products');
            if (!response.ok) throw new Error('No se pudieron cargar los productos');

            const products = await response.json();
            if (products.length === 0) {
                productsContainer.innerHTML = '<p>No hay productos disponibles por el momento.</p>';
                return;
            }

            productsContainer.innerHTML = '';

            products.forEach((product) => {
                const productCard = document.createElement('article');
                productCard.classList.add('product-card');

                const nombre = escaparTexto(product.nombre);
                const descripcion = escaparTexto(product.descripcion || 'Sin descripción disponible');

                productCard.innerHTML = `
                    <h3>${nombre}</h3>
                    <p>${descripcion}</p>
                    <p class="product-price">$${Number(product.precio).toFixed(2)} MXN</p>
                    <p>Disponibles: ${Number(product.stock)}</p>
                    <button type="button" class="payment-button buy-button" ${Number(product.stock) <= 0 ? 'disabled' : ''}>Comprar</button>
                `;

                productCard.querySelector('.buy-button').addEventListener('click', () => {
                    abrirCheckout(product);
                });

                productsContainer.appendChild(productCard);
            });
        } catch (error) {
            productsContainer.innerHTML = '<p>No fue posible cargar los productos.</p>';
            console.error(error);
        }
    };

    async function abrirCheckout(producto) {
        productoSeleccionado = producto;
        paymentPanel.hidden = false;
        paymentSummary.textContent = `${producto.nombre} — $${Number(producto.precio).toFixed(2)} MXN`;
        paymentMessage.textContent = 'Preparando pago seguro...';
        payButton.disabled = true;
        paymentPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });

        try {
            const respuesta = await fetch('/api/payments/config');
            const configuracion = await respuesta.json();

            if (!respuesta.ok) {
                paymentMessage.textContent = configuracion.mensaje;
                return;
            }

            await cargarSquareWebSdk(configuracion.environment);
            payments = Square.payments(configuracion.applicationId, configuracion.locationId);

            if (card) await card.destroy();
            card = await payments.card();
            await card.attach('#card-container');

            paymentMessage.textContent = 'Ingresa los datos de la tarjeta.';
            payButton.disabled = false;
        } catch (error) {
            console.error('Error al preparar Square:', error);
            paymentMessage.textContent = 'No fue posible cargar el formulario de pago.';
        }
    }

    payButton.addEventListener('click', async () => {
        if (!card || !productoSeleccionado) return;

        payButton.disabled = true;
        paymentMessage.textContent = 'Procesando pago...';

        try {
            const tokenizacion = await card.tokenize();
            if (tokenizacion.status !== 'OK') {
                throw new Error(tokenizacion.errors?.[0]?.detail || 'No se pudo validar la tarjeta.');
            }

            const respuesta = await fetch('/api/payments/checkout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    productoId: productoSeleccionado.id,
                    cantidad: 1,
                    sourceId: tokenizacion.token
                })
            });

            const resultado = await respuesta.json();
            if (!respuesta.ok) throw new Error(resultado.mensaje || 'No fue posible completar el pago.');

            paymentMessage.textContent = resultado.mensaje;
            setTimeout(() => {
                paymentPanel.hidden = true;
                loadProducts();
            }, 800);
        } catch (error) {
            paymentMessage.textContent = error.message;
            payButton.disabled = false;
        }
    });

    cancelButton.addEventListener('click', () => {
        paymentPanel.hidden = true;
        productoSeleccionado = null;
        paymentMessage.textContent = '';
    });

    loadProducts();
});

let squareSdkPromise = null;

function cargarSquareWebSdk(environment = 'sandbox') {
    if (window.Square) return Promise.resolve();
    if (squareSdkPromise) return squareSdkPromise;

    squareSdkPromise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = environment === 'production'
            ? 'https://web.squarecdn.com/v1/square.js'
            : 'https://sandbox.web.squarecdn.com/v1/square.js';
        script.async = true;
        script.onload = resolve;
        script.onerror = () => reject(new Error('No se pudo cargar Square.'));
        document.head.appendChild(script);
    });

    return squareSdkPromise;
}

function escaparTexto(texto) {
    const elemento = document.createElement('div');
    elemento.textContent = String(texto);
    return elemento.innerHTML;
}
