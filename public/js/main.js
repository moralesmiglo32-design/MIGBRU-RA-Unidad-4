
document.addEventListener('DOMContentLoaded', () => {
    const locationElement = document.getElementById('user-location');
    const navLinks = document.getElementById('nav-links');

    // Consultar y actualizar la sesión
    const verificarSesion = async () => {
        if (!navLinks) return;

        try {
            const respuesta = await fetch('/api/auth/session', {
                credentials: 'same-origin',
                cache: 'no-store'
            });

            const resultado = await respuesta.json();

            if (respuesta.ok && resultado.autenticado) {
                navLinks.innerHTML = `
                    <li><a href="/" class="active">Inicio</a></li>
                    <li><a href="/products">Productos</a></li>
                    <li><a href="/map">Mapa</a></li>
                    <li><span id="welcome-user"></span></li>
                    <li><button type="button" id="logout-button">Cerrar sesión</button></li>
                `;

                document.getElementById('welcome-user').textContent =
                    `Bienvenido, ${resultado.usuario.nombre}`;

                const logoutButton = document.getElementById('logout-button');

                logoutButton.addEventListener('click', async () => {
                    try {
                        const respuesta = await fetch('/api/auth/logout', {
                            method: 'POST',
                            credentials: 'same-origin'
                        });

                        if (respuesta.ok) {
                            window.location.replace('/');
                        }
                    } catch (error) {
                        console.error('Error al cerrar sesión:', error);
                    }
                });
            } else {
                // Restaurar el menú cuando no hay sesión
                navLinks.innerHTML = `
                    <li><a href="/" class="active">Inicio</a></li>
                    <li><a href="/products">Productos</a></li>
                    <li><a href="/map">Mapa</a></li>
                    <li><a href="/login">Iniciar sesión</a></li>
                    <li><a href="/register">Crear cuenta</a></li>
                `;
            }
        } catch (error) {
            console.error('Error al consultar la sesión:', error);
        }
    };

    verificarSesion();

    window.addEventListener('pageshow', verificarSesion);

    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
            verificarSesion();
        }
    });

    // Obtener ubicación del usuario
    if (locationElement) {
        if (!navigator.geolocation) {
            locationElement.textContent =
                'Tu navegador no permite obtener la ubicación.';
        } else {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const latitude = position.coords.latitude;
                    const longitude = position.coords.longitude;

                    locationElement.textContent =
                        `Latitud: ${latitude.toFixed(4)}, Longitud: ${longitude.toFixed(4)}`;

                    if (typeof window.actualizarMapaUsuario === 'function') {
                         window.actualizarMapaUsuario(latitude, longitude);
                    } else {
                        window.addEventListener('maps-listo', () => {
                            window.actualizarMapaUsuario(latitude, longitude);
                        }, { once: true });
                    }
                },
                () => {
                    locationElement.textContent =
                        'No se pudo obtener tu ubicación. Revisa los permisos del navegador.';
                }
            );
        }
    }
});
