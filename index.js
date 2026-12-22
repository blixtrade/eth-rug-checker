export { CHAIN, gather, assess } from "./lib/assess.js";
export { isEvmAddress, analyzeBytecode, inspectEvmOnChain, toCsv, usd, price, age } from "./lib/core.js";
import { gather, assess } from "./lib/assess.js";

/** Fetch security, simulation, liquidity, and on-chain RPC data for a token and return its 0-100 risk assessment. */
export async function check(address, { rpcUrl, now = Date.now() } = {}) {
  const data = await gather(address, { rpcUrl });
  return { ...data, ...assess({ ...data, now }) };
}
