import test from "node:test";
import assert from "node:assert/strict";
import { assess } from "../lib/assess.js";
import { analyzeBytecode, isEvmAddress, toCsv } from "../lib/core.js";

const CLEAN_TOKEN = {
  address: "0x0e09fabb73bd3ade0a17ecc321fd13a19e81ce82",
  goplus: {
    is_open_source: "1",
    is_proxy: "0",
    is_mintable: "0",
    is_honeypot: "0",
    buy_tax: "0",
    sell_tax: "0",
    owner_address: "0x0000000000000000000000000000000000000000",
    creator_percent: "0.005",
    holders: [
      { address: "0x1111111111111111111111111111111111111111", percent: "0.04", is_contract: 0 },
      { address: "0x2222222222222222222222222222222222222222", percent: "0.03", is_contract: 0 },
    ],
    lp_holders: [{ address: "0x000000000000000000000000000000000000dead", percent: "0.95", is_locked: 1 }],
  },
  honeypot: {
    honeypotResult: { isHoneypot: false },
    simulationSuccess: true,
    simulationResult: { buyTax: 0, sellTax: 0 },
    contractCode: { openSource: true, isProxy: false },
  },
  pair: {
    dexId: "pancakeswap",
    liquidity: { usd: 250000 },
    pairCreatedAt: Date.now() - 86400_000 * 30,
    txns: { h24: { buys: 420, sells: 390 } },
  },
  onChain: { isContract: true, bytecode: { hasSelfDestruct: false, isMinimalProxy: false } },
};

test("clean token scores LOW RISK (0/100)", () => {
  const res = assess(CLEAN_TOKEN);
  assert.equal(res.score, 0);
  assert.equal(res.verdict, "LOW RISK");
  assert.equal(res.taxes.buyPct, 0);
  assert.equal(res.taxes.sellPct, 0);
});

test("honeypot caps score at 100 HIGH RISK", () => {
  const res = assess({
    ...CLEAN_TOKEN,
    honeypot: { ...CLEAN_TOKEN.honeypot, honeypotResult: { isHoneypot: true, honeypotReason: "Cannot sell" } },
  });
  assert.equal(res.score, 100);
  assert.equal(res.verdict, "HIGH RISK");
  assert.ok(res.findings.some((f) => /Honeypot/i.test(f.title)));
});

test("unverified proxy with high sell tax, mint, and unlocked LP scores HIGH RISK", () => {
  const res = assess({
    address: CLEAN_TOKEN.address,
    goplus: {
      is_open_source: "0",
      is_proxy: "1",
      is_mintable: "1",
      is_honeypot: "0",
      buy_tax: "0.15",
      sell_tax: "0.30",
      slippage_modifiable: "1",
      owner_change_balance: "1",
      can_take_back_ownership: "1",
      hidden_owner: "1",
      is_blacklisted: "1",
      transfer_pausable: "1",
      creator_percent: "0.18",
      holders: [{ address: "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", percent: "0.55", is_contract: 0 }],
      lp_holders: [{ address: "0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb", percent: "0.90", is_locked: 0 }],
    },
    pair: { dexId: "v2", liquidity: { usd: 1200 }, pairCreatedAt: Date.now() - 600_000, txns: { h24: { buys: 60, sells: 0 } } },
    onChain: { isContract: true, paused: true, bytecode: { hasSelfDestruct: true, isMinimalProxy: false } },
  });
  assert.equal(res.score, 100);
  assert.equal(res.verdict, "HIGH RISK");
  assert.ok(res.findings.some((f) => /sell tax/i.test(f.title)));
  assert.ok(res.findings.some((f) => /SELFDESTRUCT/i.test(f.title)));
  assert.ok(res.findings.some((f) => /LP mostly unlocked/i.test(f.title)));
});

test("analyzeBytecode detects selectors and skips PUSH payload false positives", () => {
  // PUSH4 40c10f19 (mint) + PUSH1 ff (data byte, NOT selfdestruct) + STOP
  const safe = analyzeBytecode("0x6340c10f1960ff00");
  assert.equal(safe.isContract, true);
  assert.equal(safe.hasSelfDestruct, false);
  assert.ok(safe.selectors.some((s) => s.key === "mint"));

  // Real SELFDESTRUCT opcode (0xff)
  const sd = analyzeBytecode("0x6000ff");
  assert.equal(sd.hasSelfDestruct, true);
});

test("isEvmAddress and toCsv handle edge cases cleanly", () => {
  assert.equal(isEvmAddress("0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82"), true);
  assert.equal(isEvmAddress("not-an-address"), false);
  const csv = toCsv([{ chain: "bsc", address: "0x1", name: 'Token, "Inc"', symbol: "TKN", score: 10, verdict: "LOW RISK", taxes: { buyPct: 0, sellPct: 1 }, findings: [] }]);
  assert.ok(csv.includes('"Token, ""Inc"""'));
});
