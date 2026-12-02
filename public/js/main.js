document.addEventListener('DOMContentLoaded', () => {
    const locationElement = document.getElementById('user-location');

    if (!locationElement) {
        return;
    }

    if (!navigator.geolocation) {
        locationElement.textContent =
            'Tu navegador no permite obtener la ubicación.';
        return;
    }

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
});
