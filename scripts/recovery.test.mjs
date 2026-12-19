import assert from 'node:assert/strict'
import test from 'node:test'
import { balances, formatINR, initial, principal, promised, recover } from '../src/recovery.ts'

const full = { received: 0, outstanding: 24_000_000 }
const paid = { received: 10_000_000, outstanding: 14_000_000 }
const select = (state, scenario) => recover(state, { type: 'select', scenario })
const confirm = state => recover(state, { type: 'confirm' })

test('Indian currency formatting uses integer paise', () => {
  assert.equal(formatINR(principal), '₹2,40,000')
  assert.equal(formatINR(promised), '₹1,00,000')
  assert.equal(formatINR(0), '₹0')
  assert.equal(formatINR(101), '₹1.01')
})

for (const scenario of ['promise', 'claim']) {
  test(scenario + ' leaves the full amount due until one receipt is confirmed', () => {
    const state = select(initial, scenario)
    assert.deepEqual(balances(state), full)
    const once = confirm(state)
    assert.deepEqual(balances(once), paid)
    assert.equal(confirm(once), once)
    assert.equal(recover(once, { type: 'noReceipt' }), once)
    assert.deepEqual(balances(confirm(once)), paid)
    assert.deepEqual(recover(once, { type: 'reset' }), initial)
    for (const next of ['promise', 'claim', 'challan']) {
      assert.deepEqual(balances(select(once, next)), full)
    }
  })
  test(scenario + ' without a receipt keeps the original balance', () => {
    const missing = recover(select(initial, scenario), { type: 'noReceipt' })
    assert.equal(missing.step, 'missing')
    assert.deepEqual(balances(missing), full)
    assert.equal(confirm(missing), missing)
    assert.deepEqual(recover(missing, { type: 'reset' }), initial)
  })
}

test('switching to a challan blocks late confirmations, even while viewing proof', () => {
  const state = select(select(initial, 'claim'), 'challan')
  assert.equal(state.step, 'locate')
  assert.equal(confirm(state), state)
  const proof = recover(state, { type: 'review' })
  assert.equal(proof.step, 'proof')
  assert.equal(confirm(proof), proof)
  assert.deepEqual(balances(proof), full)
  assert.deepEqual(recover(proof, { type: 'reset' }), initial)
})

test('every reachable transition preserves the invoice total and cannot overpay', () => {
  const states = new Map([['start', initial]])
  for (const state of states.values()) {
    const { received, outstanding } = balances(state)
    assert.ok(Number.isSafeInteger(outstanding) && outstanding >= 0)
    assert.ok(received === 0 || received === promised)
    assert.equal(received + outstanding, principal)
    for (const type of ['confirm', 'noReceipt', 'review', 'reset']) {
      const next = recover(state, { type })
      states.set(JSON.stringify(next), next)
    }
    for (const scenario of ['promise', 'claim', 'challan']) {
      const next = select(state, scenario)
      states.set(JSON.stringify(next), next)
    }
  }
})
