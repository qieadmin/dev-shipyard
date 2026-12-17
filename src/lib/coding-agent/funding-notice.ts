// What the funding card says. Test QIE and real QIE are different coins:
// a drip on QIE Testnet does not pay for a mainnet deploy.

export const QIE_WALLET_URL = "https://www.qiewallet.me";

export type FundingNotice = { kind: "mainnet" } | { kind: "testnet" } | { kind: "funded" };

/** Which funding card a wallet step should show, from the text of that step. */
export function fundingNotice(text: string): FundingNotice | null {
  if (!/0x[0-9a-fA-F]{40}/.test(text)) return null;
  if (/does not count on mainnet|real QIE|qiewallet\.me/i.test(text)) return { kind: "mainnet" };
  if (
    /nothing for the person to fund|already holds enough test QIE|DevStation sent it/i.test(text)
  ) {
    return { kind: "funded" };
  }
  return { kind: "testnet" };
}

/** The create_wallet result when this turn is a mainnet deploy.
 *  The testnet drip may still have run; it is named so it is not mistaken
 *  for mainnet funds. DevStation never sends mainnet QIE. */
export function mainnetFundingLine(address: string, dripNote = ""): string {
  const drip = /sent it|already holds enough/i.test(dripNote)
    ? "DevStation also sent test QIE, which does not count on mainnet. "
    : "";
  return (
    `${drip}This deploy is on QIE Mainnet (chain id 1990). Test QIE does not count on mainnet. ` +
    `The person gets real QIE in QIE Wallet (${QIE_WALLET_URL}) or from an exchange, then sends it to ${address}. ` +
    "Do not deploy until that balance is there, and do not point them at the testnet faucet for this."
  );
}
