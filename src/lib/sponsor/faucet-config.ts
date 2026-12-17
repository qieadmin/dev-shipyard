import { parseQieAmount } from "./drip";
import { parsePrivateKey } from "./faucet-key";

// Amounts for the testnet drip. Kept apart from the viem clients so tests can
// read the real defaults even when a test replaces the client module.
//
//   TESTNET_FAUCET_PRIVATE_KEY      0x… key of the funded testnet wallet
//   TESTNET_DRIP_QIE                  per wallet per day, default 0.5
//   TESTNET_DRIP_DAILY_BUDGET_QIE     rolling 24h ceiling, default 200
//   TESTNET_DRIP_MAX_PER_WALLET_QIE   lifetime from this faucet, default 100

export interface FaucetConfig {
  privateKey: `0x${string}` | null;
  dripWei: bigint;
  dailyBudgetWei: bigint;
  /** The most this faucet will ever send to one wallet. Testnet only. */
  maxPerWalletWei: bigint;
}

export function faucetConfig(env: NodeJS.ProcessEnv = process.env): FaucetConfig {
  return {
    privateKey: parsePrivateKey(env.TESTNET_FAUCET_PRIVATE_KEY),
    dripWei: parseQieAmount(env.TESTNET_DRIP_QIE, "0.5"),
    dailyBudgetWei: parseQieAmount(env.TESTNET_DRIP_DAILY_BUDGET_QIE, "200"),
    maxPerWalletWei: parseQieAmount(env.TESTNET_DRIP_MAX_PER_WALLET_QIE, "100"),
  };
}
