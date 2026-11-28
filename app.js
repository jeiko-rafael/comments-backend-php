const status = document.querySelector("#status");
const searchForm = document.querySelector("#search-form");
const cityInput = document.querySelector("#city-input");
const locationButton = document.querySelector("#location-button");
const currentCard = document.querySelector("#current-card");
const forecastSection = document.querySelector("#forecast-section");

const weatherDescriptions = {
  0: ["Clear sky", "☀️"],
  1: ["Mainly clear", "🌤️"],
  2: ["Partly cloudy", "⛅"],
  3: ["Overcast", "☁️"],
  45: ["Fog", "🌫️"],
  48: ["Rime fog", "🌫️"],
  51: ["Light drizzle", "🌦️"],
  53: ["Drizzle", "🌦️"],
  55: ["Heavy drizzle", "🌧️"],
  56: ["Freezing drizzle", "🌧️"],
  57: ["Heavy freezing drizzle", "🌧️"],
  61: ["Light rain", "🌦️"],
  63: ["Rain", "🌧️"],
  65: ["Heavy rain", "🌧️"],
  66: ["Freezing rain", "🌧️"],
  67: ["Heavy freezing rain", "🌧️"],
  71: ["Light snow", "🌨️"],
  73: ["Snow", "❄️"],
  75: ["Heavy snow", "❄️"],
  77: ["Snow grains", "❄️"],
  80: ["Rain showers", "🌦️"],
  81: ["Showers", "🌧️"],
  82: ["Heavy showers", "🌧️"],
  85: ["Snow showers", "🌨️"],
  86: ["Heavy snow showers", "❄️"],
  95: ["Thunderstorm", "⛈️"],
  96: ["Thunderstorm with hail", "⛈️"],
  99: ["Severe thunderstorm with hail", "⛈️"]
};

function describeWeather(code) {
  return weatherDescriptions[code] ?? ["Conditions unavailable", "🌡️"];
}

function setStatus(message) {
  status.textContent = message;
}

async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("The weather service is temporarily unavailable. Please try again.");
  }
  return response.json();
}

async function searchCity(city) {
  setStatus(`Searching for ${city}…`);
  currentCard.hidden = true;
  forecastSection.hidden = true;

  try {
    const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.search = new URLSearchParams({ name: city, count: "1", language: "en", format: "json" });
    const result = await getJson(url);
    const place = result.results?.[0];

    if (!place) {
      throw new Error(`Couldn't find “${city}”. Check the spelling and try again.`);
    }

    const name = [place.name, place.admin1, place.country].filter(Boolean).join(", ");
    await loadWeather(place.latitude, place.longitude, name);
  } catch (error) {
    setStatus(error.message || "Couldn't search for that city. Please try again.");
  }
}

async function loadWeather(latitude, longitude, placeName) {
  setStatus("Loading the latest forecast…");
  currentCard.hidden = true;
  forecastSection.hidden = true;

  try {
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.search = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      current: "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m",
      daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
      temperature_unit: "celsius",
      wind_speed_unit: "kmh",
      precipitation_unit: "mm",
      forecast_days: "5",
      timezone: "auto"
    });
    const data = await getJson(url);

    if (!data.current || !data.daily) {
      throw new Error("Weather data was incomplete. Please try again.");
    }

    renderCurrent(data.current, placeName);
    renderForecast(data.daily);
    currentCard.hidden = false;
    forecastSection.hidden = false;
    setStatus("");
  } catch (error) {
    setStatus(error.message || "Couldn't load the forecast. Please try again.");
  }
}

function renderCurrent(current, placeName) {
  const [description, icon] = describeWeather(current.weather_code);
  document.querySelector("#place-name").textContent = placeName;
  document.querySelector("#current-condition").textContent = description;
  document.querySelector("#current-icon").textContent = icon;
  document.querySelector("#current-temp").textContent = Math.round(current.temperature_2m);
  document.querySelector("#feels-like").textContent = Math.round(current.apparent_temperature);
  document.querySelector("#humidity").textContent = current.relative_humidity_2m;
  document.querySelector("#wind-speed").textContent = Math.round(current.wind_speed_10m);
  document.querySelector("#precipitation").textContent = Number(current.precipitation).toFixed(1);

  const date = new Date(current.time);
  document.querySelector("#updated-at").textContent = `Updated ${date.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit"
  })}`;
}

function renderForecast(daily) {
  const grid = document.querySelector("#forecast-grid");
  grid.replaceChildren();

  daily.time.forEach((date, index) => {
    const [description, icon] = describeWeather(daily.weather_code[index]);
    const card = document.createElement("article");
    card.className = "forecast-card";

    const day = document.createElement("strong");
    day.textContent = new Date(`${date}T12:00:00`).toLocaleDateString([], { weekday: "short" });

    const weatherIcon = document.createElement("span");
    weatherIcon.className = "forecast-icon";
    weatherIcon.setAttribute("aria-hidden", "true");
    weatherIcon.textContent = icon;

    const condition = document.createElement("p");
    condition.className = "forecast-condition";
    condition.textContent = description;

    const temperatures = document.createElement("strong");
    temperatures.className = "forecast-temp";
    temperatures.textContent = `${Math.round(daily.temperature_2m_max[index])}° / ${Math.round(daily.temperature_2m_min[index])}°`;

    const rain = document.createElement("p");
    rain.className = "forecast-rain";
    const chance = daily.precipitation_probability_max?.[index];
    rain.textContent = `☔ ${chance ?? 0}% chance`;

    card.append(day, weatherIcon, condition, temperatures, rain);
    grid.append(card);
  });
}

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const city = cityInput.value.trim();
  if (city) searchCity(city);
});

locationButton.addEventListener("click", () => {
  if (!navigator.geolocation) {
    setStatus("Location isn't supported by this browser. Search for a city instead.");
    return;
  }

  setStatus("Getting your location…");
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => loadWeather(coords.latitude, coords.longitude, "My location"),
    (error) => {
      const message = error.code === error.PERMISSION_DENIED
        ? "Location access was denied. Allow it in your browser or search for a city."
        : "Couldn't get your location. Try searching for a city instead.";
      setStatus(message);
    },
    { timeout: 10000, maximumAge: 300000 }
  );
});

searchCity("London");
