// Open-Meteo API - Free, no API key required
const API_URL = 'https://api.open-meteo.com/v1/forecast';

// Cities configuration
const CITIES = [
    { name: 'Brisbane', latitude: -27.46977, longitude: 153.02512, timezone: 'Australia/Brisbane' },
    { name: 'Jinan', latitude: 36.6683, longitude: 117.0208, timezone: 'Asia/Shanghai' }
];

// DOM Elements
const weatherContainer = document.getElementById('weather-container');

// Map WMO weather code to a theme class for the card header gradient
function getWeatherTheme(code) {
    if (code === 0 || code === 1) return 'theme-clear';
    if (code === 2 || code === 3) return 'theme-cloudy';
    if (code === 45 || code === 48) return 'theme-foggy';
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'theme-rain';
    if (code >= 71 && code <= 77) return 'theme-snow';
    if (code >= 95) return 'theme-storm';
    return 'theme-default';
}

// Convert WMO weather code to OpenWeatherMap icon code
function getWeatherIcon(code) {
    if (code === 0) return '01d';
    if (code === 1) return '03d';
    if (code === 2) return '03d';
    if (code === 3) return '04d';
    if (code === 45 || code === 48) return '50d';
    if (code >= 51 && code <= 55) return '09d';
    if (code >= 61 && code <= 65) return '10d';
    if (code >= 66 && code <= 67) return '13d';
    if (code >= 71 && code <= 75) return '13d';
    if (code >= 80 && code <= 82) return '09d';
    if (code === 95) return '11d';
    if (code === 96 || code === 99) return '11d';
    return '10d';
}

// Convert WMO weather code to description
function getWeatherDescription(code) {
    if (code === 0) return 'Clear sky';
    if (code === 1) return 'Mainly clear';
    if (code === 2) return 'Partly cloudy';
    if (code === 3) return 'Overcast';
    if (code === 45 || code === 48) return 'Fog';
    if (code >= 51 && code <= 55) return 'Drizzle';
    if (code >= 61 && code <= 65) return 'Rain';
    if (code >= 66 && code <= 67) return 'Freezing rain';
    if (code >= 71 && code <= 75) return 'Snow';
    if (code >= 80 && code <= 82) return 'Rain showers';
    if (code === 95) return 'Thunderstorm';
    if (code === 96 || code === 99) return 'Thunderstorm with hail';
    return 'Unknown';
}

// Get weather data for a city
async function getCityWeather(city) {
    try {
        const response = await fetch(
            `${API_URL}?latitude=${city.latitude}&longitude=${city.longitude}` +
            `&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,wind_speed_10m,weather_code` +
            `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max,weather_code` +
            `&timezone=${city.timezone}&temperature_unit=celsius&wind_speed_unit=kmh`
        );

        if (!response.ok) return null;
        return await response.json();
    } catch (error) {
        console.error(`Error fetching weather for ${city.name}:`, error);
        return null;
    }
}

// Update Weather Information for a city card
function updateWeatherInfo(data, city, card) {
    const current = data.current;
    const daily = data.daily;

    // Apply weather theme to card header
    const header = card.querySelector('.card-header');
    header.className = `card-header ${getWeatherTheme(current.weather_code)}`;

    card.querySelector('.city-name').textContent = city.name;
    card.querySelector('.current-date').textContent = `Updated: ${new Date().toLocaleTimeString()}`;

    card.querySelector('.temperature').textContent = Math.round(current.temperature_2m);
    card.querySelector('.feels-like').textContent = Math.round(current.apparent_temperature);
    card.querySelector('.humidity').textContent = current.relative_humidity_2m;
    card.querySelector('.wind-speed').textContent = current.wind_speed_10m;
    card.querySelector('.rain-fall').textContent = (current.precipitation || 0).toFixed(1);

    const weatherDesc = getWeatherDescription(current.weather_code);
    card.querySelector('.weather-description').textContent = weatherDesc;

    const iconCode = getWeatherIcon(current.weather_code);
    card.querySelector('.weather-icon').src = `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
    card.querySelector('.weather-icon').alt = weatherDesc;

    // Render 3-day forecast
    // daily.time[0] is always today; slice(1, 4) is always the next 3 days,
    // so the forecast rolls forward automatically each time data is fetched.
    const forecastHTML = daily.time.slice(1, 4).map((date, i) => {
        const dateObj = new Date(date);
        const month = dateObj.getUTCMonth() + 1;
        const day = dateObj.getUTCDate();
        const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
        const tempMin = Math.round(daily.temperature_2m_min[i + 1]);
        const tempMax = Math.round(daily.temperature_2m_max[i + 1]);
        const rain = (daily.precipitation_sum[i + 1] || 0).toFixed(1);
        const wind = Math.round(daily.wind_speed_10m_max[i + 1]);
        const weatherCode = daily.weather_code[i + 1];
        const weatherDesc = getWeatherDescription(weatherCode);
        const iconCode = getWeatherIcon(weatherCode);

        return `
            <div class="forecast-item">
                <span class="day-name">${dayName}</span>
                <span class="forecast-date">${month}/${day}</span>
                <img class="forecast-icon" src="https://openweathermap.org/img/wn/${iconCode}@2x.png" alt="${weatherDesc}">
                <div class="forecast-temp">${tempMax}° / ${tempMin}°</div>
                <div class="forecast-details">
                    <span>🌧 ${rain}mm</span>
                    <span>💨 ${wind}km/h</span>
                </div>
            </div>
        `;
    }).join('');

    card.querySelector('.forecast-container').innerHTML = forecastHTML;
}

// Fetch and display all cities weather
async function loadWeather() {
    weatherContainer.innerHTML = '<p class="loading">Loading weather data...</p>';

    try {
        weatherContainer.innerHTML = CITIES.map(city => `
            <div class="city-card">
                <div class="card-header theme-default">
                    <h2 class="city-name">${city.name}</h2>
                    <p class="current-date">Loading...</p>
                </div>
                <div class="card-body">
                    <div class="weather-main">
                        <div class="temperature-container">
                            <span class="temperature">--</span>°C
                        </div>
                        <div class="weather-info">
                            <img class="weather-icon" src="" alt="Weather">
                            <p class="weather-description">--</p>
                        </div>
                    </div>
                    <div class="details-grid">
                        <div class="detail-item">
                            <span class="label">💨 Wind</span>
                            <span class="value wind-speed">--</span> km/h
                        </div>
                        <div class="detail-item">
                            <span class="label">🌧 Rain</span>
                            <span class="value rain-fall">--</span> mm
                        </div>
                        <div class="detail-item">
                            <span class="label">💧 Humidity</span>
                            <span class="value humidity">--</span>%
                        </div>
                        <div class="detail-item">
                            <span class="label">🌡️ Feels Like</span>
                            <span class="value feels-like">--</span>°C
                        </div>
                    </div>
                    <div class="forecast-section">
                        <h4>Next 3 Days</h4>
                        <div class="forecast-container"></div>
                    </div>
                </div>
            </div>
        `).join('');

        const weatherData = await Promise.all(CITIES.map(getCityWeather));

        CITIES.forEach((city, index) => {
            const card = weatherContainer.children[index];
            if (weatherData[index]) {
                updateWeatherInfo(weatherData[index], city, card);
                card.classList.remove('error');
            } else {
                card.querySelector('.current-date').textContent = 'Failed to load weather';
                card.classList.add('error');
            }
        });

    } catch (error) {
        console.error('Error:', error);
    }
}

// Initial load
loadWeather();

// Auto refresh every 10 minutes
setInterval(loadWeather, 10 * 60 * 1000);
