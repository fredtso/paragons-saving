import assert from 'node:assert/strict';
import test from 'node:test';
import { addEntry, sampleEntries, summarize } from './ledger.mjs';

const date = '2026-12-10';
test('fictional sample totals and running balances are consistent', () => {
  const { balance, deposits, withdrawals, rows } = summarize(sampleEntries);
  assert.deepEqual([balance, deposits, withdrawals], [50000, 65000, 15000]);
  assert.deepEqual(rows.map(row => row.balance), [25000, 65000, 50000]);
});
test('adds a deposit immutably and can withdraw the exact balance', () => {
  const deposit = addEntry(sampleEntries, {type: 'deposit', rawAmount: '500', date});
  assert.equal(sampleEntries.length, 3);
  assert.equal(summarize(deposit.entries).balance, 50500);
  const withdraw = addEntry(deposit.entries, {type: 'withdrawal', rawAmount: '50500', date});
  assert.equal(summarize(withdraw.entries).balance, 0);
});
test('rejects overdrafts and leaves the original sample unaffected', () => {
  assert.match(addEntry(sampleEntries, {type: 'withdrawal', rawAmount: '50001', date}).error, /exceeds/);
  assert.equal(summarize(sampleEntries).balance, 50000);
});
test('rejects unknown operations and malformed, fractional or zero amounts', () => {
  assert.ok(addEntry(sampleEntries, {type: 'transfer', rawAmount: '5', date}).error);
  for (const rawAmount of ['', '0', '99999999999', '1.5', '1e4', '-1', '<b>1</b>']) {
    assert.ok(addEntry(sampleEntries, {type: 'deposit', rawAmount, date}).error);
  }
});
test('limits demo rows to keep the page responsive', () => {
  const full = Array(200).fill(sampleEntries[0]);
  assert.match(addEntry(full, {type: 'deposit', rawAmount: '1', date}).error, /reset/i);
});
