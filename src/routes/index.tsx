import { createFileRoute } from "@tanstack/react-router";
import { RedesignHome } from "@/components/landing/redesign/RedesignHome";
import { HOME_DESCRIPTION, HOME_TITLE } from "@/lib/seo/pages";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [{ title: HOME_TITLE }, { name: "description", content: HOME_DESCRIPTION }],
  }),
  component: RedesignHome,
});
