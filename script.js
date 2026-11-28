
const AIR_API = "https://air-quality-api.open-meteo.com/v1/air-quality";
const GEO_API = "https://geocoding-api.open-meteo.com/v1/search";
const WEATHER_API = "https://api.open-meteo.com/v1/forecast";

let currentLocation = {
  name: "Lucknow",
  latitude: 26.8467,
  longitude: 80.9462,
  country: "India"
};

function getCategory(aqi) {
  if (aqi <= 50) return {
    label: "Good",
    color: "#21966a",
    description: "Air quality is satisfactory."
  };

  if (aqi <= 100) return {
    label: "Moderate",
    color: "#d3a52c",
    description: "Acceptable air quality. Sensitive people should take care."
  };

  if (aqi <= 150) return {
    label: "Unhealthy for Sensitive Groups",
    color: "#e68a35",
    description: "Sensitive groups may experience health effects."
  };

  if (aqi <= 200) return {
    label: "Unhealthy",
    color: "#d9534f",
    description: "Everyone may begin to experience health effects."
  };

  if (aqi <= 300) return {
    label: "Very Unhealthy",
    color: "#8656b8",
    description: "Health alert: everyone may experience serious effects."
  };

  return {
    label: "Hazardous",
    color: "#8b2940",
    description: "Emergency conditions. Avoid outdoor exposure."
  };
}

async function loadCity(city) {
  document.getElementById("status").textContent =
    "Fetching air quality for " + city + "...";

  try {
    const geoResponse = await fetch(
      GEO_API + "?name=" + encodeURIComponent(city) +
      "&count=1&language=en&format=json"
    );

    if (!geoResponse.ok) throw new Error("City search failed");

    const geoData = await geoResponse.json();

    if (!geoData.results || !geoData.results.length) {
      throw new Error("City not found. Try another city.");
    }

    const place = geoData.results[0];

    currentLocation = {
      name: place.name,
      country: place.country,
      latitude: place.latitude,
      longitude: place.longitude
    };

    await loadDashboard();

  } catch (error) {
    document.getElementById("status").textContent =
      "⚠️ " + error.message;
  }
}

async function searchCity() {
  const city = document.getElementById("cityInput").value.trim();

  if (!city) {
    document.getElementById("status").textContent =
      "Please enter a city name.";
    return;
  }

  await loadCity(city);
}

async function loadDashboard() {
  const { latitude, longitude } = currentLocation;

  document.getElementById("status").textContent =
    "Connecting to environmental data services...";

  try {
    const airUrl = `${AIR_API}?latitude=${latitude}&longitude=${longitude}` +
      "&current=us_aqi,pm2_5,pm10,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone" +
      "&hourly=us_aqi&forecast_hours=24&timezone=auto";

    const weatherUrl = `${WEATHER_API}?latitude=${latitude}&longitude=${longitude}` +
      "&current=temperature_2m,relative_humidity_2m&timezone=auto";

    const [airResponse, weatherResponse] = await Promise.all([
      fetch(airUrl),
      fetch(weatherUrl)
    ]);

    if (!airResponse.ok || !weatherResponse.ok) {
      throw new Error("Unable to fetch live environmental data.");
    }

    const [air, weather] = await Promise.all([
      airResponse.json(),
      weatherResponse.json()
    ]);

    if (!air.current || !weather.current) {
      throw new Error("Environmental data is currently unavailable.");
    }

    displayLocation();
    displayWeather(weather);
    displayAQI(air.current.us_aqi);
    displayPollutants(air.current);
    displayRecommendations(air.current.us_aqi);
    displayForecast(air.hourly);

    document.getElementById("updated").textContent =
      "Last data timestamp: " + air.current.time;

    document.getElementById("status").textContent =
      "✓ Air quality data successfully loaded.";

  } catch (error) {
    document.getElementById("status").textContent =
      "⚠️ " + error.message;
  }
}

function displayLocation() {
  document.getElementById("cityName").textContent =
    currentLocation.name + ", " + currentLocation.country;
}

function displayWeather(data) {
  document.getElementById("temperature").textContent =
    data.current.temperature_2m + "°C";

  document.getElementById("humidity").textContent =
    "Humidity: " + data.current.relative_humidity_2m + "%";
}

function displayAQI(aqi) {
  if (aqi == null) {
    throw new Error("AQI value is unavailable.");
  }

  const category = getCategory(aqi);

  document.getElementById("aqi").textContent = aqi;

  const status = document.getElementById("aqiStatus");
  status.textContent = category.label;
  status.style.background = category.color + "20";
  status.style.color = category.color;

  document.getElementById("aqi").style.color = category.color;

  document.getElementById("aqiFill").style.width =
    Math.min(aqi / 500 * 100, 100) + "%";

  document.getElementById("aqiFill").style.background =
    category.color;

  document.getElementById("aqiDescription").textContent =
    category.description;
}

function displayPollutants(data) {
  const items = [
    ["PM2.5", data.pm2_5, "μg/m³"],
    ["PM10", data.pm10, "μg/m³"],
    ["Carbon Monoxide", data.carbon_monoxide, "μg/m³"],
    ["Nitrogen Dioxide", data.nitrogen_dioxide, "μg/m³"],
    ["Sulphur Dioxide", data.sulphur_dioxide, "μg/m³"],
    ["Ozone", data.ozone, "μg/m³"]
  ];

  document.getElementById("pollutants").innerHTML =
    items.map(item => `
      <div class="pollutant">
        <p>${item[0]}</p>
        <h3>${item[1] == null ? "N/A" : Number(item[1]).toFixed(1)}</h3>
        <small>${item[2]}</small>
      </div>
    `).join("");
}

function displayRecommendations(aqi) {
  let tips = [];

  if (aqi <= 50) {
    tips = [
      "🌿 Air quality is good. Enjoy normal outdoor activities.",
      "🚶 Outdoor walking and exercise are generally suitable.",
      "🏡 Continue maintaining good indoor ventilation."
    ];
  }

  else if (aqi <= 100) {
    tips = [
      "🌤️ Air quality is acceptable for most people.",
      "🤧 Sensitive individuals should monitor their symptoms.",
      "🚶 Consider reducing prolonged outdoor activity if uncomfortable."
    ];
  }

  else if (aqi <= 150) {
    tips = [
      "😷 Sensitive individuals should reduce prolonged outdoor exertion.",
      "🏃 Consider moving intense exercise indoors.",
      "🪟 Keep windows closed when outdoor pollution is elevated."
    ];
  }

  else if (aqi <= 200) {
    tips = [
      "😷 Everyone should reduce prolonged outdoor exertion.",
      "🏠 Prefer indoor activities and keep doors and windows closed.",
      "👶 Children, older adults and sensitive individuals should avoid strenuous outdoor activity."
    ];
  }

  else if (aqi <= 300) {
    tips = [
      "🚨 Avoid outdoor physical activities.",
      "🏠 Stay indoors with clean indoor air where possible.",
      "😷 Sensitive groups should take extra precautions."
    ];
  }

  else {
    tips = [
      "🚨 Health alert: avoid outdoor exposure.",
      "🏠 Remain indoors and use effective air filtration if available.",
      "🩺 Seek medical advice if you experience breathing difficulty or other serious symptoms."
    ];
  }

  document.getElementById("recommendations").innerHTML =
    tips.map(tip => `<div class="tip">${tip}</div>`).join("");
}

function displayForecast(hourly) {
  if (!hourly || !hourly.time || !hourly.us_aqi) {
    document.getElementById("forecast").textContent =
      "Forecast currently unavailable.";
    return;
  }

  const now = new Date();
  const currentIndex = hourly.time.findIndex(
    time => new Date(time).getTime() >= now.getTime()
  );

  const start = currentIndex === -1 ? 0 : currentIndex;

  const forecastItems = [];

  for (let i = start; i < Math.min(start + 6, hourly.time.length); i++) {
    const value = hourly.us_aqi[i];

    if (value == null) continue;

    const time = new Date(hourly.time[i]);

    forecastItems.push(`
      <div class="forecast-item">
        <p>${time.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit"
        })}</p>
        <h3 style="color:${getCategory(value).color}">
          ${value}
        </h3>
        <p>${getCategory(value).label}</p>
      </div>
    `);
  }

  document.getElementById("forecast").innerHTML =
    forecastItems.length
      ? forecastItems.join("")
      : "Forecast currently unavailable.";
}

// Initial dashboard
loadDashboard();

// Refresh environmental information every 15 minutes
setInterval(loadDashboard, 15 * 60 * 1000);
