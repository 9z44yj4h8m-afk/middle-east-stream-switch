import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  ArrowDown, ArrowUp, ArrowUpLeft, Circle, Copy, Download, Frame, Heading, Minus, Monitor, MousePointer2, PanelTop, Pencil,
  RectangleHorizontal, Redo2, Smartphone, Square, Star, Trash2, Triangle, Type, Undo2, type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import {
  arrowHead, createPaintItem, editPaintItem, emptyPaintDoc, finishPaintItem, hasText, isLineKind, isPlacedKind, isTextKind, normalizePaintDoc,
  paintBox, paintColors, paintPages, penItem, penPoints, resizePaintItem, starPoints,
  type PaintDoc, type PaintItem, type PaintKind, type PaintPageId,
} from "@/lib/paint-board";

type Tool = "select" | PaintKind;
const tools: { id: Tool; label: string; Icon: LucideIcon }[] = [
  { id: "select", label: "تحديد", Icon: MousePointer2 },
  { id: "rect", label: "مربع", Icon: Square },
  { id: "frame", label: "إطار", Icon: Frame },
  { id: "heading", label: "عنوان", Icon: Heading },
  { id: "text", label: "نص", Icon: Type },
  { id: "header", label: "هيدر", Icon: PanelTop },
  { id: "button", label: "زر", Icon: RectangleHorizontal },
  { id: "ellipse", label: "دائرة", Icon: Circle },
  { id: "triangle", label: "مثلث", Icon: Triangle },
  { id: "star", label: "نجمة", Icon: Star },
  { id: "line", label: "خط", Icon: Minus },
  { id: "arrow", label: "سهم", Icon: ArrowUpLeft },
  { id: "pen", label: "قلم حر", Icon: Pencil },
];
const DRAFT_KEY = "almoghani-paint-board-v1";
const FONT = "Tahoma, Arial, sans-serif";
type Drag = { mode: "move" | "resize" | "draw"; id: string; startX: number; startY: number; origin: PaintItem; before: PaintDoc; raw: number[] };

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function Shape({ item }: { item: PaintItem }) {
  const { x, y, w, h, fill, stroke, strokeWidth } = item;
  const paint = { fill, stroke: strokeWidth > 0 ? stroke : "none", strokeWidth };
  const label = (cx: number, cy: number, value: string, size: number, color: string, weight = 400) => (
    <text x={cx} y={cy} fontSize={size} fontFamily={FONT} fontWeight={weight} fill={color} textAnchor="middle" dominantBaseline="central" direction="rtl">{value}</text>
  );
  switch (item.kind) {
    case "rect": return <rect x={x} y={y} width={w} height={h} rx={6} {...paint} />;
    case "frame": return (
      <>
        <rect x={x} y={y} width={w} height={h} fill={fill === "none" ? "transparent" : fill} stroke={stroke} strokeWidth={Math.max(1, strokeWidth)} />
        {item.text ? <text x={x + w} y={y - 6} fontSize={item.fontSize} fontFamily={FONT} fill={stroke} textAnchor="start" direction="rtl">{item.text}</text> : null}
      </>
    );
    case "ellipse": return <ellipse cx={x + w / 2} cy={y + h / 2} rx={Math.abs(w) / 2} ry={Math.abs(h) / 2} {...paint} />;
    case "triangle": return <polygon points={`${x + w / 2},${y} ${x + w},${y + h} ${x},${y + h}`} {...paint} />;
    case "star": return <polygon points={starPoints(x, y, w, h)} {...paint} />;
    case "line": return <line x1={x} y1={y} x2={x + w} y2={y + h} stroke={stroke} strokeWidth={Math.max(1, strokeWidth)} strokeLinecap="round" />;
    case "arrow": return (
      <>
        <line x1={x} y1={y} x2={x + w} y2={y + h} stroke={stroke} strokeWidth={Math.max(1, strokeWidth)} strokeLinecap="round" />
        <polygon points={arrowHead(item)} fill={stroke} />
      </>
    );
    case "pen": return <polyline points={penPoints(item)} fill="none" stroke={stroke} strokeWidth={Math.max(1, strokeWidth)} strokeLinecap="round" strokeLinejoin="round" />;
    case "heading": return label(x + w / 2, y + h / 2, item.text, item.fontSize, fill, 700);
    case "text": return label(x + w / 2, y + h / 2, item.text, item.fontSize, fill);
    case "button": return (
      <>
        <rect x={x} y={y} width={w} height={h} rx={Math.min(h / 2, 14)} {...paint} />
        {label(x + w / 2, y + h / 2, item.text, item.fontSize, stroke, 700)}
      </>
    );
    case "header": {
      const [brand = "", ...links] = item.text.split(/[،,]/).map((part) => part.trim()).filter(Boolean);
      const gap = Math.max(60, item.fontSize * 5.5);
      return (
        <>
          <rect x={x} y={y} width={w} height={h} {...paint} />
          <text x={x + w - 20} y={y + h / 2} fontSize={item.fontSize * 1.25} fontFamily={FONT} fontWeight={700} fill={stroke} textAnchor="start" dominantBaseline="central" direction="rtl">{brand}</text>
          {links.slice(0, 5).map((link, index) => (
            <text key={`${link}-${index}`} x={x + 20 + gap * (links.length - 1 - index) + gap / 2} y={y + h / 2} fontSize={item.fontSize} fontFamily={FONT} fill="#ffffff" textAnchor="middle" dominantBaseline="central" direction="rtl">{link}</text>
          ))}
        </>
      );
    }
  }
}

function Swatches({ label, value, onPick, allowNone }: { label: string; value: string; onPick: (color: string) => void; allowNone?: boolean }) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-bold text-muted-foreground">{label}</p>
      <div className="flex flex-wrap items-center gap-1.5">
        {allowNone ? (
          <button type="button" aria-label={`${label}: بدون لون`} aria-pressed={value === "none"} onClick={() => onPick("none")} className={`grid size-8 place-items-center rounded-md border text-xs ${value === "none" ? "border-primary ring-2 ring-ring" : "border-border"}`}>∅</button>
        ) : null}
        {paintColors.map((color) => (
          <button key={color} type="button" aria-label={`${label} ${color}`} aria-pressed={value === color} onClick={() => onPick(color)} style={{ backgroundColor: color }} className={`size-8 rounded-md border ${value === color ? "border-primary ring-2 ring-ring" : "border-border"}`} />
        ))}
        <input type="color" aria-label={`${label}: لون آخر`} value={value === "none" ? "#ffffff" : value} onChange={(event) => onPick(event.target.value)} className="size-8 cursor-pointer rounded-md border border-border bg-transparent p-0" />
      </div>
    </div>
  );
}

export default function PaintBoard() {
  const [doc, setDoc] = useState<PaintDoc>(emptyPaintDoc);
  const [past, setPast] = useState<PaintDoc[]>([]);
  const [future, setFuture] = useState<PaintDoc[]>([]);
  const [tool, setTool] = useState<Tool>("select");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [unit, setUnit] = useState(1);
  const [restored, setRestored] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<Drag | null>(null);
  const page = paintPages[doc.page];
  const selected = doc.items.find((item) => item.id === selectedId) ?? null;

  // The drawing stays on this device so a reload keeps the visitor's work.
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(DRAFT_KEY);
      // Every board opens as a normal website page; the phone size is only chosen by hand.
      const draft = saved ? normalizePaintDoc(JSON.parse(saved)) : emptyPaintDoc;
      setDoc(draft.items.length ? draft : { ...draft, page: "desktop" });
    } catch { /* a damaged or blocked draft starts an empty board */ }
    setRestored(true);
  }, []);
  useEffect(() => {
    if (!restored) return;
    try { window.localStorage.setItem(DRAFT_KEY, JSON.stringify(doc)); } catch { /* storage may be blocked */ }
  }, [doc, restored]);
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const measure = () => { const width = svg.getBoundingClientRect().width; if (width > 0) setUnit(page.w / width); };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(svg);
    return () => observer.disconnect();
  }, [page.w]);

  const commit = (next: PaintDoc, before: PaintDoc = doc) => {
    setPast((list) => [...list.slice(-59), before]);
    setFuture([]);
    setDoc(next);
  };
  const undo = () => {
    const previous = past[past.length - 1];
    if (!previous) return;
    setPast(past.slice(0, -1));
    setFuture([doc, ...future]);
    setDoc(previous);
  };
  const redo = () => {
    const next = future[0];
    if (!next) return;
    setFuture(future.slice(1));
    setPast([...past, doc]);
    setDoc(next);
  };
  const replaceItem = (items: PaintItem[], item: PaintItem) => items.map((entry) => (entry.id === item.id ? item : entry));
  const editSelected = (patch: Parameters<typeof editPaintItem>[1]) => {
    if (selected) commit({ ...doc, items: replaceItem(doc.items, editPaintItem(selected, patch)) });
  };
  const removeSelected = () => {
    if (!selected) return;
    commit({ ...doc, items: doc.items.filter((item) => item.id !== selected.id) });
    setSelectedId(null);
  };
  const duplicateSelected = () => {
    if (!selected) return;
    const copy = { ...selected, id: crypto.randomUUID(), x: selected.x + 20, y: selected.y + 20 };
    commit({ ...doc, items: [...doc.items, copy] });
    setSelectedId(copy.id);
  };
  const reorderSelected = (step: 1 | -1) => {
    if (!selected) return;
    const index = doc.items.indexOf(selected);
    const target = index + step;
    const other = doc.items[target];
    if (!other) return;
    const items = [...doc.items];
    items[index] = other;
    items[target] = selected;
    commit({ ...doc, items });
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      if (event.key === "Delete" || event.key === "Backspace") removeSelected();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const pointAt = (event: ReactPointerEvent) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return { x: 0, y: 0 };
    const scale = page.w / rect.width;
    return { x: Math.round((event.clientX - rect.left) * scale), y: Math.round((event.clientY - rect.top) * scale) };
  };

  const onPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    const point = pointAt(event);
    const target = event.target as Element;
    if (tool === "select") {
      const resizing = target.closest("[data-handle]") && selected;
      const hit = resizing ? selected : doc.items.find((item) => item.id === target.closest("[data-id]")?.getAttribute("data-id"));
      setSelectedId(hit?.id ?? null);
      if (!hit) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      dragRef.current = { mode: resizing ? "resize" : "move", id: hit.id, startX: point.x, startY: point.y, origin: hit, before: doc, raw: [] };
      return;
    }
    const item = createPaintItem(tool, point.x, point.y, doc.page, crypto.randomUUID());
    if (isPlacedKind(tool)) {
      commit({ ...doc, items: [...doc.items, item] });
      setSelectedId(item.id);
      setTool("select");
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { mode: "draw", id: item.id, startX: point.x, startY: point.y, origin: item, before: doc, raw: [point.x, point.y] };
    setSelectedId(null);
    setDoc({ ...doc, items: [...doc.items, tool === "pen" ? { ...item, x: point.x, y: point.y, w: 1, h: 1, pts: [0, 0] } : item] });
  };

  const onPointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const point = pointAt(event);
    const dx = point.x - drag.startX, dy = point.y - drag.startY;
    let next: PaintItem | null;
    if (drag.mode === "move") next = { ...drag.origin, x: drag.origin.x + dx, y: drag.origin.y + dy };
    else if (drag.mode === "resize") next = resizePaintItem(drag.origin, drag.origin.w + dx, drag.origin.h + dy);
    else if (drag.origin.kind === "pen") { drag.raw.push(point.x, point.y); next = penItem(drag.origin, drag.raw); }
    else next = { ...drag.origin, w: dx, h: dy };
    if (next) { const item = next; setDoc((current) => ({ ...current, items: replaceItem(current.items, item) })); }
  };

  const onPointerUp = () => {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    if (drag.mode !== "draw") {
      if (doc !== drag.before) { setPast((list) => [...list.slice(-59), drag.before]); setFuture([]); }
      return;
    }
    const drawn = doc.items.find((item) => item.id === drag.id);
    const finished = drawn ? (drawn.kind === "pen" ? penItem(drag.origin, drag.raw) : finishPaintItem(drawn)) : null;
    if (!finished) { setDoc(drag.before); return; }
    commit({ ...doc, items: replaceItem(doc.items, finished) }, drag.before);
    if (finished.kind !== "pen") { setSelectedId(finished.id); setTool("select"); }
  };

  const setPage = (id: PaintPageId) => { if (id !== doc.page) commit({ ...doc, page: id }); };
  const clearAll = () => { if (doc.items.length) { commit({ ...doc, items: [] }); setSelectedId(null); } };

  const downloadImage = () => {
    const svg = svgRef.current;
    if (!svg) return;
    const copy = svg.cloneNode(true) as SVGSVGElement;
    copy.querySelectorAll("[data-ui]").forEach((node) => node.remove());
    copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    copy.setAttribute("width", String(page.w));
    copy.setAttribute("height", String(page.h));
    copy.removeAttribute("class");
    copy.removeAttribute("style");
    const source = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: "image/svg+xml;charset=utf-8" }));
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = page.w * 2;
      canvas.height = page.h * 2;
      canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(source);
      canvas.toBlob((blob) => {
        if (!blob) { toast.error("تعذر تجهيز الصورة"); return; }
        downloadBlob(blob, "almoghani-design.png");
        toast.success("تم تنزيل التصميم");
      }, "image/png");
    };
    image.onerror = () => { URL.revokeObjectURL(source); toast.error("تعذر تجهيز الصورة"); };
    image.src = source;
  };

  const box = selected ? paintBox(selected) : null;
  const handle = selected ? { x: selected.x + selected.w, y: selected.y + selected.h } : null;
  const actionClass = "inline-flex h-10 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-sm font-bold text-card-foreground transition hover:border-primary disabled:opacity-40";

  return (
    <main dir="rtl" className="min-h-dvh bg-background text-foreground">
      <header className="border-b border-border bg-surface-deep px-4 py-3">
        <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <div className="min-w-0">
            <h1 className="truncate text-lg font-black text-primary sm:text-2xl">رسام المواقع والتطبيقات</h1>
            <p className="truncate text-xs text-muted-foreground sm:text-sm">اختر أداة ثم ارسم على الصفحة البيضاء</p>
          </div>
          <button type="button" onClick={downloadImage} className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-black text-primary-foreground">
            <Download className="size-4" aria-hidden /> تنزيل صورة
          </button>
        </div>
      </header>

      <div className="sticky top-0 z-10 border-b border-border bg-background/95 px-2 py-2">
        <div role="toolbar" aria-label="أدوات الرسم" className="mx-auto flex max-w-7xl gap-1.5 overflow-x-auto pb-1">
          {tools.map(({ id, label, Icon }) => (
            <button key={id} type="button" aria-pressed={tool === id} onClick={() => setTool(id)} className={`flex w-16 shrink-0 flex-col items-center gap-1 rounded-lg border px-1 py-2 text-[11px] font-bold transition ${tool === id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-card-foreground hover:border-primary"}`}>
              <Icon className="size-5" aria-hidden />
              <span className="w-full truncate text-center">{label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-4 p-3 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section aria-label="لوحة الرسم" className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <button type="button" onClick={undo} disabled={!past.length} className={actionClass}><Undo2 className="size-4" aria-hidden /> تراجع</button>
            <button type="button" onClick={redo} disabled={!future.length} className={actionClass}><Redo2 className="size-4" aria-hidden /> إعادة</button>
            <button type="button" onClick={clearAll} disabled={!doc.items.length} className={actionClass}><Trash2 className="size-4" aria-hidden /> مسح الكل</button>
            <span className="grow" />
            <button type="button" aria-pressed={doc.page === "desktop"} onClick={() => setPage("desktop")} className={`${actionClass} ${doc.page === "desktop" ? "border-primary text-primary" : ""}`}><Monitor className="size-4" aria-hidden /> موقع</button>
            <button type="button" aria-pressed={doc.page === "mobile"} onClick={() => setPage("mobile")} className={`${actionClass} ${doc.page === "mobile" ? "border-primary text-primary" : ""}`}><Smartphone className="size-4" aria-hidden /> تطبيق جوال</button>
          </div>
          <div className="overflow-hidden rounded-xl border border-border bg-surface p-2 sm:p-4">
            <svg
              ref={svgRef}
              data-no-translate
              data-testid="paint-canvas"
              viewBox={`0 0 ${page.w} ${page.h}`}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              className={`mx-auto block h-auto w-full touch-none select-none shadow-lg ${doc.page === "mobile" ? "max-w-[390px]" : ""} ${tool === "select" ? "cursor-default" : "cursor-crosshair"}`}
            >
              <rect x={0} y={0} width={page.w} height={page.h} fill={doc.bg} />
              {doc.items.map((item) => {
                const area = paintBox(item);
                const pad = isLineKind(item.kind) || item.kind === "pen" ? 12 * unit : 0;
                return (
                  <g key={item.id} data-id={item.id} data-kind={item.kind} className={tool === "select" ? "cursor-move" : undefined}>
                    <Shape item={item} />
                    <rect x={area.x - pad} y={area.y - pad} width={area.w + pad * 2} height={area.h + pad * 2} fill="transparent" />
                  </g>
                );
              })}
              {box && handle ? (
                <g data-ui>
                  <rect x={box.x - 3 * unit} y={box.y - 3 * unit} width={box.w + 6 * unit} height={box.h + 6 * unit} fill="none" stroke="#2563eb" strokeWidth={1.5 * unit} strokeDasharray={`${6 * unit} ${4 * unit}`} pointerEvents="none" />
                  <circle data-handle cx={handle.x} cy={handle.y} r={11 * unit} fill="#2563eb" stroke="#ffffff" strokeWidth={2 * unit} className="cursor-nwse-resize" />
                </g>
              ) : null}
            </svg>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">تصميمك يبقى محفوظًا على هذا الجهاز فقط.</p>
        </section>

        <aside aria-label="خصائص العنصر" className="space-y-4 rounded-xl border border-border bg-card p-4 text-card-foreground">
          {selected ? (
            <>
              <h2 className="text-base font-black text-primary">خصائص العنصر</h2>
              {hasText(selected.kind) ? (
                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold text-muted-foreground">{selected.kind === "header" ? "اسم الموقع ثم الروابط، بينها فاصلة" : "النص"}</span>
                  <input value={selected.text} maxLength={300} onChange={(event) => editSelected({ text: event.target.value })} className="h-11 w-full rounded-lg border border-input bg-background px-3 text-base text-foreground" />
                </label>
              ) : null}
              {hasText(selected.kind) ? (
                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold text-muted-foreground">حجم الخط: {selected.fontSize}</span>
                  <input type="range" min={10} max={120} value={selected.fontSize} onChange={(event) => editSelected({ fontSize: Number(event.target.value) })} className="w-full accent-primary" />
                </label>
              ) : null}
              {isLineKind(selected.kind) || selected.kind === "pen" ? null : (
                <Swatches label={isTextKind(selected.kind) ? "لون النص" : "لون التعبئة"} value={selected.fill} allowNone={!isTextKind(selected.kind)} onPick={(fill) => editSelected({ fill })} />
              )}
              {isTextKind(selected.kind) ? null : (
                <>
                  <Swatches label={selected.kind === "header" || selected.kind === "button" ? "لون الكتابة والحد" : "لون الحد"} value={selected.stroke} onPick={(stroke) => editSelected({ stroke })} />
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-muted-foreground">سماكة الحد: {selected.strokeWidth}</span>
                    <input type="range" min={0} max={20} value={selected.strokeWidth} onChange={(event) => editSelected({ strokeWidth: Number(event.target.value) })} className="w-full accent-primary" />
                  </label>
                </>
              )}
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={duplicateSelected} className={actionClass}><Copy className="size-4" aria-hidden /> تكرار</button>
                <button type="button" onClick={removeSelected} className={actionClass}><Trash2 className="size-4" aria-hidden /> حذف</button>
                <button type="button" onClick={() => reorderSelected(1)} className={actionClass}><ArrowUp className="size-4" aria-hidden /> للأمام</button>
                <button type="button" onClick={() => reorderSelected(-1)} className={actionClass}><ArrowDown className="size-4" aria-hidden /> للخلف</button>
              </div>
            </>
          ) : (
            <>
              <h2 className="text-base font-black text-primary">الصفحة</h2>
              <Swatches label="لون خلفية الصفحة" value={doc.bg} onPick={(bg) => commit({ ...doc, bg })} />
              <p className="text-sm leading-7 text-muted-foreground">اختر أداة من الأعلى ثم اسحب على الصفحة لرسمها. اضغط أي عنصر بأداة التحديد لتحريكه، واسحب الدائرة الزرقاء لتغيير حجمه.</p>
            </>
          )}
        </aside>
      </div>
    </main>
  );
}
