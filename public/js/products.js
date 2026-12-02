
document.addEventListener('DOMContentLoaded', () => {
    const productsContainer = document.getElementById('products-container');
    const cartToggle = document.getElementById('cart-toggle');
    const cartCount = document.getElementById('cart-count');
    const cartSection = document.getElementById('cart-section');
    const cartItems = document.getElementById('cart-items');
    const cartSubtotal = document.getElementById('cart-subtotal');
    const cartTotal = document.getElementById('cart-total');
    const continueShopping = document.getElementById('continue-shopping');
    const checkoutButton = document.getElementById('checkout-button');

    let products = [];
    let cart = [];

    try {
        cart = JSON.parse(localStorage.getItem('migbru-cart')) || [];
    } catch (error) {
        cart = [];
    }

    const formatPrice = (price) => {
        return Number(price).toLocaleString('es-MX', {
            style: 'currency',
            currency: 'MXN'
        });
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

    const saveCart = () => {
        localStorage.setItem('migbru-cart', JSON.stringify(cart));
    };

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

        productsContainer.innerHTML = '';

        products.forEach((product) => {
            const card = document.createElement('article');
            card.classList.add('product-card');

            const stock = Number(product.stock);
            const image = product.imagen || '/images/producto-default.png';

            card.innerHTML = `
                <div class="product-image-container">
                    <img
                        src="${escapeHTML(image)}"
                        alt="${escapeHTML(product.nombre)}"
                        class="product-image"
                    >
                </div>

                <div class="product-info">
                    <p class="product-brand">
                        ${escapeHTML(product.marca || 'Sin marca')}
                    </p>

                    <h3>${escapeHTML(product.nombre)}</h3>

                    <p class="product-description">
                        ${escapeHTML(product.descripcion || 'Sin descripción disponible')}
                    </p>

                    <p class="product-price">
                        ${formatPrice(product.precio)}
                    </p>

                    <p class="product-stock">
                        Disponibles: ${stock}
                    </p>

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
            `;

            const productImage = card.querySelector('.product-image');

            productImage.addEventListener('error', () => {
                productImage.src = '/images/producto-default.png';
            }, { once: true });

            productsContainer.appendChild(card);
        });
    };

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
                        <p>Subtotal: ${formatPrice(subtotal)}</p>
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

        updateCartCount();
        saveCart();
    };

    const addToCart = (product) => {
        const existingItem = cart.find((item) => {
            return Number(item.id) === Number(product.id);
        });

        if (existingItem) {
            if (existingItem.cantidad >= Number(product.stock)) {
                alert('No hay más unidades disponibles de este producto.');
                return false;
            }

            existingItem.cantidad++;
        } else {
            if (Number(product.stock) <= 0) {
                alert('Este producto no tiene existencias.');
                return false;
            }

            cart.push({
                id: Number(product.id),
                nombre: product.nombre,
                precio: Number(product.precio),
                imagen: product.imagen,
                cantidad: 1,
                stock: Number(product.stock)
            });
        }

        renderCart();
        return true;
    };

    productsContainer.addEventListener('click', (event) => {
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

        const added = addToCart(product);

        if (added && button.dataset.action === 'buy') {
            cartSection.hidden = false;
            cartSection.scrollIntoView({ behavior: 'smooth' });
        }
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
                alert('Ya alcanzaste el máximo de existencias.');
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
    });

    cartToggle.addEventListener('click', () => {
        cartSection.hidden = !cartSection.hidden;

        if (!cartSection.hidden) {
            renderCart();
            cartSection.scrollIntoView({ behavior: 'smooth' });
        }
    });

    continueShopping.addEventListener('click', () => {
        cartSection.hidden = true;
        productsContainer.scrollIntoView({ behavior: 'smooth' });
    });

    
    checkoutButton.addEventListener('click', async () => {
        if (cart.length === 0) {
            alert('Agrega productos al carrito antes de continuar.');
            return;
        }

        const confirmar = confirm(
            'Serás redirigido a Square para completar tu compra. ¿Deseas continuar?'
        );

        if (!confirmar) {
            return;
        }

        checkoutButton.disabled = true;
        checkoutButton.textContent = 'Preparando pago...';

        try {
            const response = await fetch('/api/payments/checkout', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    items: cart.map(item => ({
                        productoId: item.id,
                        cantidad: item.cantidad
                    }))
                })
            });

            const data = await response.json();

            if (response.status === 401) {
                alert('Debes iniciar sesión antes de realizar una compra.');
                window.location.href = '/login';
                return;
            }

            if (!response.ok) {
                throw new Error(
                    data.mensaje || 'No fue posible preparar el pago.'
                );
            }

            if (!data.url) {
                throw new Error('Square no proporcionó un enlace de pago.');
            }

            window.location.href = data.url;

        } catch (error) {
            console.error('Error en el checkout:', error);
            alert(error.message);
        } finally {
            checkoutButton.disabled = false;
            checkoutButton.textContent = 'Proceder al pago';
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

    renderCart();
    loadProducts();
});
