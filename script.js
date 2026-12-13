'use strict';

// Store money as integer centavos so addition does not accumulate rounding errors.
const KEY = 'budget-tracker-v1';
const categories = ['Food', 'Transport', 'School', 'Others', 'Allowance'];
const colors = ['#89add4', '#eaa4b2', '#f5d9d3', '#c9d6ec', '#a9c8c5'];
const monthName = new Intl.DateTimeFormat('en-PH', { month: 'long', year: 'numeric' });
const shortMonth = new Intl.DateTimeFormat('en-PH', { month: 'short' });
const compactNumber = new Intl.NumberFormat('en-PH', { notation: 'compact', maximumSignificantDigits: 3 });
const plotWidth = 600;
const plotHeight = 160;
const $ = selector => document.querySelector(selector);
const form = $('#transaction-form');
const budgetForm = $('#budget-form');
const dialog = $('#transaction-dialog');
let transactions = [];
let budgets = {};
let editingId = null;
let storageProblem = false;

function dateKey(date = new Date()) {
  return `${String(date.getFullYear()).padStart(4, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return y >= 1000 && date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}
function validMonth(value) { return /^\d{4}-(0[1-9]|1[0-2])$/.test(value) && Number(value.slice(0, 4)) >= 1000; }
function parseMoney(value) {
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return null;
  const [whole, fraction = ''] = value.split('.');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return Number.isSafeInteger(cents) && cents > 0 && cents <= 100000000000 ? cents : null;
}
function money(cents) { return '₱' + (cents / 100).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function showMoney(selector, cents) {
  const node = $(selector);
  const amount = money(cents);
  node.classList.toggle('long-amount', amount.length >= 14);
  node.replaceChildren();
  // Let a narrow card wrap a large amount between groups of digits.
  const groups = amount.split(',');
  groups.forEach((group, index) => {
    if (index > 0) node.append(',', document.createElement('wbr'));
    node.append(group);
  });
}
function validRecord(t) {
  return t && typeof t.id === 'string' && ['Income', 'Expense'].includes(t.type) && typeof t.description === 'string' && t.description.trim().length > 0 && t.description.length <= 80 && Number.isSafeInteger(t.amount) && t.amount > 0 && t.amount <= 100000000000 && categories.includes(t.category) && validDate(t.date);
}
function loadData() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.transactions) || !data.budgets || typeof data.budgets !== 'object' || Array.isArray(data.budgets) || !data.transactions.every(validRecord) || new Set(data.transactions.map(t => t.id)).size !== data.transactions.length || !Object.entries(data.budgets).every(([month, amount]) => validMonth(month) && Number.isSafeInteger(amount) && amount > 0 && amount <= 100000000000)) throw new Error('Invalid data');
    transactions = data.transactions;
    budgets = data.budgets;
  } catch (error) {
    storageProblem = true;
    $('#storage-status').textContent = 'Saved data could not be read. Changes cannot be saved to avoid overwriting it. Check browser storage or use a different browser.';
  }
}
function saveData() {
  if (storageProblem) return false;
  try {
    localStorage.setItem(KEY, JSON.stringify({ transactions, budgets }));
    $('#storage-status').textContent = '';
    return true;
  } catch (error) {
    $('#storage-status').textContent = 'Changes could not be saved. Check browser storage settings; these changes may be lost when you close or refresh the page.';
    return false;
  }
}
function totals(items) {
  return items.reduce((sum, item) => { sum[item.type] += item.amount; return sum; }, { Income: 0, Expense: 0 });
}
function monthItems(month) { return transactions.filter(item => item.date.slice(0, 7) === month); }
function breakdown(items) {
  return categories.map(category => ({ category, amount: items.filter(item => item.type === 'Expense' && item.category === category).reduce((sum, item) => sum + item.amount, 0) })).filter(item => item.amount > 0);
}
function element(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}
function sorted(items) { return [...items].sort ( (a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)); }
function renderList(list, items, editable) {
  list.replaceChildren();
  if (!items.length) {
    const message = editable && transactions.length
      ? 'No matching transactions. Try another search or filter.'
      : 'Add a transaction to start tracking your money.';
    list.append(element('li', 'empty-state', message));
    return;
  }
  sorted(items).forEach(item => {
    const row = element('li', 'transaction');
    const icon = element('div', 'transaction-icon' + (item.type === 'Income' ? ' blue' : ''));
    icon.setAttribute('aria-hidden', 'true'); icon.textContent = item.type === 'Income' ? '↑' : '↓';
    const description = element('div', 'transaction-desc');
    description.append(element('strong', '', item.description), element('small', '', `${item.category} · ${item.date} · ${item.type}`));
    row.append(icon, description, element('strong', 'transaction-value ' + (item.type === 'Income' ? 'positive' : 'negative'), (item.type === 'Income' ? '+' : '−') + money(item.amount)));
    if (editable) {
      const actions = element('div', 'transaction-actions');
      ['Edit', 'Delete'].forEach(action => {
        const button = element('button', 'secondary', action);
        button.type = 'button'; button.dataset.action = action.toLowerCase(); button.dataset.id = item.id;
        button.setAttribute('aria-label', `${action} ${item.description}`); actions.append(button);
      });
      row.append(actions);
    }
    list.append(row);
  });
}
function renderBudget(month) {
  const spent = totals(monthItems(month)).Expense;
  const limit = budgets[month];
  if (month === dateKey().slice(0, 7)) {
    $('#budget-summary').textContent = limit ? `${money(spent)} of ${money(limit)}` : `${money(spent)} spent. No budget set.`;
    const percentage = limit ? Math.round(spent / limit * 100) : 0;
    const percentText = `${percentage.toLocaleString('en-PH')}%`;
    $('#budget-percent').textContent = limit ? percentText : '';
    $('#budget-percent').hidden = !limit;
    $('.progress').hidden = !limit;
    $('.progress-fill').style.width = Math.min(percentage, 100) + '%';
    $('.progress').setAttribute('aria-valuenow', Math.min(percentage, 100));
    $('.progress').setAttribute('aria-valuetext', limit ? `${percentText} used` : 'No budget set');
    $('#budget-message').hidden = !limit;
    $('#budget-message').textContent = limit ? (spent > limit ? `${money(spent - limit)} over budget` : `${money(limit - spent)} remaining`) : '';
    $('#set-budget').hidden = Boolean(limit);
  }
  if (budgetForm.elements.month.value === month) {
    $('#budget-detail').textContent = limit ? `${money(spent)} spent of ${money(limit)}. ${spent > limit ? money(spent - limit) + ' over budget.' : money(limit - spent) + ' remaining.'}` : `${money(spent)} spent. No budget set for this month.`;
  }
}
function renderChart(month) {
  const items = monthItems(month);
  const total = totals(items).Expense;
  renderDonut('#chart-total', '#legend', '#chart-empty', breakdown(items), total);
  $('#dashboard .donut').setAttribute('aria-label', `Current month spending: ${money(total)}`);
}
function renderDonut(totalSelector, legendSelector, emptySelector, parts, total) {
  showMoney(totalSelector, total);
  const legend = $(legendSelector);
  const chart = legend.parentElement;
  legend.replaceChildren();
  let start = 0;
  const slices = parts.map((part, index) => {
    const color = colors[categories.indexOf(part.category)];
    const share = part.amount / total * 100;
    const end = index === parts.length - 1 ? 100 : start + share;
    const slice = `${color} ${start}% ${end}%`;
    start = end;
    const row = element('li');
    const dot = element('span', 'dot');
    dot.style.background = color;
    row.append(dot, element('span', '', part.category), element('strong', '', money(part.amount)), element('span', 'percent', Math.round(share) + '%'));
    legend.append(row);
    return slice;
  });
  chart.querySelector('.donut').style.background = total ? `conic-gradient(${slices.join(',')})` : '';
  legend.hidden = !total;
  $(emptySelector).hidden = Boolean(total);
  chart.classList.toggle('has-spending', Boolean(total));
}

function svgElement(tag, attributes) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  Object.entries(attributes).forEach(([name, value]) => node.setAttribute(name, value));
  return node;
}
function axisMoney(cents) {
  return cents >= 100000 ? '₱' + compactNumber.format(cents / 100)
    : '₱' + (cents / 100).toLocaleString('en-PH', { maximumFractionDigits: 2 });
}
function createPlot(selector, maximum, labels) {
  // Round the scale up so both series use the same evenly spaced peso ticks.
  const target = Math.max(1, maximum / 4);
  const magnitude = 10 ** Math.floor(Math.log10(target));
  const step = Math.ceil(target / magnitude) * magnitude;
  const ceiling = step * 4;
  const y = cents => plotHeight * (1 - cents / ceiling);
  const svg = svgElement('svg', { viewBox: `0 0 ${plotWidth} ${plotHeight}`, preserveAspectRatio: 'none' });
  const axis = element('div', 'plot-y');
  const ticks = maximum ? [ceiling, step * 3, step * 2, step, 0] : [0];
  const tickLabels = ticks.map(axisMoney);
  // Leave enough room for the widest tick without putting it in the plot.
  const widest = tickLabels.reduce((a, b) => a.length >= b.length ? a : b);
  axis.append(element('span', 'axis-width', widest));
  ticks.forEach((value, index) => {
    const label = element('span', '', tickLabels[index]);
    label.style.top = `${y(value) / plotHeight * 100}%`;
    axis.append(label);
    svg.append(svgElement('line', { class: 'plot-gridline', x1: 0, x2: plotWidth, y1: y(value), y2: y(value) }));
  });
  const xLabels = element('div', 'plot-x');
  labels.forEach(({ text, position }) => {
    const label = element('span', position === 0 ? 'axis-start' : position === 1 ? 'axis-end' : '', text);
    label.style.left = `${position * 100}%`;
    xLabels.append(label);
  });
  const plot = $(selector);
  plot.classList.toggle('plot-empty', maximum === 0);
  plot.replaceChildren(axis, svg, xLabels);
  return { svg, y };
}
function writeChartRows(selector, rows) {
  const table = $(selector);
  table.replaceChildren();
  rows.forEach(([label, ...values]) => {
    const row = element('tr');
    const heading = element('th', '', label);
    heading.scope = 'row';
    row.append(heading, ...values.map(value => element('td', '', money(value))));
    table.append(row);
  });
}
function renderTrend(year, monthNumber) {
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(year, monthNumber - 1 - 5 + index, 1);
    return { date, ...totals(monthItems(dateKey(date).slice(0, 7))) };
  });
  const range = `${monthName.format(months[0].date)} – ${monthName.format(months[5].date)}`;
  $('#trend-period').textContent = range;
  const maximum = Math.max(...months.map(month => Math.max(month.Income, month.Expense)));
  const labels = months.map((month, index) => ({ text: shortMonth.format(month.date), position: (index + 0.5) / months.length }));
  const { svg, y } = createPlot('#trend-plot', maximum, labels);
  const barWidth = plotWidth / months.length * 0.23;
  months.forEach((month, index) => {
    const center = labels[index].position * plotWidth;
    if (month.Income) svg.append(svgElement('rect', {
      class: 'bar-income', x: center - barWidth - 3, y: y(month.Income), width: barWidth, height: plotHeight - y(month.Income)
    }));
    if (month.Expense) svg.append(svgElement('rect', {
      class: 'bar-expense', x: center + 3, y: y(month.Expense), width: barWidth, height: plotHeight - y(month.Expense)
    }));
  });
  $('#trend-summary').textContent = maximum ? '' : 'No transactions in this six-month period.';
  writeChartRows('#trend-values', months.map(month => [monthName.format(month.date), month.Income, month.Expense]));
}
function dailyExpenses(items, daysInMonth) {
  const amounts = Array(daysInMonth).fill(0);
  items.forEach(item => {
    if (item.type === 'Expense') amounts[Number(item.date.slice(-2)) - 1] += item.amount;
  });
  let runningTotal = 0;
  return amounts.map((amount, index) => {
    runningTotal += amount;
    return { day: index + 1, amount, runningTotal };
  });
}
function renderDaily(items, year, monthNumber, label, monthTotal) {
  const dayCount = new Date(year, monthNumber, 0).getDate();
  const days = dailyExpenses(items, dayCount);
  const position = day => (day - 1) / (dayCount - 1);
  const labels = [1, 8, 15, 22, dayCount].map(day => ({ text: day, position: position(day) }));
  const { svg, y } = createPlot('#daily-plot', monthTotal, labels);
  const points = days.map(day => `${position(day.day) * plotWidth},${y(day.runningTotal)}`);
  svg.append(svgElement('polyline', { class: 'plot-line', points: points.join(' ') }));
  $('#daily-period').textContent = label;
  $('#daily-summary').textContent = monthTotal ? `${money(monthTotal)} spent by day ${dayCount}.` : 'No expenses this month.';
  writeChartRows('#daily-values', days.map(day => [day.day, day.amount, day.runningTotal]));
}
function renderReport() {
  const month = $('#report-month').value;
  const monthIsValid = validMonth(month);
  $('#report-message').hidden = monthIsValid;
  $('#report-message').textContent = monthIsValid ? '' : 'Choose a valid month and year (YYYY-MM).';
  $('#report-results').hidden = !monthIsValid;
  const limit = monthIsValid ? budgets[month] : undefined;
  $('#report-budget').hidden = !limit;
  if (!monthIsValid) return;
  const [year, monthNumber] = month.split('-').map(Number);
  const label = monthName.format(new Date(year, monthNumber - 1, 1));
  const items = monthItems(month);
  const sum = totals(items);
  const net = sum.Income - sum.Expense;
  showMoney('#report-income', sum.Income);
  showMoney('#report-expenses', sum.Expense);
  showMoney('#report-net', net);
  $('#report-net').classList.toggle('negative', net < 0);
  if (limit) {
    const remaining = limit - sum.Expense;
    $('#report-budget').textContent = `Monthly budget: ${money(Math.abs(remaining))} ${remaining < 0 ? 'over budget' : 'remaining'}`;
  }
  renderTrend(year, monthNumber);
  renderDaily(items, year, monthNumber, label, sum.Expense);
  $('#category-period').textContent = label;
  renderDonut('#report-chart-total', '#report-list', '#report-chart-empty', breakdown(items), sum.Expense);
}
function render() {
  const sum = totals(transactions), currentMonth = dateKey().slice(0, 7);
  showMoney('#balance', sum.Income - sum.Expense);
  showMoney('#income', sum.Income);
  showMoney('#expenses', sum.Expense);
  renderBudget(currentMonth); renderBudget(budgetForm.elements.month.value); renderChart(currentMonth);
  renderList($('#recent-list'), sorted(transactions).slice(0, 5), false);
  renderHistory();
  renderReport();
}
function renderHistory() {
  const search = $('#search').value.trim().toLowerCase();
  renderList($('#history-list'), transactions.filter(t => t.description.toLowerCase().includes(search) && (!$('#category-filter').value || t.category === $('#category-filter').value) && (!$('#type-filter').value || t.type === $('#type-filter').value)), true);
}
function openTransaction(item) {
  editingId = item ? item.id : null; form.reset(); $('#form-error').textContent = '';
  $('#dialog-title').textContent = item ? 'Edit Transaction' : 'Add Transaction'; $('#save-transaction').textContent = item ? 'Save' : 'Add';
  form.elements.date.value = item ? item.date : dateKey();
  if (item) { form.elements.type.value = item.type; form.elements.description.value = item.description; form.elements.amount.value = (item.amount / 100).toFixed(2); form.elements.category.value = item.category; }
  dialog.showModal();
  fitTransactionDialog();
}
function fitTransactionDialog() {
  const viewport = window.visualViewport;
  if (!dialog.open || !viewport || getComputedStyle($('.nav')).position !== 'fixed') return;
  // The visible area gets shorter when a touch keyboard opens.
  dialog.style.setProperty('--dialog-height', `${viewport.height}px`);
  dialog.style.setProperty('--dialog-top', `${viewport.offsetTop}px`);
  const field = document.activeElement;
  if (!dialog.contains(field) || field === dialog) return;
  const panel = dialog.getBoundingClientRect();
  const control = field.getBoundingClientRect();
  if (control.bottom > panel.bottom - 8) dialog.scrollTop += control.bottom - panel.bottom + 8;
  else if (control.top < panel.top + 8) dialog.scrollTop -= panel.top + 8 - control.top;
}
let greetingTimer;
function updateGreeting() {
  const now = new Date();
  const hour = now.getHours();
  let period = 'Evening';
  if (hour < 5) period = 'Night';
  else if (hour < 12) period = 'Morning';
  else if (hour < 18) period = 'Afternoon';
  const message = `Good ${period}! ♡`;
  if ($('#greeting').textContent !== message) $('#greeting').textContent = message;
  // Check at the start of the next local minute, even when opened mid-minute.
  clearTimeout(greetingTimer);
  greetingTimer = setTimeout(updateGreeting, 60000 - now.getSeconds() * 1000 - now.getMilliseconds());
}
updateGreeting();
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) updateGreeting();
});
function showView(id) {
  document.querySelectorAll('.view').forEach(view => { view.hidden = view.id !== id; });
  document.querySelectorAll('.nav button').forEach(button => {
    if (button.dataset.view === id) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  if (getComputedStyle($('.nav')).position === 'fixed') window.scrollTo(0, 0);
}
document.querySelectorAll('.nav button').forEach(button => button.addEventListener('click', () => {
  showView(button.dataset.view);
  $(`#${button.dataset.view} h2`).focus();
}));
$('#set-budget').addEventListener('click', () => {
  const month = dateKey().slice(0, 7);
  if (budgetForm.elements.month.value !== month) {
    budgetForm.elements.month.value = month;
    showBudgetMonth();
  }
  showView('budgets');
  budgetForm.elements.limit.focus();
});
document.querySelectorAll('.add-trigger').forEach(button => button.addEventListener('click', () => openTransaction()));
window.visualViewport?.addEventListener('resize', fitTransactionDialog);
window.visualViewport?.addEventListener('scroll', fitTransactionDialog);
$('#close-dialog').addEventListener('click', () => dialog.close());
form.addEventListener('submit', event => {
  event.preventDefault();
  const description = form.elements.description.value.trim(), amount = parseMoney(form.elements.amount.value), date = form.elements.date.value;
  let error = '';
  if (!description || description.length > 80) error = 'Enter a description of 1 to 80 characters.';
  else if (!amount) error = 'Enter an amount greater than zero, with up to two decimal places (maximum ₱1,000,000,000.00).';
  else if (!validDate(date)) error = 'Enter a valid date.';
  if (error) { $('#form-error').textContent = error; return; }
  const item = { id: editingId || Date.now().toString().padStart(13, '0') + '-' + Math.random().toString(36).slice(2), type: form.elements.type.value, description, amount, category: form.elements.category.value, date };
  if (editingId) transactions = transactions.map(t => t.id === editingId ? item : t); else transactions.push(item);
  saveData(); dialog.close(); render();
});
$('#history-list').addEventListener('click', event => {
  const button = event.target.closest('button[data-action]'); if (!button) return;
  const item = transactions.find(t => t.id === button.dataset.id); if (!item) return;
  if (button.dataset.action === 'edit') openTransaction(item);
  else if (confirm(`Delete “${item.description}”?`)) { transactions = transactions.filter(t => t.id !== item.id); saveData(); render(); }
});
['#search', '#category-filter', '#type-filter'].forEach(selector => $(selector).addEventListener('input', renderHistory));
function showBudgetMonth() {
  const month = budgetForm.elements.month.value;
  budgetForm.elements.limit.value = budgets[month] ? (budgets[month] / 100).toFixed(2) : '';
  $('#budget-error').textContent = '';
  renderBudget(month);
}
budgetForm.elements.month.addEventListener('input', showBudgetMonth);
budgetForm.addEventListener('submit', event => {
  event.preventDefault(); const month = budgetForm.elements.month.value, amount = parseMoney(budgetForm.elements.limit.value);
  if (!validMonth(month) || !amount) { $('#budget-error').textContent = 'Choose a valid month and enter a positive limit with up to two decimal places (maximum ₱1,000,000,000.00).'; return; }
  $('#budget-error').textContent = ''; budgets[month] = amount; saveData(); render();
});
const reportMonth = $('#report-month');
if (reportMonth.type === 'text') reportMonth.placeholder = 'YYYY-MM';
reportMonth.addEventListener('input', renderReport);
budgetForm.elements.month.value = dateKey().slice(0, 7);
reportMonth.value = budgetForm.elements.month.value;
loadData();
showBudgetMonth();
render();
