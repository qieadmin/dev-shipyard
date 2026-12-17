import { createPublicClient, createWalletClient } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { qieTestnet, rpcTransport } from "@/lib/chains";
import { faucetConfig } from "./faucet-config";

export { faucetConfig };
export type { FaucetConfig } from "./faucet-config";

// DevStation's testnet faucet wallet: sends a little test QIE to a wallet that
// asks for it ("Get test QIE"), so someone can deploy with no faucet page and
// no extension (see api.testnet-drip.ts).
//
// QIE's own faucet (qie.digital/faucet) has no public API, so DevStation runs
// its own drip from a wallet VortX funds with test QIE.
//
// TESTNET_FAUCET_PRIVATE_KEY has no VITE_ prefix so it never reaches the
// browser. Test QIE has no market value, but the wallet should still hold
// nothing else. Amounts live in faucet-config.ts.

let cached: {
  address: `0x${string}`;
  publicClient: ReturnType<typeof createPublicClient>;
  walletClient: ReturnType<typeof createWalletClient>;
} | null = null;

/** Clients for the faucet wallet, or null when no key is configured. */
export function faucetClients() {
  const cfg = faucetConfig();
  if (!cfg.privateKey) return null;
  if (cached) return cached;
  const account = privateKeyToAccount(cfg.privateKey);
  // Every testnet RPC in turn: rpc1 has been down for days at a time.
  const transport = rpcTransport(qieTestnet);
  cached = {
    address: account.address,
    publicClient: createPublicClient({ chain: qieTestnet, transport }),
    walletClient: createWalletClient({ account, chain: qieTestnet, transport }),
  };
  return cached;
}

/** A QIE Testnet reader, with or without a faucet key: the drip checks the
 *  recipient's balance and waits for receipts even when QIE's faucet sends. */
export function testnetReader() {
  return (
    faucetClients()?.publicClient ??
    createPublicClient({ chain: qieTestnet, transport: rpcTransport(qieTestnet) })
  );
}
