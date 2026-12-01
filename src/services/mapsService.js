const obtenerApiKey = () => process.env.GOOGLE_MAPS_API_KEY?.trim() || '';

const validarCoordenadas = (latitud, longitud) => {
    const lat = Number(latitud);
    const lng = Number(longitud);

    return Number.isFinite(lat) &&
        Number.isFinite(lng) &&
        lat >= -90 && lat <= 90 &&
        lng >= -180 && lng <= 180
        ? { lat, lng }
        : null;
};

module.exports = {
    obtenerApiKey,
    validarCoordenadas
};
