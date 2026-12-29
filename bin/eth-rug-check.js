#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { age, c, footer, isEvmAddress, main, mapConcurrent, parseArgs, price, readBatchFile, toCsv, usd } from "../lib/core.js";
import { sendWebhook, toHtml, toMarkdown } from "../lib/format.js";
import { startMcpServer } from "../lib/mcp.js";
import { assess, CHAIN, gather } from "../lib/assess.js";

export { readBatchFile };

const HELP = `eth-rug-checker: rug pull & honeypot scanner + MCP server for Ethereum (ERC-20) tokens

Usage:
  eth-rug-check <address> [<address> ...] [--batch-file <path>] [options]
  eth-rug-check --mcp

Options:
  --batch-file <path>  Read addresses from a file (one per line, '#' comments ignored)
  --concurrency <n>    Parallel scans for batch mode (1-10, default 3)
  --json               Print full structured result as JSON
  --csv                Print RFC 4180 CSV summary table
  --md                 Print GitHub/Discord-ready Markdown audit report
  --html <path>        Write standalone dark HTML audit report ('-' for stdout)
  --webhook <url>      POST alert to Discord or JSON webhook when score >= --fail-on
  --fail-on <n>        Exit with code 2 when risk score is >= n (default 60)
  --rpc <url>          Custom Ethereum (ERC-20) JSON-RPC URL (or set ETH_RPC_URL)
  --mcp                Start zero-key MCP stdio server for Claude / Cursor / Windsurf
  --version, -v        Show package version
  --help, -h           Show this help

Example:
  eth-rug-check 0x6982508145454Ce325dDbE47a25d4ec3d2311933
  eth-rug-check --batch-file tokens.txt --csv

Risk score: 0-24 LOW RISK, 25-59 CAUTION, 60-100 HIGH RISK.
`;

const ICON = { danger: c.red("✖"), warn: c.yellow("▲"), ok: c.green("✔") };

function formatRecord(data, result) {
  const name = data.goplus?.token_name || data.honeypot?.token?.name || data.pair?.baseToken?.name || data.onChain?.name || "Unknown token";
  const symbol = data.goplus?.token_symbol || data.honeypot?.token?.symbol || data.pair?.baseToken?.symbol || data.onChain?.symbol || "?";
  const holders = data.goplus?.holder_count ?? data.honeypot?.token?.totalHolders ?? null;

  return {
    chain: CHAIN.key,
    chainId: CHAIN.id,
    chainName: CHAIN.name,
    address: data.address,
    name,
    symbol,
    ...result,
    holders: holders != null ? Number(holders) : null,
    proxyType: data.onChain?.proxyType || null,
    unavailable: data.unavailable,
    market: data.pair ? {
      dex: data.pair.dexId,
      priceUsd: Number(data.pair.priceUsd),
      liquidityUsd: data.pair.liquidity?.usd ?? null,
      marketCap: data.pair.marketCap ?? data.pair.fdv ?? null,
      volume24h: data.pair.volume?.h24 ?? null,
      url: data.pair.url,
    } : null,
  };
}

export function buildMcpTools({ gatherData = gather } = {}) {
  return [
    {
      name: "check_eth_token",
      description: "Scan any Ethereum Mainnet (ERC-20) or Uniswap token for rug pulls, honeypots, taxes, LP lock (UNCX/TeamFinance/PinkLock), and proxy upgrades. Zero API keys.",
      inputSchema: {
        type: "object",
        properties: { address: { type: "string", description: "0x-prefixed 40-hex Ethereum contract address." } },
        required: ["address"],
      },
      handler: async ({ address }) => {
        const data = await gatherData(address);
        return formatRecord(data, assess(data));
      },
    },
    {
      name: "batch_check_eth_tokens",
      description: "Scan up to 10 Ethereum ERC-20 tokens in parallel and return sorted risk scores (highest risk first).",
      inputSchema: {
        type: "object",
        properties: { addresses: { type: "array", items: { type: "string" } } },
        required: ["addresses"],
      },
      handler: async ({ addresses }) => {
        if (!Array.isArray(addresses) || !addresses.length) throw new Error("addresses must be a non-empty array.");
        const rows = await mapConcurrent(addresses.slice(0, 10), 3, async (addr) => {
          const data = await gatherData(addr);
          return formatRecord(data, assess(data));
        });
        return rows.sort((a, b) => b.score - a.score);
      },
    },
  ];
}

/** Run the CLI. Dependencies are injectable so output formats can be tested offline. */
export async function run(argv, {
  gatherData = gather,
  log = console.log,
  exit = process.exit,
  setExitCode = (code) => { process.exitCode = code; },
  writeFile = writeFileSync,
  webhookSender = sendWebhook,
  mcpStarter = startMcpServer,
} = {}) {
  const args = parseArgs(argv, { booleans: ["json", "csv", "md", "mcp", "help", "version"] });
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  if (args.version) { log(pkg.version); return []; }
  if (args.mcp) {
    mcpStarter({ serverInfo: { name: "eth-rug-checker", version: pkg.version }, tools: buildMcpTools({ gatherData }) });
    return [];
  }
  if (args.help) { log(HELP); exit(0); return []; }

  const batchPath = args["batch-file"];
  if (batchPath !== undefined && (typeof batchPath !== "string" || !batchPath)) {
    throw new Error("Option --batch-file requires a <path>.");
  }
  const addresses = [...args._, ...(batchPath === undefined ? [] : readBatchFile(batchPath))];
  if (!addresses.length) { log(HELP); exit(1); return []; }

  const failOn = args["fail-on"] !== undefined ? Number(args["fail-on"]) : 60;
  if (typeof args["fail-on"] === "boolean" || (typeof args["fail-on"] === "string" && !args["fail-on"].trim()) || !Number.isFinite(failOn) || failOn < 0 || failOn > 100) {
    throw new Error(`Invalid --fail-on value "${args["fail-on"]}". Expected a number from 0 to 100.`);
  }
  const concurrency = args.concurrency !== undefined ? Number(args.concurrency) : 3;
  if (typeof args.concurrency === "boolean" || (typeof args.concurrency === "string" && !args.concurrency.trim()) || !Number.isInteger(concurrency) || concurrency < 1 || concurrency > 10) {
    throw new Error(`Invalid --concurrency value "${args.concurrency}". Expected integer 1-10.`);
  }
  for (const addr of addresses) {
    if (!isEvmAddress(addr)) throw new Error(`"${addr}" is not a valid EVM token address.`);
  }

  const results = await mapConcurrent(addresses, concurrency, async (addr) => {
    const data = await gatherData(addr, { rpcUrl: args.rpc || process.env.ETH_RPC_URL || CHAIN.defaultRpc });
    return { data, record: formatRecord(data, assess(data)) };
  });
  const records = results.map((x) => x.record);

  if (args.html) {
    const html = toHtml(records, { title: "Ethereum Token Security Report" });
    if (args.html === true || args.html === "-") log(html);
    else {
      writeFile(args.html, html, "utf8");
      if (!args.json && !args.csv && !args.md) log(c.green(`Saved HTML report to ${args.html}`));
    }
  }

  if (args.json) log(JSON.stringify(records.length === 1 ? records[0] : records, null, 2));
  else if (args.csv) log(toCsv(records));
  else if (args.md) log(toMarkdown(records, { title: "Ethereum Token Security Audit" }));
  else if (args.html !== true && args.html !== "-") {
    for (const { data, record } of results) {
      const colour = record.score >= 60 ? c.red : record.score >= 25 ? c.yellow : c.green;
      log(`\n${c.bold(`${record.name} (${record.symbol})`)}  ${c.dim(record.address)}  ${c.cyan(`[${CHAIN.name}]`)}`);
      const metaParts = [];
      if (data.pair) {
        metaParts.push(price(data.pair.priceUsd), `mcap ${usd(data.pair.marketCap ?? data.pair.fdv)}`, `liquidity ${usd(data.pair.liquidity?.usd)}`, `24h vol ${usd(data.pair.volume?.h24)}`);
        if (data.pair.pairCreatedAt) metaParts.push(`age ${age(Date.now() - data.pair.pairCreatedAt)}`);
      }
      if (record.holders != null) metaParts.push(`${record.holders.toLocaleString()} holders`);
      if (record.taxes.buyPct !== null || record.taxes.sellPct !== null) metaParts.push(`tax ${record.taxes.buyPct ?? "?"}% / ${record.taxes.sellPct ?? "?"}%`);
      if (metaParts.length) log(c.dim(metaParts.join("  ·  ")));
      log(`\nRisk score ${colour(c.bold(`${record.score}/100`))}  ${colour(record.verdict)}\n`);
      for (const f of record.findings) log(`  ${ICON[f.level]} ${f.level === "ok" ? f.title : c.bold(f.title)}\n    ${c.dim(f.detail)}`);
      if (record.unavailable.length) log(c.yellow(`\n  Not checked: ${record.unavailable.join(", ")} did not respond.`));
    }
    log(c.dim("\nA low score is not a guarantee. Always verify contract logic and team before trading."));
    footer("/rug-pull-scanner", "Real-time rug alerts, bundle maps and 0% fee trading");
  }

  const flagged = records.filter((r) => r.score >= failOn);
  if (args.webhook && flagged.length) {
    if (typeof args.webhook !== "string") throw new Error("Option --webhook requires a URL.");
    await webhookSender(args.webhook, flagged);
  }
  if (flagged.length) setExitCode(2);
  return records;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main(() => run(process.argv.slice(2)));
}
