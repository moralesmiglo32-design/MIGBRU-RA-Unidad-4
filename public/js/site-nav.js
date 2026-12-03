document.addEventListener('DOMContentLoaded', async () => {
    const nav = document.querySelector('header nav');
    let dropdown = document.getElementById('environment-dropdown');

    if (nav && !dropdown) {
        dropdown = document.createElement('div');
        dropdown.className = 'environment-dropdown';
        dropdown.id = 'environment-dropdown';
        dropdown.innerHTML = `
            <button type="button" class="environment-toggle" id="environment-toggle"
                aria-expanded="false" aria-controls="environment-panel"
                aria-label="Mostrar clima y ubicación">
                <svg class="environment-cloud-icon" viewBox="0 0 64 64" aria-hidden="true">
                    <path d="M18 45h29a11 11 0 0 0 1-22 16 16 0 0 0-30-3A13 13 0 0 0 18 45Z"
                        fill="#d9efff" stroke="#1685e8" stroke-width="3" stroke-linejoin="round"></path>
                    <path d="M23 29c3-5 8-7 13-6" fill="none" stroke="#ffffff"
                        stroke-width="3" stroke-linecap="round"></path>
                </svg>
                <svg class="environment-toggle-arrow" id="environment-arrow"
                    viewBox="0 0 24 24" aria-hidden="true">
                    <path d="m6 9 6 6 6-6" fill="none" stroke="currentColor"
                        stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>
                </svg>
            </button>
            <div class="environment-panel" id="environment-panel" hidden>
                <div class="environment-panel-heading">
                    <h3>Información del entorno</h3>
                    <p>Datos de tu entorno actual</p>
                </div>
                <div class="environment-panel-cards">
                    <article class="environment-mini-card weather-mini-card">
                        <div class="environment-mini-heading">
                            <span class="environment-mini-icon">☀</span>
                            <h3>Clima actual</h3>
                        </div>
                        <p id="weather-city">Buscando ubicación...</p>
                        <strong id="weather-temperature">-- °C</strong>
                        <p id="weather-description">Esperando información del clima...</p>
                        <div class="weather-details">
                            <p id="weather-humidity">Humedad: --</p>
                            <p id="weather-wind">Viento: --</p>
                        </div>
                    </article>
                    <article class="environment-mini-card location-mini-card">
                        <div class="environment-mini-heading">
                            <span class="environment-mini-icon">⌖</span>
                            <h3>Mi ubicación</h3>
                        </div>
                        <p id="user-location">Esperando permiso de ubicación...</p>
                        <iframe id="environment-map" class="environment-map"
                            title="Mapa de la sede principal" loading="lazy"
                            referrerpolicy="no-referrer"></iframe>
                        <a class="environment-map-link" href="/search">Buscar puntos de atención</a>
                    </article>
                </div>
            </div>`;
        nav.appendChild(dropdown);
    }

    if (dropdown) {
        const toggle = document.getElementById('environment-toggle');
        const panel = document.getElementById('environment-panel');
        const arrow = document.getElementById('environment-arrow');

        toggle.addEventListener('click', () => {
            const isOpen = !panel.hidden;
            panel.hidden = isOpen;
            toggle.setAttribute('aria-expanded', String(!isOpen));
            arrow.classList.toggle('is-open', !isOpen);
        });

        document.addEventListener('click', (event) => {
            if (!dropdown.contains(event.target)) {
                panel.hidden = true;
                toggle.setAttribute('aria-expanded', 'false');
                arrow.classList.remove('is-open');
            }
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && !panel.hidden) {
                panel.hidden = true;
                toggle.setAttribute('aria-expanded', 'false');
                arrow.classList.remove('is-open');
                toggle.focus();
            }
        });
    }

    const navigation = document.getElementById('nav-links');
    if (!navigation) return;

    let usuario = null;
    try {
        const respuesta = await fetch('/api/auth/session', {
            credentials: 'same-origin'
        });
        if (respuesta.ok) {
            const resultado = await respuesta.json();
            usuario = resultado.autenticado ? resultado.usuario : null;
        } else if (respuesta.status !== 401) {
            throw new Error('No fue posible consultar la sesión.');
        }
    } catch (error) {
        console.error('Error al consultar la sesión:', error);
    }

    const links = [
        { label: 'Inicio', href: '/' },
        { label: 'Productos', href: '/products' },
        { label: 'Buscar', href: '/search' }
    ];

    if (!usuario) {
        links.push(
            { label: 'Iniciar sesión', href: '/login' },
            { label: 'Crear cuenta', href: '/register' }
        );
    }

    navigation.replaceChildren();
    links.forEach(({ label, href }) => {
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.href = href;
        link.textContent = label;

        if (window.location.pathname === href) {
            link.classList.add('active');
            link.setAttribute('aria-current', 'page');
        }

        item.appendChild(link);
        navigation.appendChild(item);
    });

    if (usuario) {
        const greeting = document.createElement('li');
        greeting.className = 'nav-user-greeting';
        greeting.textContent = `Hola, ${usuario.nombre}`;

        const logoutItem = document.createElement('li');
        const logoutButton = document.createElement('button');
        logoutButton.type = 'button';
        logoutButton.className = 'nav-logout';
        logoutButton.textContent = 'Cerrar sesión';
        logoutButton.addEventListener('click', async () => {
            logoutButton.disabled = true;
            try {
                const respuesta = await fetch('/api/auth/logout', {
                    method: 'POST',
                    credentials: 'same-origin'
                });
                const resultado = await respuesta.json();
                if (!respuesta.ok) {
                    throw new Error(resultado.mensaje || 'No fue posible cerrar sesión.');
                }
                window.location.href = '/';
            } catch (error) {
                console.error('Error al cerrar sesión:', error);
                logoutButton.disabled = false;
                window.alert(error.message || 'No fue posible cerrar sesión.');
            }
        });
        logoutItem.appendChild(logoutButton);
        navigation.append(greeting, logoutItem);
    }
});
