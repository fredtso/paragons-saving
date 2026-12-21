const max = 9_999_999_999;

export const sampleEntries = Object.freeze([
  Object.freeze({ date: '2026-11-05', type: 'deposit', amount: 25000 }),
  Object.freeze({ date: '2026-11-19', type: 'deposit', amount: 40000 }),
  Object.freeze({ date: '2026-12-03', type: 'withdrawal', amount: 15000 }),
]);

export function summarize(entries) {
  let deposits = 0;
  let withdrawals = 0;
  const rows = entries.map((entry) => {
    if (entry.type === 'deposit') deposits += entry.amount;
    else withdrawals += entry.amount;
    return { ...entry, balance: deposits - withdrawals };
  });
  return { deposits, withdrawals, balance: deposits - withdrawals, rows };
}

export function addEntry(entries, { type, rawAmount, date }) {
  if (type !== 'deposit' && type !== 'withdrawal') {
    return { error: 'Choose a deposit or withdrawal.' };
  }
  if (typeof rawAmount !== 'string' || !/^\d{1,10}$/.test(rawAmount.trim())) {
    return { error: 'Enter a whole UGX amount from 1 to 9,999,999,999.' };
  }
  const amount = Number(rawAmount);
  if (amount < 1 || amount > max) {
    return { error: 'Enter a whole UGX amount from 1 to 9,999,999,999.' };
  }
  const { balance } = summarize(entries);
  if (type === 'withdrawal' && amount > balance) {
    return { error: 'The sample withdrawal exceeds the sample balance.' };
  }
  if (entries.length >= 200) return { error: 'Reset the demo to try more entries.' };
  return { entries: [...entries, { date, type, amount }] };
}
