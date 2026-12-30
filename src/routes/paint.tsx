import { createFileRoute } from "@tanstack/react-router";
import PaintBoard from "@/components/paint-board";

const title = "رسام المواقع والتطبيقات — المغني";
const description = "ارسم تصميم موقعك أو تطبيقك مثل برنامج الرسام: مربعات وإطارات وعناوين وهيدر وأشكال وقلم حر، ثم نزّل التصميم صورة.";

export const Route = createFileRoute("/paint")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PaintBoard,
});
