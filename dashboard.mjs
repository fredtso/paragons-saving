import { addEntry, sampleEntries, summarize } from './ledger.mjs';

const byId = (id) => document.getElementById(id);
const money = (amount) => 'UGX ' + new Intl.NumberFormat('en-UG').format(amount);
let entries = sampleEntries;

function render() {
  const { deposits, withdrawals, balance, rows } = summarize(entries);
  byId('balance').textContent = money(balance);
  byId('deposits').textContent = money(deposits);
  byId('withdrawals').textContent = money(withdrawals);
  byId('entry-date').textContent = rows.at(-1)?.date ?? '—';

  const fragment = document.createDocumentFragment();
  for (const { date, type, amount, balance } of rows.slice().reverse()) {
    const row = document.createElement('tr');
    for (const value of [date, type === 'deposit' ? 'Deposit' : 'Withdrawal', money(amount), money(balance)]) {
      const cell = document.createElement('td');
      cell.textContent = value;
      row.append(cell);
    }
    fragment.append(row);
  }
  byId('statement-body').replaceChildren(fragment);
}

const amountInput = byId('amount');
byId('entry-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const result = addEntry(entries, {
    type: byId('transaction-type').value,
    rawAmount: amountInput.value,
    date: new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Kampala' }).format(new Date()),
  });
  if (result.error) {
    byId('status').textContent = result.error;
    amountInput.setAttribute('aria-invalid', 'true');
    amountInput.focus();
    return;
  }
  entries = result.entries;
  render();
  byId('status').textContent = 'Sample entry added. No money moved.';
  amountInput.removeAttribute('aria-invalid');
  amountInput.value = '';
  amountInput.focus();
});

byId('reset').addEventListener('click', () => {
  entries = sampleEntries;
  byId('entry-form').reset();
  amountInput.removeAttribute('aria-invalid');
  render();
  byId('status').textContent = 'The original fictional entries are restored.';
});

amountInput.addEventListener('input', () => amountInput.removeAttribute('aria-invalid'));
render();
byId('reset').disabled = false;
byId('add-entry').disabled = false;
