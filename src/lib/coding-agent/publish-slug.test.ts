import { describe, expect, it } from "bun:test";
import {
  askedForMainnet,
  askedToPublish,
  chosenSlug,
  configuredAppsDomain,
  projectNameFromPrompt,
  publishHandoffNote,
  shortPublishSlug,
} from "./publish-slug";

describe("project names", () => {
  it("uses the same words as the publish slug", () => {
    expect(
      projectNameFromPrompt("Simple counter app on QIE testnet where anyone can press a b"),
    ).toBe("Counter");
    expect(shortPublishSlug("Simple counter app on QIE testnet where anyone can press a b")).toBe(
      "counter",
    );
    expect(projectNameFromPrompt("create an NFT gallery")).toBe("NFT gallery");
  });
});

describe("short publish slugs", () => {
  it("names the app, not the cut-off prompt", () => {
    expect(shortPublishSlug("Simple guestbook app on QIE mainnet where users can sign")).toBe(
      "guestbook",
    );
    expect(shortPublishSlug("simple-guestbook-app-on-qie-mainnet-wher")).toBe("guestbook");
    expect(
      chosenSlug(
        "Simple guestbook app on QIE mainnet where",
        "simple-guestbook-app-on-qie-mainnet-wher",
      ),
    ).toBe("guestbook");
  });

  it("keeps a short name the agent actually chose", () => {
    expect(chosenSlug("Simple guestbook app on QIE mainnet", "quill-guestbook")).toBe(
      "quill-guestbook",
    );
    expect(shortPublishSlug("NFT gallery")).toBe("nft-gallery");
    expect(shortPublishSlug("tip jar with a QIE amount")).toBe("tip-jar");
  });

  it("falls back when the name has no usable word", () => {
    expect(shortPublishSlug("the app")).toBe("my-app");
  });

  it("rewrites a reserved name before a publish is attempted", () => {
    expect(shortPublishSlug("marketplace")).toBe("marketplace-app");
    expect(chosenSlug("Marketplace", "marketplace")).toBe("marketplace-app");
    expect(chosenSlug("Verified marketplace", "verified-marketplace")).toBe("verified-marketplace");
  });
});

describe("publish intent", () => {
  it("hears a request to publish and ignores a refusal", () => {
    expect(askedToPublish("Build a guestbook on QIE mainnet and publish it")).toBe(true);
    expect(askedToPublish("put the app live")).toBe(true);
    expect(askedToPublish("deploy the contract to mainnet")).toBe(false);
    expect(askedToPublish("build it but do not publish")).toBe(false);
  });

  it("hears a mainnet request", () => {
    expect(askedForMainnet("a guestbook on QIE mainnet")).toBe(true);
    expect(askedForMainnet("deploy to main net")).toBe(true);
    expect(askedForMainnet("testnet only, not mainnet")).toBe(false);
    expect(askedForMainnet("deploy the token")).toBe(false);
  });
});

describe("the public apps domain", () => {
  it("uses the configured domain, and the QIE domain when nothing is set", () => {
    expect(configuredAppsDomain({ VITE_APPS_DOMAIN: "Apps.Example.com" })).toBe("apps.example.com");
    expect(configuredAppsDomain({})).toBe("devstation.qie.digital");
    expect(configuredAppsDomain({ SITES_DOMAIN: "not a domain" })).toBe("devstation.qie.digital");
  });

  it("tells the model the real address when the person asked to publish", () => {
    const note = publishHandoffNote(
      "simple-guestbook-app-on-qie-mainnet-wher",
      "devstation.qie.digital",
      true,
      "Simple guestbook app on QIE mainnet where",
    );
    expect(note).toContain("https://guestbook.devstation.qie.digital");
    expect(note).toContain("Do not ask them to press Publish");
    expect(note).not.toContain("devstation.online");
    expect(publishHandoffNote("guestbook", "devstation.qie.digital", false)).toBeNull();
  });
});
