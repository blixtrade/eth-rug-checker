# Ethereum (ERC-20) Rug Checker & MCP Server

Zero-dependency, zero-API-key rug pull & honeypot scanner + **native MCP server** for **Ethereum Mainnet (Chain ID `1`)** — ERC-20 and **Uniswap** tokens. Combines Honeypot.is round-trip simulation, GoPlus security analysis, DexScreener liquidity, named LP locker recognition (`UNCX / Unicrypt`, `TeamFinance`, `PinkLock`, `Burn`), and multi-RPC bytecode/proxy inspection.

[![GitHub stars](https://img.shields.io/github/stars/blixtrade/eth-rug-checker?style=flat&color=627eea)](https://github.com/blixtrade/eth-rug-checker/stargazers) ![Node 22+](https://img.shields.io/badge/node-%E2%89%A522-5FA04E?logo=node.js&logoColor=white) ![Dependencies: 0](https://img.shields.io/badge/dependencies-0-2ea44f) ![MCP Ready](https://img.shields.io/badge/MCP-ready-7c3aed) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) [![CI](https://github.com/blixtrade/eth-rug-checker/actions/workflows/test.yml/badge.svg)](https://github.com/blixtrade/eth-rug-checker/actions/workflows/test.yml)

<p align="center">
  <img src="assets/demo.svg" alt="eth-rug-checker terminal demo" width="820">
</p>

## What it catches on Ethereum

- **Live Uniswap buy/sell simulation** + gas-griefing honeypot detection (`sellGas > 2.5× buyGas`) and zero-sell 24h traps
- **Named LP locker detection** (`UNCX / Unicrypt V2`, `TeamFinance`, `PinkLock V2`, burn addresses) and thin FDV/liquidity float traps (`>=50×`)
- **Deep ERC-20 security** — unverified Etherscan source, EIP-1967/Beacon/EIP-1822 UUPS/EIP-1167 minimal proxy clones, mintability, balance modification, hidden owners, modifiable taxes & anti-whale limits, external calls on transfer, `SELFDESTRUCT`
- **Smart false-positive suppression** — recognizes when blacklist/pause code is unreachable after ownership is safely renounced
- **CI, batch & team workflows** — `--batch-file`, `--concurrency`, `--json`, `--csv`, `--md`, standalone dark `--html report.html`, Discord `--webhook`, `--fail-on <n>`, and `--mcp`

## Quick start (CLI)

Requires **Node.js 22+**. Zero dependencies, zero API keys.

```bash
# Run directly without cloning
npx -y github:blixtrade/eth-rug-checker 0x6982508145454Ce325dDbE47a25d4ec3d2311933

# Save a standalone shareable dark HTML audit report
npx -y github:blixtrade/eth-rug-checker 0x6982508145454Ce325dDbE47a25d4ec3d2311933 --html eth-audit.html

# Batch scan a watchlist into CSV or Markdown with CI exit gating
npx -y github:blixtrade/eth-rug-checker --batch-file tokens.txt --csv --fail-on 60
```

## Use as an MCP Server (Claude Desktop / Cursor / Claude Code)

```json
{
  "mcpServers": {
    "eth-rug-checker": {
      "command": "npx",
      "args": ["-y", "github:blixtrade/eth-rug-checker", "--mcp"]
    }
  }
}
```

Tools exposed: `check_eth_token` and `batch_check_eth_tokens`.

## Programmatic API

```js
import { check, toHtml, toMarkdown } from "eth-rug-checker";

const report = await check("0x6982508145454Ce325dDbE47a25d4ec3d2311933");
console.log(report.score, report.verdict, report.taxes);
```

## CLI options

| Flag | Description |
|---|---|
| `--batch-file <path>` | Read ERC-20 addresses from file (one per line, `#` comments ignored) |
| `--concurrency <1-10>` | Parallel scans in batch mode (default `3`) |
| `--rpc <url>` | Custom Ethereum RPC URL (overrides built-in 3-RPC failover pool; or `ETH_RPC_URL`) |
| `--json` / `--csv` / `--md` | Structured JSON, RFC 4180 CSV, or Markdown report |
| `--html <path>` | Write standalone dark HTML audit report (`-` for stdout) |
| `--webhook <url>` | POST Discord embed or JSON alert when any token scores `>= --fail-on` |
| `--fail-on <0-100>` | Exit code `2` if risk score `>= n` (default `60`) |
| `--mcp` | Start zero-key MCP stdio server |

## Blix Trade Rug Checker Suite

| Repo | Coverage |
|---|---|
| [**multichain-rug-checker**](https://github.com/blixtrade/multichain-rug-checker) | Universal 16-chain rug scanner & MCP server (ETH, BNB, Base, Arb, Robinhood, Solana, Sui, TON & more) |
| [**solana-rug-checker**](https://github.com/blixtrade/solana-rug-checker) | Solana & pump.fun rug checker (mint/freeze, Token-2022, RugCheck, DexScreener) |
| [**bnb-rug-checker**](https://github.com/blixtrade/bnb-rug-checker) | BNB Smart Chain (BSC / BEP-20) & Four.meme honeypot & rug scanner + MCP |
| [**base-rug-checker**](https://github.com/blixtrade/base-rug-checker) | Base (Chain ID 8453) Clanker, Virtuals, Aerodrome & Uniswap rug scanner + MCP |
| **eth-rug-checker** *(this repo)* | Ethereum Mainnet (ERC-20) Uniswap honeypot & rug scanner + MCP |
| [**robinhood-rug-checker**](https://github.com/blixtrade/robinhood-rug-checker) | Robinhood Chain (Mainnet 4663 & Testnet 46630) on-chain bytecode & rug scanner + MCP |

## Contributing & License

Run offline tests with `npm test`. See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md). MIT Licensed.
