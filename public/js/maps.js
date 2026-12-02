
document.addEventListener('DOMContentLoaded', () => {
    window.actualizarMapaUsuario = async (latitud, longitud) => {
        const contenedor = document.getElementById('user-map');
        const textoUbicacion = document.getElementById('user-location');

        if (!contenedor) return;

        try {
            const respuesta = await fetch('/api/maps/config');
            const configuracion = await respuesta.json();

            if (!respuesta.ok) {
                contenedor.textContent = configuracion.mensaje;
                contenedor.classList.add('map-message');
                return;
            }

            await cargarGoogleMaps(configuracion.apiKey);

            const posicion = {
                lat: Number(latitud),
                lng: Number(longitud)
            };

            const mapa = new google.maps.Map(contenedor, {
                center: posicion,
                zoom: 15,
                mapTypeControl: false,
                streetViewControl: false,
                fullscreenControl: true
            });

            new google.maps.Marker({
                position: posicion,
                map: mapa,
                title: 'Tu ubicación'
            });

            textoUbicacion.textContent =
                `Latitud: ${Number(latitud).toFixed(4)}, Longitud: ${Number(longitud).toFixed(4)}`;

        } catch (error) {
            console.error('Error al cargar Google Maps:', error);
            contenedor.textContent = 'No fue posible cargar el mapa.';
            contenedor.classList.add('map-message');
        }
    };

    window.dispatchEvent(new Event('maps-listo'));
});

let cargaGoogleMaps = null;

function cargarGoogleMaps(apiKey) {
    if (window.google?.maps?.Map && window.google?.maps?.Marker) {
        return Promise.resolve();
    }

    if (cargaGoogleMaps) {
        return cargaGoogleMaps;
    }

    cargaGoogleMaps = new Promise((resolve, reject) => {
        window.migbruGoogleMapsReady = () => {
            if (window.google?.maps?.Map && window.google?.maps?.Marker) {
                resolve();
            } else {
                reject(new Error('Google Maps no inicializó correctamente sus componentes.'));
            }
        };

        const script = document.createElement('script');

        script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&callback=migbruGoogleMapsReady`;

        script.async = true;
        script.defer = true;

        script.onerror = () => {
            reject(new Error('No se pudo cargar Google Maps.'));
        };

        document.head.appendChild(script);
    });

    return cargaGoogleMaps;
}
