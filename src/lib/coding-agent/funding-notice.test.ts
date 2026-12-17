import { describe, expect, it } from "bun:test";
import { fundingNotice, mainnetFundingLine, QIE_WALLET_URL } from "./funding-notice";

const ADDRESS = "0x1111111111111111111111111111111111111111";

describe("funding card", () => {
  it("explains real QIE on mainnet, and that test QIE does not count", () => {
    const line = mainnetFundingLine(ADDRESS, "DevStation sent it 1 test QIE on QIE Testnet.");
    expect(line).toContain(QIE_WALLET_URL);
    expect(line).toContain("exchange");
    expect(line).toContain("Test QIE does not count on mainnet");
    expect(line).toContain(ADDRESS);
    expect(line).not.toContain("$QIE");
    expect(fundingNotice(`Made the deployer wallet ${ADDRESS}. ${line}`)?.kind).toBe("mainnet");
  });

  it("does not ask for funds that were already dripped on testnet", () => {
    expect(
      fundingNotice(
        `Made the deployer wallet ${ADDRESS}. DevStation sent it 1 test QIE on QIE Testnet; it has arrived. There is nothing for the person to fund.`,
      )?.kind,
    ).toBe("funded");
  });

  it("keeps the faucet instructions for a testnet the person must fund", () => {
    expect(
      fundingNotice(
        `Made the deployer wallet ${ADDRESS}. Tell the person to fund it on QIE Testnet.`,
      )?.kind,
    ).toBe("testnet");
    expect(fundingNotice("no address here")).toBeNull();
  });
});
