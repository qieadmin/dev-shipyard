import { createFileRoute, notFound } from "@tanstack/react-router";
import { TemplateLandingPage } from "@/components/landing/redesign/TemplateLanding";
import { templateLanding } from "@/lib/templates/landing-pages";

export const Route = createFileRoute("/templates/$slug")({
  loader: ({ params }) => {
    const page = templateLanding(params.slug);
    if (!page) throw notFound();
    return page;
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData?.title ?? "Template: DevStation" },
      { name: "description", content: loaderData?.description ?? "" },
    ],
  }),
  component: TemplateSlugPage,
});

function TemplateSlugPage() {
  const page = Route.useLoaderData();
  return <TemplateLandingPage page={page} />;
}
