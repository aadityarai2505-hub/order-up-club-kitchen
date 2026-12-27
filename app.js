import { STAGES, PRIORITIES, STORAGE_KEY, dateOffset, validDate, validateOrder, isOverdue, summarize, seedData, escapeHtml as esc, prettyDate } from './core.js';
import { findCities, getForecast, weatherAdvice } from './weather.js';

const $ = selector => document.querySelector(selector);
const icon = name => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const uid = () => globalThis.crypto?.randomUUID?.() || Date.now() + '-' + Math.random().toString(36).slice(2);
let state = seedData();
let storageAvailable = true;
try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
  if (saved?.version === 1 && Array.isArray(saved.chefs) && saved.chefs.length &&
      Array.isArray(saved.orders) && saved.event && saved.orders.every(o => !validateOrder(o, saved.chefs))) {
    state = saved;
  }
} catch { storageAvailable = false; }
function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    storageAvailable = true;
  } catch { storageAvailable = false; }
  $('#save-note').textContent = storageAvailable ? 'Changes are saved in this browser.' : 'Browser storage is unavailable. Changes will last only until this page closes.';
}
let toastTimer;
function toast(message) {
  $('#notice').textContent = message;
  $('#notice').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('#notice').hidden = true; }, 3000);
}
function avatar(chef) {
  const initials = chef.name.trim().split(/\s+/).slice(0, 2).map(s => s[0]).join('').toUpperCase();
  return `<span class="avatar ${esc(chef.color || 'sage')}" aria-hidden="true">${esc(initials)}</span>`;
}
function renderSummary() {
  $('#event-name').textContent = state.event.name || 'Club event';
  const summary = summarize(state.orders, state.chefs);
  for (const key of ['total','pending','served']) $('#' + key + '-count').textContent = summary[key];
  $('#chef-list').innerHTML = summary.chefs.map(c => `<div class="chef-item">${avatar(c)}<div><strong>${esc(c.name)}</strong><small>${c.total} orders · ${c.pending} pending</small></div></div>`).join('');
  const filter = $('#chef-filter');
  const current = filter.value;
  filter.innerHTML = '<option value="all">All chefs</option>' + state.chefs.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
  filter.value = state.chefs.some(c => c.id === current) ? current : 'all';
}
function ticket(order) {
  const chef = state.chefs.find(c => c.id === order.chefId);
  const overdue = isOverdue(order);
  return `<article class="ticket" draggable="true" data-id="${esc(order.id)}">
    <div class="ticket-top"><span class="ticket-number">#${String(order.number).padStart(3,'0')}</span>
      <div class="ticket-tools"><span class="priority ${order.priority.toLowerCase()}">${esc(order.priority)}</span>
      <button class="mini-button" data-edit="${esc(order.id)}" aria-label="Edit ${esc(order.title)}" title="Edit order">${icon('edit')}</button></div></div>
    <h4>${esc(order.title)}</h4>
    <div class="ticket-meta">${icon('calendar')} <span>Due ${prettyDate(order.deadline)}</span> ${overdue ? '<span class="overdue">Overdue</span>' : ''}</div>
    <div class="ticket-bottom"><span class="chef-badge">${avatar(chef)}${esc(chef.name)}</span>
      <select class="move-select" data-move="${esc(order.id)}" aria-label="Move ${esc(order.title)} to section">
        ${STAGES.map(s => `<option value="${s.id}" ${s.id === order.stage ? 'selected' : ''}>Move: ${s.label}</option>`).join('')}
      </select></div></article>`;
}
function renderBoard() {
  const query = $('#search').value.trim().toLowerCase();
  const chef = $('#chef-filter').value;
  const priority = $('#priority-filter').value;
  const filtered = state.orders.filter(o => o.title.toLowerCase().includes(query) &&
    (chef === 'all' || o.chefId === chef) && (priority === 'all' || o.priority === priority));
  $('#board-lanes').innerHTML = STAGES.map(s => {
    const orders = filtered.filter(o => o.stage === s.id);
    return `<section class="lane" data-stage="${s.id}" aria-label="${s.label}">
      <div class="lane-heading"><div><h3>${s.label}</h3><p>${s.note}</p></div><span class="count">${orders.length}</span></div>
      <div class="ticket-list">${orders.length ? orders.map(ticket).join('') : '<p class="empty-lane">No orders here yet.</p>'}</div></section>`;
  }).join('');
}
function render() { renderSummary(); renderBoard(); }
function moveOrder(id, stage) {
  const order = state.orders.find(o => o.id === id);
  const target = STAGES.find(s => s.id === stage);
  if (!order || !target || order.stage === stage) return;
  order.stage = stage;
  save(); render();
  toast(`${order.title} moved to ${target.label}.`);
}
function error(form, message = '') {
  const el = form.querySelector('.form-error');
  el.textContent = message;
  el.hidden = !message;
}
let editingId = null;
const orderForm = $('#order-form');
function openOrder(id = null) {
  editingId = id;
  const order = state.orders.find(o => o.id === id);
  orderForm.reset();
  orderForm.elements.chefId.innerHTML = state.chefs.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
  const values = order || { title: '', deadline: dateOffset(1), priority: 'Medium', chefId: state.chefs[0].id, stage: 'todo' };
  for (const key of ['title','deadline','priority','chefId','stage']) orderForm.elements[key].value = values[key];
  $('#order-dialog-title').textContent = order ? 'Edit order' : 'New order';
  $('#delete-order').hidden = !order;
  error(orderForm);
  $('#order-dialog').showModal();
  orderForm.elements.title.focus();
}
$('#new-order').addEventListener('click', () => openOrder());
orderForm.addEventListener('submit', e => {
  e.preventDefault();
  const input = Object.fromEntries(new FormData(orderForm));
  input.title = input.title.trim();
  const message = validateOrder(input, state.chefs);
  if (message) { error(orderForm, message); return; }
  if (editingId) {
    const order = state.orders.find(o => o.id === editingId);
    if (!order) return;
    Object.assign(order, input);
  } else {
    const number = Math.max(0, ...state.orders.map(o => o.number)) + 1;
    state.orders.push({ ...input, id: uid(), number });
  }
  $('#order-dialog').close();
  save(); render(); toast(editingId ? 'Order updated.' : 'New order added to the board.');
});
$('#delete-order').addEventListener('click', () => {
  const order = state.orders.find(o => o.id === editingId);
  if (!order || !confirm(`Delete “${order.title}”? This cannot be undone.`)) return;
  state.orders = state.orders.filter(o => o.id !== editingId);
  $('#order-dialog').close(); save(); render(); toast('Order deleted.');
});
$('#board-lanes').addEventListener('click', e => {
  const button = e.target.closest('[data-edit]');
  if (button) openOrder(button.dataset.edit);
});
$('#board-lanes').addEventListener('change', e => {
  if (e.target.matches('[data-move]')) moveOrder(e.target.dataset.move, e.target.value);
});
let dragged = null;
$('#board-lanes').addEventListener('dragstart', e => {
  const card = e.target.closest('.ticket');
  if (!card) return;
  dragged = card.dataset.id;
  e.dataTransfer.setData('text/plain', dragged);
  e.dataTransfer.effectAllowed = 'move';
});
function clearDrag() { document.querySelectorAll('.drag-over').forEach(l => l.classList.remove('drag-over')); }
$('#board-lanes').addEventListener('dragover', e => {
  const lane = e.target.closest('.lane');
  if (!lane || !dragged) return;
  e.preventDefault(); clearDrag(); lane.classList.add('drag-over');
  e.dataTransfer.dropEffect = 'move';
});
$('#board-lanes').addEventListener('dragleave', e => {
  const lane = e.target.closest('.lane');
  if (lane && !lane.contains(e.relatedTarget)) lane.classList.remove('drag-over');
});
$('#board-lanes').addEventListener('drop', e => {
  const lane = e.target.closest('.lane');
  if (lane && dragged) { e.preventDefault(); moveOrder(dragged, lane.dataset.stage); }
  dragged = null; clearDrag();
});
$('#board-lanes').addEventListener('dragend', () => { dragged = null; clearDrag(); });
$('#search').addEventListener('input', renderBoard);
$('#chef-filter').addEventListener('change', renderBoard);
$('#priority-filter').addEventListener('change', renderBoard);

const chefForm = $('#chef-form');
$('#add-chef').addEventListener('click', () => { chefForm.reset(); error(chefForm); $('#chef-dialog').showModal(); });
chefForm.addEventListener('submit', e => {
  e.preventDefault();
  const name = chefForm.elements.name.value.trim();
  if (!name || name.length > 40) { error(chefForm, 'Enter a name of up to 40 characters.'); return; }
  if (state.chefs.some(c => c.name.toLowerCase() === name.toLowerCase())) { error(chefForm, 'That chef is already on the team.'); return; }
  state.chefs.push({ id: uid(), name, color: ['rose','blue','sage','ochre'][state.chefs.length % 4] });
  $('#chef-dialog').close(); save(); render(); toast('Chef added to the crew.');
});

let locations = [], weatherRequest = 0, searchRequest = 0;
async function loadWeather() {
  const request = ++weatherRequest;
  const content = $('#weather-content');
  content.innerHTML = '<p>Loading the forecast…</p>';
  const event = { ...state.event };
  try {
    const forecast = await getForecast(event);
    if (request !== weatherRequest) return;
    const label = `<div class="weather-location">${icon('pin')}${esc(event.city)}</div><div class="weather-date">${prettyDate(event.date)} · Outdoor event</div>`;
    if (forecast.outside) { content.innerHTML = label + '<p>Forecasts are available for the next 16 days.</p>'; return; }
    content.innerHTML = label + `<p class="weather-result">${forecast.rain}% rain chance · ${Math.round(forecast.temperature)}°C high</p><p class="weather-advice">${weatherAdvice(forecast.rain)}</p>`;
  } catch {
    if (request !== weatherRequest) return;
    content.innerHTML = `<div class="weather-location">${icon('pin')}${esc(event.city)}</div><div class="weather-date">${prettyDate(event.date)} · Outdoor event</div>
      <p>Forecast could not be loaded. Your board still works.</p><button class="text-button" id="retry-weather">Retry forecast</button>`;
    $('#retry-weather').addEventListener('click', loadWeather);
  }
}
const eventForm = $('#event-form');
$('#edit-event').addEventListener('click', () => {
  eventForm.reset(); error(eventForm);
  locations = []; searchRequest++;
  eventForm.elements.date.value = state.event.date;
  eventForm.elements.eventName.value = state.event.name || 'Club event';
  eventForm.elements.date.min = dateOffset();
  eventForm.elements.city.value = state.event.city;
  $('#location-label').hidden = true;
  $('#event-dialog').showModal();
});
eventForm.elements.city.addEventListener('input', () => {
  locations = []; searchRequest++; $('#location-label').hidden = true; error(eventForm);
});
$('#find-city').addEventListener('click', async () => {
  const query = eventForm.elements.city.value.trim();
  if (query.length < 2) { error(eventForm, 'Enter at least two characters.'); return; }
  const request = ++searchRequest;
  const button = $('#find-city');
  button.disabled = true; button.textContent = 'Searching…'; error(eventForm);
  try {
    const found = await findCities(query);
    if (request !== searchRequest) return;
    locations = found;
    if (!found.length) { error(eventForm, 'No locations found. Try a city and country.'); return; }
    eventForm.elements.location.innerHTML = found.map((c,i) => `<option value="${i}">${esc(c.city)}</option>`).join('');
    $('#location-label').hidden = false;
  } catch {
    if (request === searchRequest) error(eventForm, 'City search failed. Please try again.');
  } finally { button.disabled = false; button.textContent = 'Find location'; }
});
eventForm.addEventListener('submit', e => {
  e.preventDefault();
  const date = eventForm.elements.date.value;
  const city = eventForm.elements.city.value.trim();
  const name = eventForm.elements.eventName.value.trim();
  if (!name || name.length > 60) { error(eventForm, 'Enter an event name of up to 60 characters.'); return; }
  if (!validDate(date) || date < dateOffset()) { error(eventForm, 'Choose today or a future event date.'); return; }
  if (city !== state.event.city && !locations.length) { error(eventForm, 'Find and select a matching city first.'); return; }
  const location = locations.length ? locations[Number(eventForm.elements.location.value)] : state.event;
  if (!location) { error(eventForm, 'Select a matching location.'); return; }
  state.event = { name, city: location.city, latitude: location.latitude, longitude: location.longitude, date };
  $('#event-dialog').close(); save(); renderSummary(); loadWeather(); toast('Event details saved.');
});
document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
save(); render(); loadWeather();
