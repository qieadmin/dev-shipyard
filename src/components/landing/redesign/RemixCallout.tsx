import { ArrowRight, Plug } from "lucide-react";

export const REMIX_PLUGIN_URL = "https://devstation.qie.digital/remix-plugin";
export const REMIX_DIRECTORY_STATUS =
  "Available now via DevStation plugin URL; official Remix directory listing in progress";

export function RemixCallout() {
  return (
    <section
      id="developers"
      aria-labelledby="remix-plugin-title"
      className="relative px-4 pb-8 sm:px-6 lg:px-8"
    >
      <div className="h-glass mx-auto max-w-[1200px] p-6 sm:p-8">
        <p className="h-eyebrow">
          <Plug className="h-3.5 w-3.5" aria-hidden />
          Developers · Remix IDE
        </p>
        <h2
          id="remix-plugin-title"
          className="mt-3 text-[24px] font-semibold leading-[1.15] tracking-[-0.02em] sm:text-[32px]"
        >
          QIE Blockchain Remix Plugin
        </h2>
        <p className="mt-3 max-w-[760px] text-[15px] leading-relaxed h-muted sm:text-[16px]">
          Compile and deploy Solidity contracts to QIE Blockchain (pronounced “chie”) directly from
          Remix IDE. You do not need a complicated RPC or wallet setup: add the DevStation plugin
          URL, compile in Remix, and deploy to QIE Testnet or QIE Mainnet.
        </p>
        <p className="mt-3 text-[14px] leading-relaxed h-muted">{REMIX_DIRECTORY_STATUS}.</p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <a href="/remix-plugin" className="h-btn px-5 text-[15px]" style={{ height: 46 }}>
            Open the Remix plugin <ArrowRight className="h-4 w-4" aria-hidden />
          </a>
          <p className="text-[13px] h-faint">{REMIX_PLUGIN_URL}</p>
        </div>
      </div>
    </section>
  );
}
