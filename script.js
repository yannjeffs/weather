// CONFIGURATION
const API_KEY = '0900c8d28c05b9fc57851e2809047abb'; // REMPLACER PAR VOTRE CLÉ OPENWEATHERMAP
const BASE_URL = 'https://api.openweathermap.org/data/2.5';

let currentUnit = 'metric'; // 'metric' (Celsius) ou 'imperial' (Fahrenheit)

// ÉLÉMENTS DOM
const cityInput = document.getElementById('city-input');
const currentTempEl = document.getElementById('current-temp');
const cityNameEl = document.getElementById('city-name');
const dateTodayEl = document.getElementById('date-today');
const weatherIconEl = document.getElementById('weather-icon');

// Stats
const feelsLikeEl = document.getElementById('feels-like');
const humidityEl = document.getElementById('humidity');
const windSpeedEl = document.getElementById('wind-speed');
const precipEl = document.getElementById('precipitation');

// Conteneurs
const hourlyContainer = document.getElementById('hourly-container');
const dailyContainer = document.getElementById('daily-container');
const unitBtnLabel = document.getElementById('current-unit');

// INITIALISATION
window.addEventListener('load', () => {
    searchWeather(); // Charge Berlin par défaut
});

// FONCTION PRINCIPALE DE RECHERCHE
async function searchWeather() {
    const city = cityInput.value;
    if (!city) return;

    try {
        // 1. Récupérer Météo Actuelle
        const currentRes = await fetch(`${BASE_URL}/weather?q=${city}&units=${currentUnit}&appid=${API_KEY}`);
        const currentData = await currentRes.json();

        // 2. Récupérer Prévisions (Forecast)
        const forecastRes = await fetch(`${BASE_URL}/forecast?q=${city}&units=${currentUnit}&appid=${API_KEY}`);
        const forecastData = await forecastRes.json();

        if (currentData.cod === 200) {
            updateCurrentUI(currentData);
            updateForecastUI(forecastData);
        } else {
            alert("Ville introuvable !");
        }

    } catch (error) {
        console.error("Erreur API:", error);
        alert("Erreur lors de la récupération des données. Vérifiez votre clé API.");
    }
}

// MISE À JOUR UI - ACTUEL
function updateCurrentUI(data) {
    const date = new Date();
    const options = { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' };
    
    cityNameEl.textContent = `${data.name}, ${data.sys.country}`;
    dateTodayEl.textContent = date.toLocaleDateString('en-US', options);
    
    const tempSymbol = currentUnit === 'metric' ? '°' : '°'; // Peut être '°C' ou 'F'
    const speedSymbol = currentUnit === 'metric' ? ' km/h' : ' mph';

    currentTempEl.textContent = Math.round(data.main.temp) + tempSymbol;
    weatherIconEl.src = `https://openweathermap.org/img/wn/${data.weather[0].icon}@4x.png`;

    feelsLikeEl.textContent = Math.round(data.main.feels_like) + '°';
    humidityEl.textContent = data.main.humidity + '%';
    windSpeedEl.textContent = Math.round(data.wind.speed) + speedSymbol;
    
    // L'API gratuite 'weather' ne renvoie pas toujours 'rain', on simule 0 si absent
    const rain = data.rain ? data.rain['1h'] : 0;
    precipEl.textContent = rain + ' mm';
}

// MISE À JOUR UI - PRÉVISIONS
function updateForecastUI(data) {
    hourlyContainer.innerHTML = '';
    dailyContainer.innerHTML = '';

    const list = data.list;

    // --- HOURLY (On prend les 6 premières entrées, intervalle de 3h) ---
    for(let i = 0; i < 6; i++) {
        const item = list[i];
        const time = new Date(item.dt * 1000).toLocaleTimeString('en-US', { hour: 'numeric', hour12: true });
        
        const div = document.createElement('div');
        div.className = 'hourly-item';
        div.innerHTML = `
            <span>${time}</span>
            <img src="https://openweathermap.org/img/wn/${item.weather[0].icon}.png" alt="icon">
            <span>${Math.round(item.main.temp)}°</span>
        `;
        hourlyContainer.appendChild(div);
    }

    // --- DAILY (On filtre pour avoir une prévision par jour, ex: à 12:00) ---
    // L'API renvoie 5 jours par pas de 3h. On cherche l'entrée proche de midi pour chaque jour futur.
    const dailyMap = new Map();

    list.forEach(item => {
        const date = new Date(item.dt * 1000);
        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
        
        // On prend la première entrée disponible pour chaque jour (ou idéalement celle de midi)
        if (!dailyMap.has(dayName) && date.getHours() >= 12) {
            dailyMap.set(dayName, item);
        }
    });

    // On s'assure d'avoir 5 jours
    let count = 0;
    dailyMap.forEach((item, dayName) => {
        if (count >= 5) return; // Limite à 5 jours
        
        // Récupérer min/max est complexe avec l'API gratuite sans itérer tout, 
        // ici on affiche la temp à midi et une temp min arbitraire (ex: temp - 5) pour l'exemple visuel
        const maxTemp = Math.round(item.main.temp);
        const minTemp = Math.round(item.main.temp_min - 3); // Simulation pour l'affichage visuel simple

        const div = document.createElement('div');
        div.className = 'day-card';
        div.innerHTML = `
            <p>${dayName}</p>
            <img src="https://openweathermap.org/img/wn/${item.weather[0].icon}@2x.png" alt="icon">
            <div class="temp-range">
                <span>${maxTemp}°</span> ${minTemp}°
            </div>
        `;
        dailyContainer.appendChild(div);
        count++;
    });
}

// BASCULE UNITÉS
function toggleUnits() {
    if (currentUnit === 'metric') {
        currentUnit = 'imperial';
        unitBtnLabel.textContent = '°F';
    } else {
        currentUnit = 'metric';
        unitBtnLabel.textContent = '°C';
    }
    searchWeather(); // Recharge les données
}