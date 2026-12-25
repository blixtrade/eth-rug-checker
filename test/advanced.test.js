import test from "node:test";
import assert from "node:assert/strict";
import { assess } from "../lib/assess.js";
import { createMcpHandler } from "../lib/mcp.js";
import { buildMcpTools, run } from "../bin/eth-rug-check.js";

const PEPE = "0x6982508145454Ce325dDbE47a25d4ec3d2311933";

test("ETH assess flags gas-griefing honeypot, UNCX locker, EIP-1822 proxy, and thin float ratio", () => {
  const res = assess({
    goplus: {
      is_open_source: "1",
      is_honeypot: "0",
      is_mintable: "0",
      lp_holders: [{ address: "0x663a5c229c09b049e36dcc11a9b0d4a8eb9db214", percent: "0.95", is_locked: 1 }],
    },
    honeypot: {
      simulationSuccess: true,
      honeypotResult: { isHoneypot: false },
      simulationResult: { buyTax: 0, sellTax: 1, buyGas: 100000, sellGas: 480000 },
    },
    onChain: { proxyType: "EIP-1822 UUPS", proxyImplementation: "0x1111111111111111111111111111111111111111" },
    pair: { dexId: "uniswap", liquidity: { usd: 20000 }, fdv: 1800000, txns: { h24: { buys: 35, sells: 30 } } },
  });
  assert.ok(res.findings.some((f) => /UNCX \/ Unicrypt V2/.test(f.title)));
  assert.ok(res.findings.some((f) => /EIP-1822 UUPS/.test(f.title)));
  assert.ok(res.findings.some((f) => /High sell gas anomaly/.test(f.title)));
  assert.ok(res.findings.some((f) => /Thin float ratio/.test(f.title)));
});

test("ETH CLI supports --md, --html, and --mcp offline", async () => {
  const fakeGather = async (address) => ({
    chain: "ethereum",
    chainId: 1,
    address: address.toLowerCase(),
    goplus: { token_name: "Pepe", token_symbol: "PEPE", is_open_source: "1", is_honeypot: "0" },
    honeypot: null,
    pair: { dexId: "uniswap", priceUsd: "0.00001", liquidity: { usd: 2500000 }, fdv: 400000000 },
    onChain: null,
    unavailable: [],
  });
  const lines = [];
  let html = "";
  await run([PEPE, "--md", "--html", "eth.html"], {
    gatherData: fakeGather,
    log: (s) => lines.push(s),
    writeFile: (_p, c) => { html = c; },
  });
  assert.ok(lines.join("\n").includes("Ethereum Token Security Audit"));
  assert.ok(html.includes("Pepe"));

  const mcp = createMcpHandler({ serverInfo: { name: "eth-rug-checker", version: "1.1.0" }, tools: buildMcpTools({ gatherData: fakeGather }) });
  const call = await mcp({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "check_eth_token", arguments: { address: PEPE } } });
  assert.equal(JSON.parse(call.result.content[0].text).symbol, "PEPE");
});
