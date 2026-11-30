document.addEventListener('DOMContentLoaded', () => {
    const formulario = document.getElementById('search-form');
    const contenedor = document.getElementById('search-results');
    const mensaje = document.getElementById('search-message');

    formulario.addEventListener('submit', (event) => {
        event.preventDefault();
        buscarProductos();
    });

    formulario.addEventListener('input', () => {
        window.clearTimeout(formulario.busquedaPendiente);
        formulario.busquedaPendiente = window.setTimeout(buscarProductos, 350);
    });

    buscarProductos();

    async function buscarProductos() {
        const parametros = new URLSearchParams(new FormData(formulario));
        mensaje.textContent = 'Buscando productos...';

        try {
            const respuesta = await fetch(`/api/search?${parametros.toString()}`);
            const resultado = await respuesta.json();

            if (!respuesta.ok) {
                contenedor.innerHTML = '';
                mensaje.textContent = resultado.mensaje || 'No fue posible realizar la búsqueda.';
                return;
            }

            renderizarProductos(resultado.productos);
            mensaje.textContent = resultado.total === 0
                ? 'No se encontraron productos.'
                : `${resultado.total} producto${resultado.total === 1 ? '' : 's'} encontrado${resultado.total === 1 ? '' : 's'}.`;
        } catch (error) {
            contenedor.innerHTML = '';
            mensaje.textContent = 'No fue posible conectar con el servidor.';
        }
    }

    function renderizarProductos(productos) {
        if (productos.length === 0) {
            contenedor.innerHTML = '';
            return;
        }

        contenedor.innerHTML = productos.map((producto) => `
            <article class="product-card search-product-card">
                ${producto.imagen ? `<img src="${escaparHTML(producto.imagen)}" alt="${escaparHTML(producto.nombre)}" class="search-product-image">` : ''}
                <h3>${escaparHTML(producto.nombre)}</h3>
                <p>${escaparHTML(producto.descripcion || 'Producto disponible en MIGBRU.')}</p>
                <p class="product-price">$${Number(producto.precio).toFixed(2)}</p>
                <p>Disponibles: ${Number(producto.stock)}</p>
            </article>
        `).join('');
    }

    function escaparHTML(texto) {
        const elemento = document.createElement('div');
        elemento.textContent = String(texto);
        return elemento.innerHTML;
    }
});
