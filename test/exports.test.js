import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import * as mod from "../index.js";
import { readBatchFile, run } from "../bin/eth-rug-check.js";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const bin = join(root, "bin/eth-rug-check.js");

const ADDR_A = "0x6982508145454Ce325dDbE47a25d4ec3d2311933";
const ADDR_B = "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48";

const BATCH_CONTENT = [
  "# sample token watchlist",
  "",
  `  ${ADDR_A}  `,
  "   \t  ",
  "# another comment",
  `${ADDR_B} # inline note`,
  "",
].join("\r\n");

function withBatchFile(content = BATCH_CONTENT) {
  const dir = mkdtempSync(join(tmpdir(), "eth-rug-check-"));
  const path = join(dir, "tokens.txt");
  writeFileSync(path, content, "utf8");
  return { path, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

function fakeGather(address) {
  if (!mod.isEvmAddress(address)) throw new Error(`Unexpected gather for "${address}"`);
  return {
    chain: "ethereum",
    chainId: 1,
    address: address.toLowerCase(),
    goplus: {
      token_name: `Token ${address.slice(2, 6)}`,
      token_symbol: `T${address.slice(2, 6)}`,
      holder_count: "1000",
    },
    honeypot: null,
    pair: null,
    onChain: null,
    unavailable: [],
  };
}

async function captureRun(argv) {
  const lines = [];
  await run(argv, {
    gatherData: fakeGather,
    log: (line) => lines.push(line),
    exit: (code) => { throw new Error(`unexpected exit ${code}`); },
    setExitCode: () => {},
  });
  return lines.join("\n");
}

test("public exports are defined", () => {
  for (const name of ["CHAIN", "gather", "assess", "check", "isEvmAddress", "toCsv"]) {
    assert.ok(name in mod, `missing export ${name}`);
  }
});

test("CLI --version and --help work offline", () => {
  const ver = execFileSync(process.execPath, [bin, "--version"], { encoding: "utf8" }).trim();
  assert.match(ver, /^\d+\.\d+\.\d+$/);
  const help = execFileSync(process.execPath, [bin, "--help"], { encoding: "utf8" });
  assert.ok(help.includes("eth-rug-checker"));
  assert.ok(help.includes("--batch-file"));
});

test("CLI rejects invalid address before network calls", () => {
  assert.throws(() => execFileSync(process.execPath, [bin, "not-an-address"], { stdio: "pipe" }));
});

test("readBatchFile ignores blank lines and # comments", () => {
  const { path, cleanup } = withBatchFile();
  try {
    assert.deepEqual(readBatchFile(path), [ADDR_A, ADDR_B]);
  } finally {
    cleanup();
  }
});

test("--batch-file produces human output offline", async () => {
  const { path, cleanup } = withBatchFile();
  const prevNoFooter = process.env.BLIX_NO_FOOTER;
  process.env.BLIX_NO_FOOTER = "1";
  try {
    const out = await captureRun(["--batch-file", path]);
    assert.ok(out.includes(`Token ${ADDR_A.slice(2, 6)} (T${ADDR_A.slice(2, 6)})`));
    assert.ok(out.includes(`Token ${ADDR_B.slice(2, 6)} (T${ADDR_B.slice(2, 6)})`));
    assert.equal((out.match(/Risk score/g) || []).length, 2);
    assert.ok(out.includes("A low score is not a guarantee"));
  } finally {
    if (prevNoFooter === undefined) delete process.env.BLIX_NO_FOOTER;
    else process.env.BLIX_NO_FOOTER = prevNoFooter;
    cleanup();
  }
});

test("--batch-file works with --json", async () => {
  const { path, cleanup } = withBatchFile();
  try {
    const out = await captureRun([`--batch-file=${path}`, "--json"]);
    const parsed = JSON.parse(out);
    assert.equal(Array.isArray(parsed), true);
    assert.deepEqual(parsed.map((r) => r.address), [ADDR_A.toLowerCase(), ADDR_B.toLowerCase()]);
    assert.equal(parsed[0].name, `Token ${ADDR_A.slice(2, 6)}`);
    assert.equal(typeof parsed[0].score, "number");
  } finally {
    cleanup();
  }
});

test("--batch-file works with --csv", async () => {
  const { path, cleanup } = withBatchFile();
  try {
    const out = await captureRun(["--batch-file", path, "--csv"]);
    const csvLines = out.trim().split("\n");
    assert.equal(csvLines[0], "chain,address,name,symbol,score,verdict,buyTaxPct,sellTaxPct,liquidityUsd,marketCapUsd,topFlags");
    assert.equal(csvLines.length, 3);
    assert.equal(csvLines[1].split(",")[1], ADDR_A.toLowerCase());
    assert.equal(csvLines[2].split(",")[1], ADDR_B.toLowerCase());
  } finally {
    cleanup();
  }
});

test("positional addresses, single-address --json, and invalid batch lines", async () => {
  const { path, cleanup } = withBatchFile();
  try {
    const combined = JSON.parse(await captureRun([ADDR_A, "--batch-file", path, "--json"]));
    assert.deepEqual(combined.map((r) => r.address), [ADDR_A.toLowerCase(), ADDR_A.toLowerCase(), ADDR_B.toLowerCase()]);

    const single = JSON.parse(await captureRun([ADDR_A, "--json"]));
    assert.equal(Array.isArray(single), false);
    assert.equal(single.address, ADDR_A.toLowerCase());
  } finally {
    cleanup();
  }

  const bad = withBatchFile("# comment\n\nnot-an-address\n");
  try {
    await assert.rejects(captureRun(["--batch-file", bad.path, "--json"]), /"not-an-address" is not a valid EVM token address/);
  } finally {
    bad.cleanup();
  }
});

test("--batch-file rejects missing path argument and unreadable file", async () => {
  await assert.rejects(captureRun(["--batch-file"]), /requires a <path>/);
  await assert.rejects(captureRun(["--batch-file", join(tmpdir(), "eth-rug-check-missing.txt")]), /Could not read batch file/);
});

test("--concurrency and --fail-on reject missing, empty, NaN and out-of-range values before gathering (#8)", async () => {
  let gathered = 0;
  const gatherData = async (address) => { gathered++; return fakeGather(address); };
  const attempt = (argv) => run(argv, { gatherData, log: () => {}, exit: (code) => { throw new Error(`unexpected exit ${code}`); }, setExitCode: () => {} });
  for (const argv of [
    [ADDR_A, "--concurrency"], [ADDR_A, "--concurrency="], [ADDR_A, "--concurrency", "abc"],
    [ADDR_A, "--concurrency", "0"], [ADDR_A, "--concurrency", "11"], [ADDR_A, "--concurrency", "2.5"],
    [ADDR_A, "--fail-on"], [ADDR_A, "--fail-on="], [ADDR_A, "--fail-on", "abc"],
    [ADDR_A, "--fail-on", "-1"], [ADDR_A, "--fail-on", "101"],
  ]) await assert.rejects(attempt(argv), /Invalid --(concurrency|fail-on) value/);
  assert.equal(gathered, 0);
});
