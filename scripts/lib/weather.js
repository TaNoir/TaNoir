/**
 * Live weather fetcher using Open-Meteo (100% free, no API key required).
 * Classifies WMO weather codes and Asia/Manila local time for the Pixel Studio window.
 */

export function interpretWmoCode(code) {
  if (code === 0) return { label: "clear", condition: "clear" };
  if (code === 1) return { label: "mostly clear", condition: "clear" };
  if (code === 2) return { label: "partly cloudy", condition: "partly-cloudy" };
  if (code === 3) return { label: "overcast", condition: "cloudy" };
  if (code === 45 || code === 48) return { label: "foggy", condition: "cloudy" };
  if (code >= 51 && code <= 57) return { label: "drizzle", condition: "drizzle" };
  if (code >= 61 && code <= 67) return { label: "rain", condition: "rain" };
  if (code >= 80 && code <= 82) return { label: "showers", condition: "rain" };
  if (code >= 95 && code <= 99) return { label: "thunderstorm", condition: "storm" };
  return { label: "cloudy", condition: "partly-cloudy" };
}

export function classifyTimeOfDay(hour) {
  if (hour >= 5 && hour < 7) return "dawn";
  if (hour >= 7 && hour < 17) return "day";
  if (hour >= 17 && hour < 19) return "dusk";
  return "night";
}

export function formatLocalTime(date, timezone) {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const formatted = formatter.format(date);
  const hour = Number.parseInt(formatted.split(":")[0], 10);
  return { timeStr: formatted, hour: Number.isNaN(hour) ? 12 : hour };
}

export async function fetchWeather(location, fetchImpl = fetch, now = new Date()) {
  const { timeStr, hour } = formatLocalTime(now, location.timezone);
  const timeOfDay = classifyTimeOfDay(hour);

  const fallback = {
    city: location.city,
    shortCity: location.shortCity,
    temperatureC: 27,
    weatherCode: 2,
    label: "partly cloudy",
    condition: "partly-cloudy",
    timeOfDay,
    timeStr,
    tzLabel: location.tzLabel,
    isFallback: true,
  };

  try {
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.searchParams.set("latitude", String(location.latitude));
    url.searchParams.set("longitude", String(location.longitude));
    url.searchParams.set("current", "temperature_2m,weather_code,is_day");
    url.searchParams.set("timezone", location.timezone);

    const res = await fetchImpl(url.toString(), {
      headers: { "User-Agent": "TaNoir-Profile-Generator/1.0" },
    });
    if (!res.ok) return fallback;

    const data = await res.json();
    const current = data?.current;
    if (!current || typeof current.temperature_2m !== "number") return fallback;

    const code = typeof current.weather_code === "number" ? current.weather_code : 2;
    const { label, condition } = interpretWmoCode(code);

    // If API time exists (e.g. "2026-12-04T17:15"), keep accurate local clock from `now`
    return {
      city: location.city,
      shortCity: location.shortCity,
      temperatureC: Math.round(current.temperature_2m * 10) / 10,
      weatherCode: code,
      label,
      condition,
      timeOfDay,
      timeStr,
      tzLabel: location.tzLabel,
      isFallback: false,
    };
  } catch {
    return fallback;
  }
}
