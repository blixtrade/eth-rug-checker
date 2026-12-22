# Ethereum Rug Checker (ERC-20)

Zero-dependency rug pull and honeypot scanner for **Ethereum Mainnet (Chain ID 1)** and Uniswap tokens. Runs live buy/sell tax simulation, contract security checks, LP lock checks, holder distribution, and direct Ethereum RPC inspection for a **0–100 risk score**.

[![GitHub stars](https://img.shields.io/github/stars/blixtrade/eth-rug-checker?style=flat&color=627eea)](https://github.com/blixtrade/eth-rug-checker/stargazers) ![Node 22+](https://img.shields.io/badge/node-%E2%89%A522-5FA04E?logo=node.js&logoColor=white) ![Dependencies: 0](https://img.shields.io/badge/dependencies-0-2ea44f) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) [![CI](https://github.com/blixtrade/eth-rug-checker/actions/workflows/test.yml/badge.svg)](https://github.com/blixtrade/eth-rug-checker/actions/workflows/test.yml)

<p align="center">
  <img src="assets/demo.svg" alt="eth-rug-checker terminal demo" width="820">
</p>

## Quick start

```bash
git clone https://github.com/blixtrade/eth-rug-checker.git
cd eth-rug-checker
node bin/eth-rug-check.js 0x6982508145454Ce325dDbE47a25d4ec3d2311933
```

Supports batch scanning, `--json`, `--csv`, `--fail-on <n>`, and `--rpc <url>`.

```js
import { check } from "eth-rug-checker";
const res = await check("0x6982508145454Ce325dDbE47a25d4ec3d2311933");
```

## Blix Trade Rug Checker Suite

| Repo | Coverage |
|---|---|
| [**solana-rug-checker**](https://github.com/blixtrade/solana-rug-checker) | Solana & pump.fun rug checker (mint/freeze, Token-2022, RugCheck, DexScreener) |
| [**bnb-rug-checker**](https://github.com/blixtrade/bnb-rug-checker) | BNB Smart Chain (BSC / BEP-20) & Four.meme honeypot and rug scanner |
| [**robinhood-rug-checker**](https://github.com/blixtrade/robinhood-rug-checker) | Robinhood Chain (Mainnet 4663 & Testnet 46630) on-chain bytecode & rug scanner |
| [**base-rug-checker**](https://github.com/blixtrade/base-rug-checker) | Base (Chain ID 8453) Clanker, Aerodrome & Uniswap rug scanner |
| **eth-rug-checker** *(this repo)* | Ethereum Mainnet (ERC-20) Uniswap honeypot & rug scanner |
| [**multichain-rug-checker**](https://github.com/blixtrade/multichain-rug-checker) | Universal 15-chain rug scanner (ETH, BNB, Base, Arbitrum, Polygon, Avalanche, Robinhood, Solana, Sui, TON & more) |

