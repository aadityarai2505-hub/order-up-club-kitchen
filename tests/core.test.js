import test from 'node:test';
import assert from 'node:assert/strict';
import { dateOffset, validDate, validateOrder, isOverdue, summarize, seedData, escapeHtml } from '../core.js';
import { getForecast, findCities, weatherAdvice } from '../weather.js';

test('dates and order validation handle invalid input', () => {
  const { chefs, orders } = seedData();
  assert.equal(validDate('2026-02-30'), false);
  assert.equal(validDate('2028-02-29'), true);
  assert.equal(validateOrder(orders[0], chefs), '');
  assert.match(validateOrder({ ...orders[0], title: '  ' }, chefs), /title/);
  assert.match(validateOrder({ ...orders[0], chefId: 'missing' }, chefs), /chef/);
  assert.match(validateOrder({ ...orders[0], deadline: '' }, chefs), /deadline/);
  assert.equal(escapeHtml('<script>'), '&lt;script&gt;');
});

test('summary and overdue state follow the order stages', () => {
  const { chefs, orders } = seedData();
  const result = summarize(orders, chefs);
  assert.equal(result.total, 7);
  assert.equal(result.pending, 5);
  assert.equal(result.served, 2);
  assert.equal(result.chefs.reduce((n,c) => n + c.total, 0), 7);
  assert.equal(isOverdue({ stage: 'todo', deadline: '2025-01-01' }, '2026-01-01'), true);
  assert.equal(isOverdue({ stage: 'served', deadline: '2025-01-01' }, '2026-01-01'), false);
});

test('forecast selects the event date and gives actionable advice', async () => {
  const today = '2026-12-27';
  const event = { latitude: 12.9, longitude: 79.1, date: '2026-12-29' };
  const fetcher = async url => {
    assert.match(url, /api\.open-meteo\.com\/v1\/forecast/);
    return { ok: true, json: async () => ({ daily: {
      time: [today, '2026-12-29'], precipitation_probability_max: [10, 65], temperature_2m_max: [28, 30]
    } }) };
  };
  assert.deepEqual(await getForecast(event, fetcher, today), { rain: 65, temperature: 30 });
  assert.match(weatherAdvice(65), /covered/);
  assert.deepEqual(await getForecast({ ...event, date: dateOffset(20, new Date(today + 'T12:00:00')) }, fetcher, today), { outside: true });
  await assert.rejects(getForecast(event, async () => ({ ok: false }), today));
});

test('city search maps results and reports request errors', async () => {
  const cities = await findCities('Vellore', async () => ({ ok: true, json: async () => ({
    results: [{ name: 'Vellore', admin1: 'Tamil Nadu', country: 'India', latitude: 12.9, longitude: 79.1 }]
  }) }));
  assert.equal(cities[0].city, 'Vellore, Tamil Nadu, India');
  await assert.rejects(findCities('Vellore', async () => ({ ok: false })));
});
