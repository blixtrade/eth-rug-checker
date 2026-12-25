export { CHAIN, gather, assess } from "./lib/assess.js";
export { isEvmAddress, analyzeBytecode, inspectEvmOnChain, identifyLocker, readBatchFile, mapConcurrent, toCsv, usd, price, age } from "./lib/core.js";
export { toMarkdown, toHtml, buildWebhookPayload, sendWebhook, escapeHtml } from "./lib/format.js";
export { createMcpHandler, startMcpServer, MCP_PROTOCOL_VERSION } from "./lib/mcp.js";
import { gather, assess } from "./lib/assess.js";

/** Fetch Ethereum security, simulation, liquidity, and multi-RPC on-chain data and return a 0-100 risk assessment. */
export async function check(address, { rpcUrl, now = Date.now() } = {}) {
  const data = await gather(address, { rpcUrl });
  return { ...data, ...assess({ ...data, now }) };
}
