<p align="center">
  <img src="assets/hero.png" alt="Ethereum Rug Checker & MCP Server" width="100%">
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/ethereum.png" alt="ethereum" height="26">&nbsp;&nbsp;<img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/uniswap.png" alt="uniswap" height="26">&nbsp;&nbsp;<img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/claude.svg" alt="claude" height="26">&nbsp;&nbsp;<img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/cursor.svg" alt="cursor" height="26">&nbsp;&nbsp;<img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/discord.svg" alt="discord" height="26">&nbsp;&nbsp;<img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/nodejs.svg" alt="nodejs" height="26">
</p>

<p align="center">
  <a href="https://github.com/blixtrade/eth-rug-checker/stargazers"><img src="https://img.shields.io/github/stars/blixtrade/eth-rug-checker?style=for-the-badge&logo=github&color=627eea&labelColor=0b101b" alt="GitHub stars"></a>
  <a href="https://github.com/blixtrade/eth-rug-checker/actions/workflows/test.yml"><img src="https://img.shields.io/github/actions/workflow/status/blixtrade/eth-rug-checker/test.yml?style=for-the-badge&logo=githubactions&logoColor=white&label=CI&labelColor=0b101b" alt="CI"></a>
  <img src="https://img.shields.io/badge/Dependencies-0-14f195?style=for-the-badge&logo=npm&logoColor=white&labelColor=0b101b" alt="0 Dependencies">
  <img src="https://img.shields.io/badge/MCP-Ready-8b5cf6?style=for-the-badge&logo=anthropic&logoColor=white&labelColor=0b101b" alt="MCP Ready">
  <img src="https://img.shields.io/badge/Chain-Ethereum%20(1)-627eea?style=for-the-badge&logo=ethereum&logoColor=white&labelColor=0b101b" alt="Ethereum">
  <img src="https://img.shields.io/badge/Node-%E2%89%A522-5FA04E?style=for-the-badge&logo=node.js&logoColor=white&labelColor=0b101b" alt="Node 22+">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-38bdf8?style=for-the-badge&labelColor=0b101b" alt="MIT"></a>
</p>

<p align="center">
  <b><a href="#-quick-start">⚡ Quick Start</a></b> ·
  <b><a href="#-mcp-server">🤖 MCP Server</a></b> ·
  <b><a href="#-programmatic-api">📦 API</a></b> ·
  <b><a href="https://blixtrade.github.io">🌐 Live Web Scanner</a></b> ·  <b><a href="https://memecoinapi.com/?utm_source=github&utm_medium=readme&utm_campaign=eth-rug-checker">🔌 Memecoin API</a></b> ·

  <b><a href="https://github.com/blixtrade">🛠️ All 45+ Tools</a></b>
</p>

<p align="center">
  <img src="assets/demo.svg" alt="eth-rug-checker live terminal demo" width="880">
</p>

<p align="center">
  <b>Building a bot, scanner, or AI agent?</b> <a href="https://memecoinapi.com/?utm_source=github&utm_medium=readme&utm_campaign=eth-rug-checker"><b>memecoinapi.com</b></a> gives you 88 hosted Solana, pump.fun &amp; multi-chain endpoints + live WebSocket + hosted MCP. &nbsp;<a href="https://memecoinapi.com/keys?utm_source=github&utm_medium=readme&utm_campaign=eth-rug-checker"><b>Get an API key &rarr;</b></a>
</p>

---

## 🛡️ What it catches on Ethereum

- **Live Uniswap buy/sell simulation** + gas-griefing honeypot detection (`sellGas > 2.5× buyGas`) and zero-sell 24h traps
- **Named LP locker detection** (`UNCX / Unicrypt V2`, `TeamFinance`, `PinkLock V2`, burn addresses) and thin FDV/liquidity float traps (`>=50×`)
- **Deep ERC-20 security** — unverified Etherscan source, EIP-1967/Beacon/EIP-1822 UUPS/EIP-1167 minimal proxy clones, mintability, balance modification, hidden owners, modifiable taxes & anti-whale limits, external calls on transfer, `SELFDESTRUCT`
- **Smart false-positive suppression** — recognizes when blacklist/pause code is unreachable after ownership is safely renounced
- **CI, batch & team workflows** — `--batch-file`, `--concurrency`, `--json`, `--csv`, `--md`, standalone dark `--html report.html`, Discord `--webhook`, `--fail-on <n>`, and `--mcp`

## ⚡ Quick Start

Requires **Node.js 22+**. Zero dependencies, zero API keys.

```bash
# Run directly without cloning
npx -y github:blixtrade/eth-rug-checker 0x6982508145454Ce325dDbE47a25d4ec3d2311933

# Save a standalone shareable dark HTML audit report
npx -y github:blixtrade/eth-rug-checker 0x6982508145454Ce325dDbE47a25d4ec3d2311933 --html eth-audit.html

# Batch scan a watchlist into CSV or Markdown with CI exit gating
npx -y github:blixtrade/eth-rug-checker --batch-file tokens.txt --csv --fail-on 60
```

## 🤖 MCP Server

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

## 📦 Programmatic API

```js
import { check, toHtml, toMarkdown } from "eth-rug-checker";

const report = await check("0x6982508145454Ce325dDbE47a25d4ec3d2311933");
console.log(report.score, report.verdict, report.taxes);
```

## ⚙️ CLI Options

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

## 🔗 Blix Trade Rug Checker Suite

| Repo | Coverage |
|---|---|
| [**multichain-rug-checker**](https://github.com/blixtrade/multichain-rug-checker) | Universal 16-chain rug scanner & MCP server (ETH, BNB, Base, Arb, Robinhood, Solana, Sui, TON & more) |
| [**solana-rug-checker**](https://github.com/blixtrade/solana-rug-checker) | Solana & pump.fun rug checker (mint/freeze, Token-2022, RugCheck, DexScreener) |
| [**bnb-rug-checker**](https://github.com/blixtrade/bnb-rug-checker) | BNB Smart Chain (BSC / BEP-20) & Four.meme honeypot & rug scanner + MCP |
| [**base-rug-checker**](https://github.com/blixtrade/base-rug-checker) | Base (Chain ID 8453) Clanker, Virtuals, Aerodrome & Uniswap rug scanner + MCP |
| **eth-rug-checker** *(this repo)* | Ethereum Mainnet (ERC-20) Uniswap honeypot & rug scanner + MCP |
| [**robinhood-rug-checker**](https://github.com/blixtrade/robinhood-rug-checker) | Robinhood Chain (Mainnet 4663 & Testnet 46630) on-chain bytecode & rug scanner + MCP |

## 🔌 Hosted API & Data Feeds

Building a trading bot, dashboard, or AI agent? **[memecoinapi.com](https://memecoinapi.com/?utm_source=github&utm_medium=readme-footer&utm_campaign=eth-rug-checker)** provides 88 hosted Solana, pump.fun, and multi-chain endpoints (token metadata, rug/safety checks, holders, bundles, snipers, wallet PnL, trending, live WebSocket & hosted MCP). **[Get an API key →](https://memecoinapi.com/keys?utm_source=github&utm_medium=readme-footer&utm_campaign=eth-rug-checker)**

## 🧪 Contributing & License

Run offline tests with `npm test`. See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md). MIT Licensed.
