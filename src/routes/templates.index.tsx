import { createFileRoute } from "@tanstack/react-router";
import { TemplateIndexPage } from "@/components/landing/redesign/TemplateLanding";

export const Route = createFileRoute("/templates/")({
  head: () => ({
    meta: [
      { title: "DevStation templates: build a blockchain app" },
      {
        name: "description",
        content:
          "Guides for DevStation's ten tested templates: loyalty, tickets, certificates, marketplaces, payments, escrow, voting, games and more.",
      },
    ],
  }),
  component: TemplateIndexPage,
});
