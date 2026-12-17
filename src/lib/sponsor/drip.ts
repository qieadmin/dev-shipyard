// The testnet drip's signed request: shared by the browser (which signs it)
// and the server (which verifies it). Pure, so both import it.

import { parseEther } from "viem";

/** A QIE amount from an environment variable. Decimals are kept ("0.5" is
 *  half a QIE, not zero and not one). Blank, zero, or not a number uses the
 *  fallback. */
export function parseQieAmount(raw: string | undefined, fallback: string): bigint {
  const text = String(raw ?? "").trim();
  try {
    const v = parseEther(text || fallback);
    return v > 0n ? v : parseEther(fallback);
  } catch {
    return parseEther(fallback);
  }
}

/**
 * The exact message a new wallet signs to ask for test QIE. Names the address
 * and a time, so a signature cannot be replayed for another wallet or reused
 * later (see issuedAtProblem in request-auth.ts for the window).
 */
export function dripMessage(params: { address: string; issuedAt: number }): string {
  return [
    "DevStation testnet funds request",
    "",
    `address: ${params.address.toLowerCase()}`,
    "network: QIE Testnet (1983)",
    `issuedAt: ${new Date(params.issuedAt).toISOString()}`,
    "",
    "Signing this asks DevStation for free test QIE. It costs nothing and",
    "authorises no transfer from your wallet.",
  ].join("\n");
}
