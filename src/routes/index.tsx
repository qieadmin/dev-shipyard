import { createFileRoute } from "@tanstack/react-router";
import { RedesignHome } from "@/components/landing/redesign/RedesignHome";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "DevStation: Your idea. Your app. No coding required." },
      {
        name: "description",
        content:
          "Your AI blockchain app builder. Describe what you want to build. AI creates, tests and helps you launch your application on QIE Blockchain.",
      },
    ],
  }),
  component: RedesignHome,
});
