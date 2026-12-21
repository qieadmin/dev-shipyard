import { createFileRoute } from "@tanstack/react-router";
import { HelpCircle } from "lucide-react";
import { DocPage, H2, FaqItem, DocLink, C } from "@/components/docs/primitives";
import { DOCS_FAQS } from "@/lib/seo/faqs";

const faq = (q: string) => DOCS_FAQS.find((item) => item.q === q)?.a ?? q;

export const Route = createFileRoute("/docs/faq")({
  head: () => ({ meta: [{ title: "FAQ · DevStation Docs" }] }),
  component: Faq,
});

function Faq() {
  return (
    <DocPage title="FAQ" icon={HelpCircle} intro="Common questions about DevStation.">
      <H2>General</H2>
      <div className="space-y-2">
        <FaqItem q="Is DevStation free?" a={faq("Is DevStation free?")} />
        <FaqItem
          q="Do I need to install anything?"
          a={
            <>
              Not for the console: compiling runs in the browser and deploys go through your wallet.
              The <DocLink to="/docs/cli">DevStation CLI</DocLink> is optional, for working on
              projects on your own machine.
            </>
          }
        />
        <FaqItem q="Do I need an account?" a={faq("Do I need an account?")} />
        <FaqItem
          q="Which networks are supported?"
          a={
            <>
              QIE Mainnet and QIE Testnet. See <DocLink to="/docs/networks">Networks</DocLink>.
            </>
          }
        />
      </div>

      <H2>Data</H2>
      <div className="space-y-2">
        <FaqItem q="Where are my deployments stored?" a={faq("Where are my deployments stored?")} />
        <FaqItem
          q="How are total contracts and builders counted?"
          a={faq("How are total contracts and builders counted?")}
        />
        <FaqItem q="Where are the apps I build kept?" a={faq("Where are the apps I build kept?")} />
        <FaqItem
          q="Can a leaderboard position or dashboard stat be faked?"
          a={faq("Can a leaderboard position or dashboard stat be faked?")}
        />
      </div>

      <H2>Marketplace</H2>
      <div className="space-y-2">
        <FaqItem
          q="What does DevStation take from a sale?"
          a={faq("What does DevStation take from a sale?")}
        />
        <FaqItem q="Which currencies can I use?" a={faq("Which currencies can I use?")} />
        <FaqItem q="I bought something. Where is it?" a={faq("I bought something. Where is it?")} />
      </div>

      <H2>CLI</H2>
      <div className="space-y-2">
        <FaqItem q="Does my code leave my machine?" a={faq("Does my code leave my machine?")} />
        <FaqItem
          q="npm install -g devstation installed something else."
          a={
            <>
              That is an unrelated package. Remove it with <C>npm uninstall -g devstation</C>, run{" "}
              <C>hash -r</C>, then install <C>@devstationlabs/cli</C>.
            </>
          }
        />
        <FaqItem q="Can it push to my repository?" a={faq("Can it push to my repository?")} />
      </div>
    </DocPage>
  );
}
