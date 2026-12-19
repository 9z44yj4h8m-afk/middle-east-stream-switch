import { useEffect, useRef } from "react";

const STYLE_ID = "almoghani-site-palette";

// paletteCss reaches only same-origin static pages; it adds a style and never shares the session.
export function RawHtmlPage({ src, title, paletteCss }: { src: string; title: string; paletteCss?: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const applyPalette = () => {
    const doc = frame.current?.contentDocument;
    if (!doc?.head || !paletteCss) return;
    const style = doc.getElementById(STYLE_ID) ?? doc.head.appendChild(doc.createElement("style"));
    style.id = STYLE_ID;
    style.textContent = paletteCss;
    doc.head.appendChild(style);
  };
  useEffect(applyPalette);
  return (
    <iframe
      ref={frame}
      src={src}
      title={title}
      onLoad={applyPalette}
      className="site-language-static-frame fixed inset-0 h-full w-full border-0 bg-background"
      style={{ height: "100dvh" }}
    />
  );
}
