import { createFileRoute } from "@tanstack/react-router";
import { ShowcasePage } from "@/routes/showcase";

// Public Explore page linked from the homepage. Same live-app gallery as
// /showcase, under the name the homepage navigation uses.

export const Route = createFileRoute("/explore")({
  head: () => ({
    meta: [
      { title: "Explore: DevStation" },
      { name: "description", content: "Live apps built with DevStation on QIE." },
    ],
  }),
  component: ExplorePage,
});

function ExplorePage() {
  return <ShowcasePage heading="Explore" />;
}
