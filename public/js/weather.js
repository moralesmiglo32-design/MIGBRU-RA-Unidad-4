
document.addEventListener('DOMContentLoaded', () => {
    const cityElement = document.getElementById('weather-city');
    const temperatureElement = document.getElementById('weather-temperature');
    const descriptionElement = document.getElementById('weather-description');
    const humidityElement = document.getElementById('weather-humidity');
    const windElement = document.getElementById('weather-wind');

    const showWeather = async () => {
        try {
            const response = await fetch(
                '/api/weather?lat=31.7333&lon=-106.4833'
            );

            if (!response.ok) {
                throw new Error('Error al consultar el clima');
            }

            const weather = await response.json();

            cityElement.textContent = weather.name;
            temperatureElement.textContent = `${Math.round(weather.main.temp)} °C`;
            descriptionElement.textContent = weather.weather[0].description;
            humidityElement.textContent = `Humedad: ${weather.main.humidity}%`;
            windElement.textContent = `Viento: ${weather.wind.speed} m/s`;

        } catch (error) {
            cityElement.textContent = 'No se pudo consultar el clima.';
            console.error(error);
        }
    };

    showWeather();
});
