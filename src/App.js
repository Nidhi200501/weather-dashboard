import React, { useEffect, useState, useRef } from "react";
import "./App.css";

const OPEN_WEATHER_API_KEY = "26c2ad5eec2a647a06654f5fd9e6ac4f";
const DEFAULT_CITY = "Vadodara";
const AUTO_REFRESH_MS = 300000; // 5 minutes

function WeatherDashboard() {
  const [city, setCity] = useState(DEFAULT_CITY);
  const [inputCity, setInputCity] = useState(DEFAULT_CITY);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const intervalRef = useRef(null);
  const abortRef = useRef(null);

  async function fetchWeather(targetCity = city) {
    setLoading(true);
    setError(null);

    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      if (!OPEN_WEATHER_API_KEY) {
        throw new Error("No API key provided.");
      }

      const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(
        targetCity
      )}&units=metric&appid=${OPEN_WEATHER_API_KEY}`;

      const res = await fetch(url, { signal: controller.signal });

      if (!res.ok) {
        if (res.status === 404) throw new Error("City not found.");
        throw new Error(`Weather API error: ${res.status} ${res.statusText}`);
      }

      const json = await res.json();
      setData(json);
      setError(null);
    } catch (err) {
      if (err.name === "AbortError") {
        return;
      }
      setData(null);
      setError(err.message || "Unknown error fetching weather.");
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  }

  useEffect(() => {
    fetchWeather(city);

    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    intervalRef.current = setInterval(() => {
      fetchWeather(city);
    }, AUTO_REFRESH_MS);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      if (abortRef.current) {
        abortRef.current.abort();
        abortRef.current = null;
      }
    };
  }, [city]);

  useEffect(() => {
    if (data && data.main && typeof data.main.temp === "number") {
      document.title = `${Math.round(data.main.temp)}°C — ${data.name}`;
    } else {
      document.title = "Weather Dashboard";
    }
  }, [data]);

  function handleSearch(e) {
    e.preventDefault();
    const trimmed = inputCity.trim();
    if (trimmed && trimmed !== city) {
      setCity(trimmed);
    }
  }

  function handleRefresh() {
    fetchWeather(city);
  }

  const temp = data?.main?.temp ?? null;
  const desc = data?.weather?.[0]?.description ?? null;
  const icon = data?.weather?.[0]?.icon ?? null;
  const humidity = data?.main?.humidity ?? null;
  const wind = data?.wind?.speed ?? null;

  return (
    <div className="weather-root">
      <header className="weather-header">
        <h1>Weather Dashboard</h1>

        <form className="city-form" onSubmit={handleSearch}>
          <input
            className="city-input"
            value={inputCity}
            onChange={(e) => setInputCity(e.target.value)}
            placeholder="Enter city (e.g., London)"
            aria-label="city"
          />
          <button className="btn small" type="submit">Go</button>
        </form>
      </header>

      <main className="weather-main">
        {loading && (
          <div className="loader-wrap">
            <div className="spinner" aria-hidden="true"></div>
            <div className="loader-text">Fetching weather…</div>
          </div>
        )}

        {error && !loading && (
          <div className="error-box">
            <strong>Error:</strong> {error}
          </div>
        )}

        {!loading && !error && data && (
          <div className="card weather-card">
            <div className="top">
              <div className="city">
                <h2>{data.name}</h2>
                <p className="desc">{desc ? capitalize(desc) : "—"}</p>
              </div>

              <div className="temp-block">
                {icon && (
                  <img
                    className="weather-icon"
                    src={`https://openweathermap.org/img/wn/${icon}@2x.png`}
                    alt={desc || "weather icon"}
                  />
                )}
                <div className="temp">{temp !== null ? `${Math.round(temp)}°C` : "—"}</div>
              </div>
            </div>

            <div className="extras">
              <div>Humidity: <strong>{humidity !== null ? `${humidity}%` : "—"}</strong></div>
              <div>Wind: <strong>{wind !== null ? `${wind} m/s` : "—"}</strong></div>
            </div>

            <div className="controls">
              <button className="btn" onClick={handleRefresh}>Refresh</button>
              <div className="small muted">Auto-refresh every 5 minutes</div>
            </div>
          </div>
        )}

        {!loading && !error && !data && (
          <div className="hint">No weather data yet. Click Go or use the default city.</div>
        )}
      </main>

      <footer className="weather-footer">
        <small>Data from OpenWeatherMap.</small>
      </footer>
    </div>
  );
}

function capitalize(text = "") {
  return text
    .split(" ")
    .map(s => s.charAt(0).toUpperCase() + s.slice(1))
    .join(" ");
}

export default WeatherDashboard;