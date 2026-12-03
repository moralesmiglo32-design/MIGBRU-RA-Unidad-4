
document.addEventListener('DOMContentLoaded', () => {
    const productsContainer = document.getElementById('products-container');
    const productSearch = document.getElementById('product-search');
    const productSort = document.getElementById('product-sort');
    const cartToggle = document.getElementById('cart-toggle');
    const cartCount = document.getElementById('cart-count');
    const cartSection = document.getElementById('cart-section');
    const cartItems = document.getElementById('cart-items');
    const cartSubtotal = document.getElementById('cart-subtotal');
    const cartTotal = document.getElementById('cart-total');
    const closeCartButton = document.getElementById('close-cart');
    const checkoutButton = document.getElementById('checkout-button');
    const storeMessage = document.getElementById('store-message');
    const storeMessageTitle = document.getElementById('store-message-title');
    const storeMessageText = document.getElementById('store-message-text');
    const storeMessageCancel = document.getElementById('store-message-cancel');
    const storeMessageConfirm = document.getElementById('store-message-confirm');
    const storeMessageLogin = document.getElementById('store-message-login');
    const storeMessageRegister = document.getElementById('store-message-register');
    const orderHistory = document.getElementById('order-history');
    const orderHistoryItems = document.getElementById('order-history-items');

    let products = [];
    let cart = [];
    let usuario = null;
    let messageResolver = null;
    let cartSavePromise = Promise.resolve();
    let productQuery = '';
    let productSortOrder = 'default';
    const usdToMxn = 17;

    const formatPrice = (price) => {
        return Number(price).toLocaleString('es-MX', {
            style: 'currency',
            currency: 'MXN'
        }) + ' MXN';
    };

    const formatPriceUSD = (price) => {
        return Number(price / usdToMxn).toLocaleString('en-US', {
            style: 'currency',
            currency: 'USD'
        }) + ' USD';
    };

    const escapeHTML = (value) => {
        return String(value ?? '').replace(/[&<>"']/g, (character) => {
            const characters = {
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;'
            };

            return characters[character];
        });
    };

    const getProductDescription = (product) => {
        const description = String(product.descripcion || 'Sin descripción disponible').trim();
        const searchableDescription = `${product.nombre || ''} ${description}`
            .toLocaleLowerCase('es');
        const additionalDescription = [
            {
                pattern: /aud[ií]fonos|inal[aá]mbric/,
                text: 'Escucha música y contenido de audio sin cables, con libertad de movimiento.'
            },
            {
                pattern: /smartwatch|reloj inteligente/,
                text: 'Consulta funciones inteligentes de forma rápida desde tu muñeca.'
            },
            {
                pattern: /bocina|audio port[aá]til/,
                text: 'Lleva tu música a distintos espacios con un formato práctico y portátil.'
            }
        ].find((detail) => detail.pattern.test(searchableDescription));

        if (!additionalDescription) {
            return description;
        }

        const separator = /[.!?]$/.test(description) ? ' ' : '. ';
        return `${description}${separator}${additionalDescription.text}`;
    };

    const closeMessage = (confirmed = false) => {
        if (storeMessage.open) {
            storeMessage.close();
        }

        if (messageResolver) {
            messageResolver(confirmed);
            messageResolver = null;
        }
    };

    const showNotice = (title, message) => {
        storeMessageTitle.textContent = title;
        storeMessageText.textContent = message;
        storeMessageCancel.textContent = 'Cerrar';
        storeMessageConfirm.hidden = true;
        storeMessageLogin.hidden = true;
        storeMessageRegister.hidden = true;
        storeMessage.showModal();
    };

    const showLoginRequired = () => {
        storeMessageTitle.textContent = 'Inicia sesión';
        storeMessageText.textContent =
            'Es necesario iniciar sesión para agregar productos al carrito y comprar.';
        storeMessageCancel.textContent = 'Cerrar';
        storeMessageConfirm.hidden = true;
        storeMessageLogin.hidden = false;
        storeMessageRegister.hidden = false;
        storeMessage.showModal();
    };

    const askForConfirmation = (title, message, confirmLabel) => {
        storeMessageTitle.textContent = title;
        storeMessageText.textContent = message;
        storeMessageCancel.textContent = 'Cancelar';
        storeMessageConfirm.textContent = confirmLabel;
        storeMessageConfirm.hidden = false;
        storeMessageLogin.hidden = true;
        storeMessageRegister.hidden = true;
        storeMessage.showModal();

        return new Promise((resolve) => {
            messageResolver = resolve;
        });
    };

    storeMessageCancel.addEventListener('click', () => closeMessage(false));
    storeMessageConfirm.addEventListener('click', () => closeMessage(true));
    storeMessage.addEventListener('click', (event) => {
        if (event.target === storeMessage) {
            closeMessage(false);
        }
    });
    storeMessage.addEventListener('cancel', (event) => {
        event.preventDefault();
        closeMessage(false);
    });

    const updateCartCount = () => {
        const totalItems = cart.reduce((total, item) => {
            return total + item.cantidad;
        }, 0);

        cartCount.textContent = totalItems;
    };

    const renderProducts = () => {
        if (products.length === 0) {
            productsContainer.innerHTML =
                '<p>No hay productos disponibles por el momento.</p>';
            return;
        }

        const normalizedQuery = productQuery
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLocaleLowerCase('es');
        const visibleProducts = products.filter((product) => {
            const searchableText = [
                product.nombre,
                product.marca,
                product.descripcion
            ].filter(Boolean).join(' ')
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLocaleLowerCase('es');

            return searchableText.includes(normalizedQuery);
        });

        if (visibleProducts.length === 0) {
            productsContainer.innerHTML =
                '<p class="product-empty">No encontramos productos con esa búsqueda.</p>';
            return;
        }

        if (productSortOrder === 'price-desc') {
            visibleProducts.sort((first, second) => Number(second.precio) - Number(first.precio));
        } else if (productSortOrder === 'price-asc') {
            visibleProducts.sort((first, second) => Number(first.precio) - Number(second.precio));
        } else if (productSortOrder === 'name-asc') {
            visibleProducts.sort((first, second) => {
                return String(first.nombre || '').localeCompare(
                    String(second.nombre || ''),
                    'es',
                    { sensitivity: 'base' }
                );
            });
        }

        productsContainer.innerHTML = '';

        visibleProducts.forEach((product) => {
            const card = document.createElement('article');
            card.classList.add('product-card');

            const stock = Math.max(0, Math.floor(Number(product.stock) || 0));
            const image = product.imagen || '/images/logo-migbru.png';

            card.innerHTML = `
                <div class="product-image-container">
                    <img
                        src="${escapeHTML(image)}"
                        alt="${escapeHTML(product.nombre)}"
                        class="product-image"
                    >
                </div>

                <div class="product-info">
                    <h3>${escapeHTML(product.nombre)}</h3>

                    <p class="product-description">
                        ${escapeHTML(getProductDescription(product))}
                    </p>

                    <p class="product-price">
                        <strong>${formatPrice(product.precio)}</strong>
                        <span class="product-price-usd">≈ ${formatPriceUSD(Number(product.precio))}</span>
                    </p>

                    <div class="product-quantity-picker">
                        <span class="quantity-picker-label">Cantidad</span>
                        <div class="cart-item-controls product-quantity-controls"
                            data-stock="${stock}">
                            <button
                                type="button"
                                data-quantity-adjust="-1"
                                aria-label="Disminuir cantidad de ${escapeHTML(product.nombre)}"
                                disabled
                            >−</button>
                            <strong class="product-quantity" aria-live="polite">${stock > 0 ? 1 : 0}</strong>
                            <button
                                type="button"
                                data-quantity-adjust="1"
                                aria-label="Aumentar cantidad de ${escapeHTML(product.nombre)}"
                                ${stock <= 1 ? 'disabled' : ''}
                            >+</button>
                        </div>
                        <p class="product-stock">Disponibles: ${stock}</p>
                    </div>

                    <div class="product-actions">
                        <button
                            type="button"
                            class="add-cart-button"
                            data-action="add"
                            data-id="${Number(product.id)}"
                            ${stock <= 0 ? 'disabled' : ''}
                        >
                            Agregar al carrito
                        </button>

                        <button
                            type="button"
                            class="buy-now-button"
                            data-action="buy"
                            data-id="${Number(product.id)}"
                            ${stock <= 0 ? 'disabled' : ''}
                        >
                            Comprar ahora
                        </button>
                    </div>
                </div>
                <div class="product-watermark" aria-hidden="true">MIGBRU</div>
            `;

            const productImage = card.querySelector('.product-image');

            productImage.addEventListener('error', () => {
                productImage.src = '/images/logo-migbru.png';
            }, { once: true });

            productsContainer.appendChild(card);
        });
    };

    productSearch.addEventListener('input', () => {
        productQuery = productSearch.value.trim();
        renderProducts();
    });

    productSort.addEventListener('change', () => {
        productSortOrder = productSort.value;
        renderProducts();
    });

    const renderCart = () => {
        if (cart.length === 0) {
            cartItems.innerHTML = '<p>Tu carrito está vacío.</p>';
        } else {
            cartItems.innerHTML = '';

            cart.forEach((item) => {
                const itemElement = document.createElement('article');
                itemElement.classList.add('cart-item');

                const subtotal = Number(item.precio) * item.cantidad;

                itemElement.innerHTML = `
                    <div>
                        <h3>${escapeHTML(item.nombre)}</h3>
                        <p>Precio: ${formatPrice(item.precio)}</p>
                        <p class="cart-price-usd">≈ ${formatPriceUSD(Number(item.precio))}</p>
                        <p>Subtotal: ${formatPrice(subtotal)}</p>
                        <p class="cart-price-usd">≈ ${formatPriceUSD(subtotal)}</p>
                    </div>

                    <div class="cart-item-controls">
                        <button
                            type="button"
                            data-action="decrease"
                            data-id="${Number(item.id)}"
                            aria-label="Disminuir cantidad"
                        >−</button>

                        <strong>${item.cantidad}</strong>

                        <button
                            type="button"
                            data-action="increase"
                            data-id="${Number(item.id)}"
                            aria-label="Aumentar cantidad"
                        >+</button>

                        <button
                            type="button"
                            class="cart-remove-button"
                            data-action="remove"
                            data-id="${Number(item.id)}"
                        >
                            Eliminar
                        </button>
                    </div>
                `;

                cartItems.appendChild(itemElement);
            });
        }

        const subtotal = cart.reduce((total, item) => {
            return total + Number(item.precio) * item.cantidad;
        }, 0);

        cartSubtotal.textContent = formatPrice(subtotal);
        cartTotal.textContent = formatPrice(subtotal);
        document.getElementById('cart-subtotal-usd').textContent =
            `≈ ${formatPriceUSD(subtotal)}`;
        document.getElementById('cart-total-usd').textContent =
            `≈ ${formatPriceUSD(subtotal)}`;

        updateCartCount();
    };

    const saveCart = () => {
        cartSavePromise = cartSavePromise.then(async () => {
            if (!usuario) {
                cart = [];
                renderCart();
                return;
            }

            const response = await fetch('/api/cart', {
                method: 'PUT',
                credentials: 'same-origin',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    items: cart.map((item) => ({
                        productoId: item.id,
                        cantidad: item.cantidad
                    }))
                })
            });
            const result = await response.json();
            if (!response.ok) {
                throw new Error(result.mensaje || 'No fue posible guardar el carrito.');
            }

            cart = result.items;
            renderCart();
        }).catch(async (error) => {
            console.error('Error al guardar el carrito:', error);
            showNotice('No se pudo guardar el carrito', error.message);
            try {
                const response = await fetch('/api/cart', { credentials: 'same-origin' });
                if (response.ok) {
                    const result = await response.json();
                    cart = result.items;
                    renderCart();
                }
            } catch (loadError) {
                console.error('Error al restaurar el carrito:', loadError);
            }
        });

        return cartSavePromise;
    };

    const addToCart = (product, quantity = 1) => {
        const requestedQuantity = Number(quantity);
        const existingItem = cart.find((item) => {
            return Number(item.id) === Number(product.id);
        });

        if (!Number.isInteger(requestedQuantity) || requestedQuantity < 1) {
            showNotice('Cantidad no válida', 'Selecciona una cantidad entera mayor que cero.');
            return false;
        }

        if (existingItem) {
            if (existingItem.cantidad + requestedQuantity > Number(product.stock)) {
                showNotice('Existencias insuficientes', 'La cantidad seleccionada supera las unidades disponibles.');
                return false;
            }

            existingItem.cantidad += requestedQuantity;
        } else {
            if (Number(product.stock) < requestedQuantity) {
                showNotice('Existencias insuficientes', 'La cantidad seleccionada supera las unidades disponibles.');
                return false;
            }

            cart.push({
                id: Number(product.id),
                nombre: product.nombre,
                precio: Number(product.precio),
                imagen: product.imagen,
                cantidad: requestedQuantity,
                stock: Number(product.stock)
            });
        }

        renderCart();
        saveCart();
        return true;
    };

    productsContainer.addEventListener('click', (event) => {
        const quantityButton = event.target.closest('button[data-quantity-adjust]');

        if (quantityButton) {
            const quantityControls = quantityButton.closest('.product-quantity-controls');
            const quantityValue = quantityControls.querySelector('.product-quantity');
            const availableStock = Number(quantityControls.dataset.stock);
            const nextQuantity = Number(quantityValue.textContent) +
                Number(quantityButton.dataset.quantityAdjust);
            const clampedQuantity = Math.max(1, Math.min(nextQuantity, availableStock));

            quantityValue.textContent = clampedQuantity;
            quantityControls.querySelector('[data-quantity-adjust="-1"]').disabled =
                clampedQuantity <= 1;
            quantityControls.querySelector('[data-quantity-adjust="1"]').disabled =
                clampedQuantity >= availableStock;
            return;
        }

        const button = event.target.closest('button[data-action]');

        if (!button) {
            return;
        }

        const productId = Number(button.dataset.id);

        const product = products.find((item) => {
            return Number(item.id) === productId;
        });

        if (!product) {
            return;
        }

        if (!usuario) {
            showLoginRequired();
            return;
        }

        const quantityDisplay = button.closest('.product-card').querySelector('.product-quantity');
        const quantity = Number(quantityDisplay.textContent);

        if (button.dataset.action === 'buy') {
            if (!Number.isInteger(quantity) || quantity < 1 || quantity > Number(product.stock)) {
                showNotice('Cantidad no válida', 'Selecciona una cantidad disponible para este producto.');
                return;
            }

            beginCheckout(
                [{ productoId: Number(product.id), cantidad: quantity }],
                button
            );
            return;
        }

        addToCart(product, quantity);
    });

    cartItems.addEventListener('click', (event) => {
        const button = event.target.closest('button[data-action]');

        if (!button) {
            return;
        }

        const productId = Number(button.dataset.id);

        const item = cart.find((product) => {
            return Number(product.id) === productId;
        });

        if (!item) {
            return;
        }

        if (button.dataset.action === 'increase') {
            if (item.cantidad < item.stock) {
                item.cantidad++;
            } else {
                showNotice('Existencias alcanzadas', 'Ya agregaste todas las unidades disponibles de este producto.');
            }
        }

        if (button.dataset.action === 'decrease') {
            item.cantidad--;

            if (item.cantidad <= 0) {
                cart = cart.filter((product) => {
                    return Number(product.id) !== productId;
                });
            }
        }

        if (button.dataset.action === 'remove') {
            cart = cart.filter((product) => {
                return Number(product.id) !== productId;
            });
        }

        renderCart();
        saveCart();
    });

    const openCart = () => {
        cartSection.hidden = false;
        cartToggle.setAttribute('aria-expanded', 'true');
        document.body.classList.add('cart-open');
        renderCart();
        closeCartButton.focus();
    };

    const closeCart = () => {
        cartSection.hidden = true;
        cartToggle.setAttribute('aria-expanded', 'false');
        document.body.classList.remove('cart-open');
        cartToggle.focus();
    };

    cartToggle.setAttribute('aria-expanded', 'false');
    cartToggle.addEventListener('click', openCart);
    closeCartButton.addEventListener('click', closeCart);
    cartSection.addEventListener('click', (event) => {
        if (event.target === cartSection) {
            closeCart();
        }
    });
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !storeMessage.open && !cartSection.hidden) {
            closeCart();
        }
    });

    
    const beginCheckout = async (items, button) => {
        const originalButtonText = button.textContent;
        button.disabled = true;
        button.textContent = 'Preparando pago...';

        try {
            const response = await fetch('/api/payments/checkout', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ items })
            });

            const data = await response.json();

            if (response.status === 401) {
                showLoginRequired();
                return;
            }

            if (!response.ok) {
                throw new Error(data.mensaje || 'No fue posible preparar el pago.');
            }

            if (!data.url) {
                throw new Error('Square no proporcionó un enlace de pago.');
            }

            window.location.href = data.url;
        } catch (error) {
            console.error('Error en el checkout:', error);
            showNotice(
                'No se pudo preparar el pago',
                'Intenta de nuevo en unos momentos. Tu carrito sigue guardado.'
            );
        } finally {
            button.disabled = false;
            button.textContent = originalButtonText;
        }
    };

    const renderHistory = (pedidos) => {
        orderHistoryItems.replaceChildren();
        if (pedidos.length === 0) {
            const empty = document.createElement('p');
            empty.textContent = 'Aún no tienes compras registradas.';
            orderHistoryItems.appendChild(empty);
            return;
        }

        pedidos.forEach((pedido) => {
            const card = document.createElement('article');
            card.className = 'order-history-card';
            const date = new Date(pedido.fecha);
            const formattedDate = Number.isNaN(date.getTime())
                ? 'Fecha no disponible'
                : date.toLocaleString('es-MX');
            const items = pedido.items.map((item) =>
                `<li>${escapeHTML(item.nombre)} — ${item.cantidad} × ${formatPrice(item.precio)}</li>`
            ).join('');
            card.innerHTML = `
                <h3>Pedido #${Number(pedido.id)} · ${formattedDate}</h3>
                <ul>${items}</ul>
                <p>Total: <strong>${formatPrice(pedido.total)}</strong></p>
            `;
            orderHistoryItems.appendChild(card);
        });
    };

    const loadHistory = async () => {
        if (!usuario) {
            orderHistory.hidden = true;
            return;
        }

        orderHistory.hidden = false;
        const response = await fetch('/api/payments/history', {
            credentials: 'same-origin'
        });
        const result = await response.json();
        if (!response.ok) {
            throw new Error(result.mensaje || 'No fue posible cargar el historial.');
        }
        renderHistory(result.pedidos);
    };

    const handlePaymentReturn = async () => {
        const orderId = new URLSearchParams(window.location.search).get('pedido');
        if (!orderId || !usuario) return;

        try {
            let pedido;
            for (let attempt = 0; attempt < 12; attempt++) {
                const response = await fetch(`/api/payments/orders/${encodeURIComponent(orderId)}`, {
                    credentials: 'same-origin'
                });
                const result = await response.json();
                if (!response.ok) {
                    throw new Error(result.mensaje || 'No fue posible confirmar el pedido.');
                }
                pedido = result;
                if (pedido.estado !== 'pendiente') break;
                await new Promise((resolve) => setTimeout(resolve, 1500));
            }

            if (pedido.estado === 'pagado') {
                const cartResponse = await fetch('/api/cart', {
                    credentials: 'same-origin'
                });
                const cartResult = await cartResponse.json();
                if (!cartResponse.ok) {
                    throw new Error(cartResult.mensaje || 'No fue posible actualizar el carrito.');
                }
                cart = cartResult.items;
                renderCart();
                await loadHistory();
                showNotice('Compra exitosa', 'Tu pago fue confirmado y el historial de compras se actualizó.');
                window.history.replaceState({}, '', window.location.pathname);
            } else {
                showNotice(
                    'Pago pendiente',
                    'Aún no recibimos la confirmación de Square. El carrito se conservará hasta confirmar el pago.'
                );
            }
        } catch (error) {
            console.error('Error al confirmar el regreso del pago:', error);
            showNotice('No se pudo confirmar la compra', error.message);
        }
    };

    checkoutButton.addEventListener('click', async () => {
        if (cart.length === 0) {
            showNotice('Carrito vacío', 'Agrega productos al carrito antes de continuar.');
            return;
        }

        if (!usuario) {
            showLoginRequired();
            return;
        }

        const confirmar = await askForConfirmation(
            'Continuar con la compra',
            'Se abrirá la página segura de pago para completar tu compra.',
            'Continuar'
        );

        if (confirmar) {
            beginCheckout(
                cart.map((item) => ({
                    productoId: item.id,
                    cantidad: item.cantidad
                })),
                checkoutButton
            );
        }
    });


    const loadProducts = async () => {
        try {
            const response = await fetch('/api/products');

            if (!response.ok) {
                throw new Error('No se pudieron cargar los productos.');
            }

            products = await response.json();

            renderProducts();
            renderCart();

        } catch (error) {
            productsContainer.innerHTML =
                '<p>No fue posible cargar los productos.</p>';

            console.error(error);
        }
    };

    const initialize = async () => {
        try {
            const sessionResponse = await fetch('/api/auth/session', {
                credentials: 'same-origin'
            });
            if (sessionResponse.ok) {
                const sessionResult = await sessionResponse.json();
                usuario = sessionResult.autenticado ? sessionResult.usuario : null;
            } else if (sessionResponse.status !== 401) {
                throw new Error('No fue posible verificar la sesión.');
            }

            if (usuario) {
                const cartResponse = await fetch('/api/cart', {
                    credentials: 'same-origin'
                });
                const cartResult = await cartResponse.json();
                if (!cartResponse.ok) {
                    throw new Error(cartResult.mensaje || 'No fue posible cargar el carrito.');
                }
                cart = cartResult.items;
            }

            renderCart();
            await loadProducts();
            await loadHistory();
            await handlePaymentReturn();
        } catch (error) {
            console.error('Error al iniciar la tienda:', error);
            showNotice('No se pudo cargar tu cuenta', error.message);
            renderCart();
            await loadProducts();
        }
    };

    initialize();
});
