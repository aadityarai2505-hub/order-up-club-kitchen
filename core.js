export const STAGES = [
  { id: 'todo', label: 'To Do', note: 'Waiting to be picked up' },
  { id: 'progress', label: 'In Progress', note: 'On the stove' },
  { id: 'served', label: 'Served', note: 'Ready and delivered' }
];
export const PRIORITIES = ['High', 'Medium', 'Low'];
export const STORAGE_KEY = 'order-up-kitchen-v1';
export const DEFAULT_EVENT = { city: 'Vellore, India', latitude: 12.9165, longitude: 79.1325 };

export function dateOffset(days = 0, now = new Date()) {
  const d = new Date(now);
  d.setDate(d.getDate() + days);
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}
export function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
  const d = new Date(value + 'T12:00:00');
  return !Number.isNaN(d.getTime()) && dateOffset(0, d) === value;
}
export function isOverdue(order, today = dateOffset()) {
  return order.stage !== 'served' && order.deadline < today;
}
export function validateOrder(input, chefs) {
  if (!input.title?.trim()) return 'Give the order a title.';
  if (input.title.trim().length > 90) return 'Keep the title to 90 characters or fewer.';
  if (!validDate(input.deadline)) return 'Choose a valid deadline.';
  if (!PRIORITIES.includes(input.priority)) return 'Choose a priority.';
  if (!chefs.some(chef => chef.id === input.chefId)) return 'Choose an assigned chef.';
  if (!STAGES.some(stage => stage.id === input.stage)) return 'Choose a board section.';
  return '';
}
export function summarize(orders, chefs) {
  return {
    total: orders.length,
    pending: orders.filter(o => o.stage !== 'served').length,
    served: orders.filter(o => o.stage === 'served').length,
    chefs: chefs.map(c => ({ ...c, total: orders.filter(o => o.chefId === c.id).length,
      pending: orders.filter(o => o.chefId === c.id && o.stage !== 'served').length }))
  };
}
export function seedData() {
  const chefs = [
    { id: 'maya', name: 'Maya', color: 'rose' },
    { id: 'arjun', name: 'Arjun', color: 'blue' },
    { id: 'nisha', name: 'Nisha', color: 'sage' },
    { id: 'dev', name: 'Dev', color: 'ochre' }
  ];
  const rows = [
    ['Book the event hall', 0, 'High', 'arjun', 'todo'],
    ['Print the final posters', 1, 'High', 'maya', 'todo'],
    ['Set up registration desk', 2, 'Medium', 'dev', 'todo'],
    ['Edit the launch reel', 1, 'High', 'nisha', 'progress'],
    ['Confirm speaker lineup', 1, 'Medium', 'arjun', 'progress'],
    ['Design the event logo', 0, 'Medium', 'maya', 'served'],
    ['Share the team brief', 0, 'Low', 'dev', 'served']
  ];
  return {
    version: 1, chefs, event: { ...DEFAULT_EVENT, name: 'Campus Fest', date: dateOffset(2) },
    orders: rows.map(([title, days, priority, chefId, stage], i) => ({
      id: 'sample-' + (i + 1), number: i + 1, title, deadline: dateOffset(days), priority, chefId, stage
    }))
  };
}
export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
export function prettyDate(value) {
  if (!validDate(value)) return 'No date';
  return new Date(value + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
