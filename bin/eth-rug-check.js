#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { age, c, footer, isEvmAddress, main, parseArgs, price, toCsv, usd } from "../lib/core.js";
import { assess, CHAIN, gather } from "../lib/assess.js";

const HELP = `eth-rug-checker: rug pull and honeypot scanner for Ethereum (ERC-20) tokens

Usage:
  eth-rug-check <address> [<address> ...] [--batch-file <path>] [options]

Options:
  --batch-file <path>  Read addresses from a file (one per line, '#' comments ignored)
  --json               Print full structured result as JSON
  --csv                Print RFC 4180 CSV summary table
  --fail-on <n>        Exit with code 2 when risk score is >= n (default 60)
  --rpc <url>          Custom Ethereum (ERC-20) JSON-RPC URL (or set ETH_RPC_URL)
  --version, -v        Show package version
  --help, -h           Show this help

Example:
  eth-rug-check 0x6982508145454Ce325dDbE47a25d4ec3d2311933
  eth-rug-check --batch-file tokens.txt --csv

Risk score: 0-24 LOW RISK, 25-59 CAUTION, 60-100 HIGH RISK.
`;

const ICON = { danger: c.red("✖"), warn: c.yellow("▲"), ok: c.green("✔") };

/** Read newline-separated addresses from a file, ignoring blank lines and # comments. */
export function readBatchFile(path) {
  let content;
  try {
    content = readFileSync(path, "utf8");
  } catch (err) {
    throw new Error(`Could not read batch file "${path}": ${err.message}`);
  }
  return content
    .split(/\r?\n/)
    .map((line) => line.replace(/#.*$/, "").trim())
    .filter(Boolean);
}

/** Run the CLI. Dependencies are injectable so output formats can be tested offline. */
export async function run(argv, { gatherData = gather, log = console.log, exit = process.exit, setExitCode = (code) => { process.exitCode = code; } } = {}) {
  const args = parseArgs(argv, { booleans: ["json", "csv", "help", "version"] });
  if (args.version) {
    const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
    log(pkg.version);
    return [];
  }
  if (args.help) {
    log(HELP);
    exit(0);
    return [];
  }

  const batchPath = args["batch-file"];
  if (batchPath !== undefined && (typeof batchPath !== "string" || !batchPath)) {
    throw new Error("Option --batch-file requires a <path>.");
  }
  const addresses = [...args._, ...(batchPath === undefined ? [] : readBatchFile(batchPath))];
  if (!addresses.length) {
    log(HELP);
    exit(1);
    return [];
  }

  const failOn = args["fail-on"] !== undefined ? Number(args["fail-on"]) : 60;
  if (!Number.isFinite(failOn) || failOn < 0 || failOn > 100) {
    throw new Error(`Invalid --fail-on value "${args["fail-on"]}". Expected a number from 0 to 100.`);
  }

  const results = [];
  for (const addr of addresses) {
    if (!isEvmAddress(addr)) throw new Error(`"${addr}" is not a valid EVM token address.`);
    const data = await gatherData(addr, { rpcUrl: args.rpc || process.env.ETH_RPC_URL || CHAIN.defaultRpc });
    const result = assess(data);
    const name = data.goplus?.token_name || data.honeypot?.token?.name || data.pair?.baseToken?.name || data.onChain?.name || "Unknown token";
    const symbol = data.goplus?.token_symbol || data.honeypot?.token?.symbol || data.pair?.baseToken?.symbol || data.onChain?.symbol || "?";
    const holders = data.goplus?.holder_count ?? data.honeypot?.token?.totalHolders ?? null;

    const record = {
      chain: CHAIN.key,
      chainId: CHAIN.id,
      address: data.address,
      name,
      symbol,
      ...result,
      holders: holders != null ? Number(holders) : null,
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
    results.push(record);

    if (args.json || args.csv) continue;

    const colour = result.score >= 60 ? c.red : result.score >= 25 ? c.yellow : c.green;
    log(`\n${c.bold(`${name} (${symbol})`)}  ${c.dim(data.address)}  ${c.cyan(`[${CHAIN.name}]`)}`);
    const metaParts = [];
    if (data.pair) {
      metaParts.push(price(data.pair.priceUsd));
      metaParts.push(`mcap ${usd(data.pair.marketCap ?? data.pair.fdv)}`);
      metaParts.push(`liquidity ${usd(data.pair.liquidity?.usd)}`);
      metaParts.push(`24h vol ${usd(data.pair.volume?.h24)}`);
      if (data.pair.pairCreatedAt) metaParts.push(`age ${age(Date.now() - data.pair.pairCreatedAt)}`);
    }
    if (holders != null) metaParts.push(`${Number(holders).toLocaleString()} holders`);
    if (result.taxes.buyPct !== null || result.taxes.sellPct !== null) {
      metaParts.push(`tax ${result.taxes.buyPct ?? "?"}% / ${result.taxes.sellPct ?? "?"}%`);
    }
    if (metaParts.length) log(c.dim(metaParts.join("  ·  ")));

    log(`\nRisk score ${colour(c.bold(`${result.score}/100`))}  ${colour(result.verdict)}\n`);
    for (const f of result.findings) {
      log(`  ${ICON[f.level]} ${f.level === "ok" ? f.title : c.bold(f.title)}\n    ${c.dim(f.detail)}`);
    }
    if (data.unavailable.length) {
      log(c.yellow(`\n  Not checked: ${data.unavailable.join(", ")} did not respond.`));
    }
  }

  if (args.json) log(JSON.stringify(results.length === 1 ? results[0] : results, null, 2));
  else if (args.csv) log(toCsv(results));
  else {
    log(c.dim("\nA low score is not a guarantee. Always verify contract logic and team before trading."));
    footer("/rug-pull-scanner", "Real-time rug alerts, bundle maps and 0% fee trading");
  }

  if (results.some((r) => r.score >= failOn)) setExitCode(2);
  return results;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main(() => run(process.argv.slice(2)));
}
