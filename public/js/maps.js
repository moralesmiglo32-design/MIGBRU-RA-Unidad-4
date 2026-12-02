const buildMapUrl = (location) => {
    const latitude = Number(location.lat);
    const longitude = Number(location.lng);
    const latitudeOffset = 0.006;
    const longitudeOffset = 0.008;
    const bounds = [
        longitude - longitudeOffset,
        latitude - latitudeOffset,
        longitude + longitudeOffset,
        latitude + latitudeOffset
    ].join(',');

    return `https://www.openstreetmap.org/export/embed.html?bbox=${bounds}&layer=mapnik&marker=${latitude}%2C${longitude}`;
};

const setMapLocation = (frame, location) => {
    if (!frame) {
        return;
    }

    frame.src = buildMapUrl(location);
};

window.actualizarMapaUsuario = (latitud, longitud) => {
    const map = document.getElementById('environment-map');

    if (!map) {
        return;
    }

    const location = {
        lat: Number(latitud),
        lng: Number(longitud)
    };

    if (Number.isFinite(location.lat) && Number.isFinite(location.lng)) {
        setMapLocation(map, location);
        map.title = 'Mapa de tu ubicación actual';
    }
};

document.addEventListener('DOMContentLoaded', () => {
    const locations = window.migbruLocations || [];
    const principalLocation = locations[0];
    const environmentMap = document.getElementById('environment-map');
    const companyMap = document.getElementById('home-company-map');
    const homeLocationAddress = document.getElementById('home-location-address');
    const locationsMap = document.getElementById('locations-map');
    const locationQuery = document.getElementById('location-query');
    const locationResults = document.getElementById('location-results');
    const selectedName = document.getElementById('selected-location-name');
    const selectedAddress = document.getElementById('selected-location-address');

    if (principalLocation) {
        setMapLocation(environmentMap, principalLocation);
        setMapLocation(companyMap, principalLocation);

        if (homeLocationAddress) {
            homeLocationAddress.textContent = principalLocation.address;
        }
    }

    if (!locationsMap || !locationResults || !locationQuery || !principalLocation) {
        return;
    }

    let selectedId = principalLocation.id;

    const selectLocation = (location) => {
        selectedId = location.id;
        selectedName.textContent = location.name;
        selectedAddress.textContent = location.address;
        setMapLocation(locationsMap, location);
        renderLocations(locationQuery.value);
    };

    const normalizeText = (value) => value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLocaleLowerCase('es');

    const renderLocations = (query) => {
        const searchTerm = normalizeText(query.trim());
        const matches = locations.filter((location) => {
            return normalizeText(`${location.name} ${location.address}`).includes(searchTerm);
        }).sort((first, second) => {
            return Number(second.id === principalLocation.id) - Number(first.id === principalLocation.id);
        });

        locationResults.replaceChildren();

        if (matches.length === 0) {
            const emptyMessage = document.createElement('p');
            emptyMessage.className = 'location-empty';
            emptyMessage.textContent = 'No encontramos ubicaciones con esa búsqueda.';
            locationResults.appendChild(emptyMessage);
            return;
        }

        matches.forEach((location) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'location-result';
            button.classList.toggle('is-selected', location.id === selectedId);
            button.setAttribute('aria-pressed', String(location.id === selectedId));

            const name = document.createElement('strong');
            name.textContent = location.name;
            const address = document.createElement('span');
            address.textContent = location.address;

            button.append(name, address);
            button.addEventListener('click', () => selectLocation(location));
            locationResults.appendChild(button);
        });
    };

    locationQuery.addEventListener('input', () => {
        renderLocations(locationQuery.value);
    });

    selectLocation(principalLocation);
});

window.dispatchEvent(new Event('maps-listo'));
