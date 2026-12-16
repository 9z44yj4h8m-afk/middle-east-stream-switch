export function bthPlayerCardMeta(origin: string | undefined) {
  if (!origin) return [{ name: "twitter:card", content: "summary_large_image" }];
  return [
    { name: "twitter:card", content: "player" },
    { name: "twitter:title", content: "بث المغني المباشر — ALMOGHANI LIVE" },
    { name: "twitter:description", content: "شاهد بث المغني المباشر." },
    { name: "twitter:player", content: new URL("/bth-embed", origin).href },
    { name: "twitter:player:width", content: "640" },
    { name: "twitter:player:height", content: "360" },
    { name: "twitter:image", content: new URL("/almoghani-icon-512.png", origin).href },
    { name: "twitter:image:alt", content: "شعار المغني لايف" },
    { property: "og:image", content: new URL("/almoghani-icon-512.png", origin).href },
  ];
}