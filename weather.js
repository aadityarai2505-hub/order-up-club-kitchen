import { dateOffset, validDate } from './core.js';

async function getJson(url, fetcher = fetch) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetcher(url, { signal: controller.signal });
    if (!response.ok) throw new Error('The weather service could not be reached.');
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}
export async function findCities(query, fetcher = fetch) {
  const params = new URLSearchParams({ name: query.trim(), count: '5', language: 'en', format: 'json' });
  const data = await getJson('https://geocoding-api.open-meteo.com/v1/search?' + params, fetcher);
  return (data.results || []).map(r => ({
    city: [...new Set([r.name, r.admin1, r.country].filter(Boolean))].join(', '),
    latitude: r.latitude, longitude: r.longitude
  }));
}
export async function getForecast(event, fetcher = fetch, today = dateOffset()) {
  if (!validDate(event.date) || event.date < today || event.date > dateOffset(15, new Date(today + 'T12:00:00'))) {
    return { outside: true };
  }
  const params = new URLSearchParams({
    latitude: String(event.latitude), longitude: String(event.longitude),
    daily: 'precipitation_probability_max,temperature_2m_max', timezone: 'auto', forecast_days: '16'
  });
  const data = await getJson('https://api.open-meteo.com/v1/forecast?' + params, fetcher);
  const index = data.daily?.time?.indexOf(event.date) ?? -1;
  const rain = data.daily?.precipitation_probability_max?.[index];
  const temperature = data.daily?.temperature_2m_max?.[index];
  if (index < 0 || !Number.isFinite(rain) || !Number.isFinite(temperature)) throw new Error('Forecast unavailable for this date.');
  return { rain, temperature };
}
export function weatherAdvice(rain) {
  if (rain >= 60) return 'Plan a covered space or a rain backup.';
  if (rain >= 30) return 'Keep a rain backup in mind.';
  return 'Lower rain risk. Check again closer to the event.';
}
