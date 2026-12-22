export interface Finding {
  level: "danger" | "warn" | "ok";
  points: number;
  title: string;
  detail: string;
}

export interface AssessResult {
  score: number;
  verdict: "LOW RISK" | "CAUTION" | "HIGH RISK";
  taxes: { buyPct: number | null; sellPct: number | null };
  findings: Finding[];
}

export interface GatherResult {
  chain: string;
  chainId: number;
  address: string;
  goplus: Record<string, any> | null;
  honeypot: Record<string, any> | null;
  pair: Record<string, any> | null;
  onChain: Record<string, any> | null;
  unavailable: string[];
}

export declare const CHAIN: {
  key: string;
  id: number;
  name: string;
  dexChainId: string;
  defaultRpc: string;
  rpcEnvVar: string;
};

export declare function isEvmAddress(s: string): boolean;
export declare function gather(address: string, opts?: { rpcUrl?: string }): Promise<GatherResult>;
export declare function assess(input: Partial<GatherResult> & { now?: number }): AssessResult;
export declare function check(address: string, opts?: { rpcUrl?: string; now?: number }): Promise<GatherResult & AssessResult>;
export declare function toCsv(results: Array<Record<string, any>>): string;
