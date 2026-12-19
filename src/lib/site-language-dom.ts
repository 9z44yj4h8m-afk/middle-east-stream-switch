export type SiteLanguage = "ar" | "en";

// Self-contained so the same implementation can run in our sandboxed HTML pages.
// Only display text/labels change: never HTML structure, form values or media nodes.
export function createLanguageDom(doc: Document, dictionary: Record<string, string>) {
  let language: SiteLanguage = "ar";
  const textState = new WeakMap<Text, { source: string; rendered: string }>();
  const attributeState = new WeakMap<Element, Map<string, { source: string; rendered: string }>>();
  const directions = new WeakMap<Element, string>();
  const attributes = ["title", "aria-label", "placeholder", "alt"];
  const excluded = "script,style,code,pre,textarea,[contenteditable],[translate=no],[data-no-translate],.mg-body,.mg-name b,.site-user-content,.almoghani-ai-prose,.almoghani-ai-bubble>p,.mbubble,.bth-ai-user-text,.bth-ai-assistant-body,.temp-mail-viewer-body,.ai-output-iframe";
  const normalize = (value: string) => value.trim().replace(/\s+/g, " ");
  const entries = Object.entries(dictionary).sort((a, b) => b[0].length - a[0].length);
  function translate(source: string) {
    if (language === "ar") return source;
    if (!/[\u0600-\u06ff]/.test(source)) return source;
    const key = normalize(source);
    const direct = dictionary[key];
    if (typeof direct === "string" && direct) return source.replace(source.trim(), direct);
    // Compose split JSX labels and numeric statuses from known UI phrases only.
    // Never send page text, messages or owner records to a translation service.
    let result = source;
    for (const [ar, en] of entries) {
      if (ar.length < 3 || !result.includes(ar)) continue;
      const index = result.indexOf(ar);
      const before = result[index - 1] ?? "";
      const after = result[index + ar.length] ?? "";
      if (/[\u0600-\u06ff]/.test(before) || /[\u0600-\u06ff]/.test(after)) continue;
      result = result.split(ar).join(en);
      if (!/[\u0600-\u06ff]/.test(result)) break;
    }
    return result;
  }
  function applyText(node: Text) {
    if (!node.parentElement || node.parentElement.closest(excluded)) return;
    const current = node.data;
    const previous = textState.get(node);
    const source = previous && current === previous.rendered ? previous.source : current;
    const rendered = translate(source);
    textState.set(node, { source, rendered });
    if (current !== rendered) {
      // Options without explicit values use their text as the value. Preserve it.
      const option = node.parentElement;
      if (option.tagName === "OPTION" && !option.hasAttribute("value")) option.setAttribute("value", option.textContent ?? "");
      node.data = rendered;
    }
  }
  function applyElement(element: Element) {
    if (element.closest(excluded)) return;
    let states = attributeState.get(element);
    if (!states) { states = new Map(); attributeState.set(element, states); }
    for (const attribute of attributes) {
      const current = element.getAttribute(attribute);
      if (current === null) continue;
      const previous = states.get(attribute);
      const source = previous && current === previous.rendered ? previous.source : current;
      const rendered = translate(source);
      states.set(attribute, { source, rendered });
      if (current !== rendered) element.setAttribute(attribute, rendered);
    }
    if (element !== doc.documentElement && element.hasAttribute("dir") && !element.matches("input,textarea,code,pre,[data-preserve-direction]")) {
      if (!directions.has(element)) directions.set(element, element.getAttribute("dir") ?? "rtl");
      const dir = language === "en" ? "ltr" : directions.get(element)!;
      if (element.getAttribute("dir") !== dir) element.setAttribute("dir", dir);
    }
  }
  function scan(root: Node) {
    if (root.nodeType === 3) { applyText(root as Text); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9) return;
    if (root.nodeType === 1) applyElement(root as Element);
    const walker = doc.createTreeWalker(root, 1 | 4);
    let node: Node | null;
    while ((node = walker.nextNode())) {
      if (node.nodeType === 3) applyText(node as Text); else applyElement(node as Element);
    }
  }
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === "characterData") applyText(record.target as Text);
      else if (record.type === "attributes") applyElement(record.target as Element);
      else for (const node of record.addedNodes) scan(node);
    }
  });
  observer.observe(doc.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: attributes });
  return {
    setLanguage(next: SiteLanguage) {
      language = next;
      doc.documentElement.lang = next;
      doc.documentElement.dir = next === "ar" ? "rtl" : "ltr";
      scan(doc.documentElement);
    },
    destroy() { observer.disconnect(); },
  };
}

export function siteLanguageFrameScript() {
  return `<script>(()=>{let controller;window.addEventListener('message',event=>{if(event.source!==window.parent||event.data?.type!=='almoghani:language')return;const {language,dictionary}=event.data;if(language!=='ar'&&language!=='en')return;if(!controller)controller=(${createLanguageDom.toString()})(document,dictionary);controller.setLanguage(language);});window.parent.postMessage({type:'almoghani:language-ready'},'*');})();<\/script>`;
}

export function readSiteLanguage(cookie: string): SiteLanguage {
  return cookie.split(";").some((part) => part.trim() === "almoghani_language=en") ? "en" : "ar";
}