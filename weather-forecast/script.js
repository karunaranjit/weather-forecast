const API_KEY = "e3974ec37ce0f5506d79a0bc7a94eb3f";
const API_URL = "https://api.openweathermap.org/data/2.5/weather";

const $ = function (id) { return document.getElementById(id); };

const form = $("search-form");
const cityInput = $("city-input");
const locateBtn = $("locate-btn");
const unitBtn = $("unit-btn");
const statusEl = $("status");
const weatherEl = $("weather");

let unit = "metric";
let lastQuery = "";

function setStatus(message, isError) {
  statusEl.textContent = message;
  statusEl.classList.toggle("error", Boolean(isError));
}

// show a time in the searched city's own timezone
function formatTime(unixSeconds, offsetSeconds) {
  return new Date((unixSeconds + offsetSeconds) * 1000).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC"
  });
}

// choose a background theme from the weather type
function getTheme(main, icon) {
  const isNight = icon.endsWith("n");
  if (main === "Clear") return isNight ? "clear-night" : "clear-day";
  if (main === "Clouds") return "clouds";
  if (main === "Rain" || main === "Drizzle") return "rain";
  if (main === "Thunderstorm") return "storm";
  if (main === "Snow") return "snow";
  return "mist";
}

async function getWeather(query) {
  lastQuery = query;
  weatherEl.hidden = true;
  setStatus("Loading weather...");

  try {
    const response = await fetch(API_URL + "?" + query + "&units=" + unit + "&appid=" + API_KEY);

    if (response.status === 404) throw new Error("City not found. Check the spelling and try again.");
    if (response.status === 401) throw new Error("API key is invalid or not active yet. New keys can take a couple of hours.");
    if (!response.ok) throw new Error("Something went wrong. Please try again.");

    const data = await response.json();
    render(data);
    setStatus("");
  } catch (error) {
    if (error instanceof TypeError) {
      setStatus("Can't reach the server. Check your internet connection.", true);
    } else {
      setStatus(error.message, true);
    }
  }
}

function render(data) {
  const weather = data.weather[0];
  const isMetric = unit === "metric";
  const degree = isMetric ? "°C" : "°F";
  const wind = isMetric
    ? Math.round(data.wind.speed * 3.6) + " km/h"
    : Math.round(data.wind.speed) + " mph";

  $("city").textContent = data.name + ", " + data.sys.country;
  $("date").textContent = new Date((data.dt + data.timezone) * 1000).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "UTC"
  });

  $("icon").src = "https://openweathermap.org/img/wn/" + weather.icon + "@4x.png";
  $("icon").alt = weather.description;
  $("temp").textContent = Math.round(data.main.temp) + "°";
  $("desc").textContent = weather.description;
  $("feels").textContent = "Feels like " + Math.round(data.main.feels_like) + degree;

  $("humidity").textContent = data.main.humidity + "%";
  $("wind").textContent = wind;
  $("pressure").textContent = data.main.pressure + " hPa";
  $("visibility").textContent = (data.visibility / 1000).toFixed(1) + " km";
  $("sunrise").textContent = formatTime(data.sys.sunrise, data.timezone);
  $("sunset").textContent = formatTime(data.sys.sunset, data.timezone);
  $("updated").textContent = "Updated at " + new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  unitBtn.textContent = degree;
  document.body.className = "theme-" + getTheme(weather.main, weather.icon);
  weatherEl.hidden = false;

  try { localStorage.setItem("lastCity", data.name); } catch (e) {}
}

// search by city
form.addEventListener("submit", function (e) {
  e.preventDefault();
  const city = cityInput.value.trim();
  if (!city) {
    setStatus("Please type a city name.", true);
    return;
  }
  getWeather("q=" + encodeURIComponent(city));
});

// search by device location
locateBtn.addEventListener("click", function () {
  if (!navigator.geolocation) {
    setStatus("Location isn't supported in this browser.", true);
    return;
  }
  setStatus("Finding your location...");
  navigator.geolocation.getCurrentPosition(
    function (pos) {
      getWeather("lat=" + pos.coords.latitude + "&lon=" + pos.coords.longitude);
    },
    function () {
      setStatus("Location access was denied. Search for a city instead.", true);
    }
  );
});

// switch between °C and °F
unitBtn.addEventListener("click", function () {
  unit = unit === "metric" ? "imperial" : "metric";
  if (lastQuery) getWeather(lastQuery);
});

// on load, show the last searched city (or Kathmandu)
let startCity = "Kathmandu";
try { startCity = localStorage.getItem("lastCity") || startCity; } catch (e) {}
getWeather("q=" + encodeURIComponent(startCity));