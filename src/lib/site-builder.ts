// Free, fully local website generator for /html: every page is assembled from the visitor's choices, with no AI call.
export type SiteKind = "company" | "sports" | "news" | "store" | "restaurant" | "personal";
export type SiteSectionId = "about" | "services" | "news" | "gallery" | "pricing" | "testimonials" | "contact";
export type SiteButtonId = "start" | "contact" | "whatsapp" | "call" | "subscribe";
export type SiteButtonShape = "rounded" | "pill" | "square";

export interface SiteBuilderOptions {
  kind: SiteKind;
  color: string;
  dark: boolean;
  sections: SiteSectionId[];
  buttons: SiteButtonId[];
  buttonShape: SiteButtonShape;
  title: string;
  tagline: string;
  phone: string;
  logo: string;
}

interface Card { title: string; text: string }
interface KindContent {
  label: string;
  icon: string;
  tagline: string;
  about: string;
  titles: Record<SiteSectionId, string>;
  services: [Card, Card, Card];
  news: [Card, Card, Card];
}

const baseTitles: Record<SiteSectionId, string> = {
  about: "من نحن", services: "خدماتنا", news: "آخر الأخبار", gallery: "معرض الصور",
  pricing: "الباقات والأسعار", testimonials: "آراء العملاء", contact: "تواصل معنا",
};

export const siteKinds: Record<SiteKind, KindContent> = {
  company: {
    label: "شركات", icon: "🏢", tagline: "حلول احترافية تنمّي أعمالك بثقة",
    about: "شركة متخصصة تقدّم حلولًا عملية لعملائها بخبرة فريق محترف، ونلتزم بالجودة والمواعيد في كل مشروع.",
    titles: baseTitles,
    services: [
      { title: "الاستشارات", text: "ندرس احتياجك ونقترح أفضل حل يناسب عملك." },
      { title: "تنفيذ المشاريع", text: "ننفّذ مشروعك من البداية حتى التسليم بجودة عالية." },
      { title: "الدعم المستمر", text: "فريق جاهز لمتابعتك والرد على استفساراتك." },
    ],
    news: [
      { title: "افتتاح فرعنا الجديد", text: "نقترب أكثر من عملائنا بفرع جديد وخدمات أوسع." },
      { title: "شراكة جديدة", text: "وقّعنا شراكة تدعم توسّع خدماتنا." },
      { title: "إطلاق خدمة جديدة", text: "خدمة تسهّل على عملائنا إنجاز أعمالهم بسرعة." },
    ],
  },
  sports: {
    label: "رياضة", icon: "⚽", tagline: "كل ما يهمك في عالم الرياضة في مكان واحد",
    about: "موقع رياضي يتابع المباريات والبطولات ويقدّم الأخبار والتحليلات لعشاق الرياضة أولًا بأول.",
    titles: { ...baseTitles, services: "أقسام الرياضة", news: "أخبار المباريات", testimonials: "آراء الجماهير", pricing: "العضويات" },
    services: [
      { title: "كرة القدم", text: "نتائج وجداول وترتيب الدوريات المحلية والعالمية." },
      { title: "تحليلات", text: "قراءة فنية للمباريات وأداء اللاعبين." },
      { title: "انتقالات", text: "آخر صفقات اللاعبين والمدربين." },
    ],
    news: [
      { title: "قمة الجولة هذا الأسبوع", text: "مواجهة منتظرة بين المتصدر والوصيف." },
      { title: "صفقة الموسم", text: "نجم جديد ينضم لصفوف الفريق." },
      { title: "ترتيب الدوري", text: "تغيّر في المراكز الأولى بعد الجولة الأخيرة." },
    ],
  },
  news: {
    label: "أخبار", icon: "📰", tagline: "الخبر الموثوق لحظة بلحظة",
    about: "منصة إخبارية تنقل الأحداث بدقة وحياد، وتغطي الأخبار المحلية والعالمية على مدار الساعة.",
    titles: { ...baseTitles, services: "أقسام الأخبار", news: "أهم العناوين", testimonials: "آراء القراء", pricing: "الاشتراكات" },
    services: [
      { title: "محليات", text: "أخبار المنطقة والمجتمع أولًا بأول." },
      { title: "اقتصاد", text: "الأسواق والأعمال وحركة الأسعار." },
      { title: "تقنية", text: "جديد التقنية والتطبيقات والأجهزة." },
    ],
    news: [
      { title: "عاجل: خبر اليوم الأبرز", text: "تفاصيل الحدث وتطوراته حتى اللحظة." },
      { title: "تقرير خاص", text: "قراءة موسّعة في ملف يهم القراء." },
      { title: "حول العالم", text: "جولة سريعة في أهم الأحداث الدولية." },
    ],
  },
  store: {
    label: "متجر", icon: "🛍️", tagline: "منتجات مختارة بأسعار مناسبة وتوصيل سريع",
    about: "متجر إلكتروني يوفّر منتجات أصلية بعناية، مع خدمة توصيل سريعة وضمان استرجاع مريح.",
    titles: { ...baseTitles, services: "أقسام المتجر", news: "العروض الجديدة", gallery: "صور المنتجات", pricing: "العروض والأسعار" },
    services: [
      { title: "منتجات أصلية", text: "نختار منتجاتنا من مصادر موثوقة." },
      { title: "توصيل سريع", text: "يصلك طلبك إلى باب بيتك في أسرع وقت." },
      { title: "استرجاع سهل", text: "استبدال واسترجاع بدون تعقيد." },
    ],
    news: [
      { title: "خصومات نهاية الموسم", text: "تخفيضات على أكثر المنتجات طلبًا." },
      { title: "وصل حديثًا", text: "تشكيلة جديدة أضيفت للمتجر." },
      { title: "شحن مجاني", text: "شحن مجاني للطلبات فوق حد معيّن." },
    ],
  },
  restaurant: {
    label: "مطعم", icon: "🍽️", tagline: "نكهات تُحضَّر بحب وتُقدَّم طازجة",
    about: "مطعم يقدّم أطباقًا طازجة بمكونات مختارة وأجواء مريحة للعائلة والأصدقاء.",
    titles: { ...baseTitles, services: "قائمة الطعام", news: "جديد المطعم", gallery: "صور الأطباق", pricing: "الوجبات والأسعار", testimonials: "آراء الضيوف" },
    services: [
      { title: "الأطباق الرئيسية", text: "أشهى الأطباق المحضّرة يوميًا." },
      { title: "المشروبات", text: "مشروبات باردة وساخنة على ذوقك." },
      { title: "الحلويات", text: "ختام حلو لكل وجبة." },
    ],
    news: [
      { title: "طبق الشهر", text: "طبق جديد من إعداد الشيف." },
      { title: "عرض العائلة", text: "وجبة عائلية كاملة بسعر مميز." },
      { title: "خدمة التوصيل", text: "اطلب الآن ويصلك الطلب ساخنًا." },
    ],
  },
  personal: {
    label: "شخصي", icon: "👤", tagline: "أشارككم أعمالي وخبرتي",
    about: "أهلًا بك في موقعي الشخصي؛ هنا تجد نبذة عني وأعمالي وطريقة التواصل معي.",
    titles: { ...baseTitles, about: "نبذة عني", services: "مهاراتي", news: "آخر أعمالي", gallery: "معرض أعمالي", pricing: "خدماتي وأسعاري", contact: "تواصل معي" },
    services: [
      { title: "التصميم", text: "تصاميم واضحة وأنيقة تناسب هويتك." },
      { title: "صناعة المحتوى", text: "محتوى يشرح فكرتك ويصل لجمهورك." },
      { title: "الاستشارات", text: "جلسات قصيرة تساعدك على البدء." },
    ],
    news: [
      { title: "مشروع جديد", text: "أحدث عمل أنجزته مؤخرًا." },
      { title: "مقال", text: "خلاصة تجربة أحببت مشاركتها." },
      { title: "ورشة عمل", text: "ورشة قدّمتها عن مجال عملي." },
    ],
  },
};

export const siteSectionOrder: SiteSectionId[] = ["about", "services", "news", "gallery", "pricing", "testimonials", "contact"];
export const siteButtons: Record<SiteButtonId, string> = {
  start: "ابدأ الآن", contact: "تواصل معنا", whatsapp: "واتساب", call: "اتصل بنا", subscribe: "اشترك",
};
export const siteButtonOrder: SiteButtonId[] = ["start", "contact", "whatsapp", "call", "subscribe"];
export const siteColors: Array<{ name: string; value: string }> = [
  { name: "أزرق", value: "#2563eb" }, { name: "أخضر", value: "#059669" }, { name: "أحمر", value: "#dc2626" },
  { name: "ذهبي", value: "#c9982a" }, { name: "بنفسجي", value: "#7c3aed" }, { name: "برتقالي", value: "#ea580c" },
  { name: "وردي", value: "#db2777" }, { name: "أسود", value: "#111827" },
];
export const DEFAULT_SITE_TITLE = "اسم موقعك";
const DEFAULT_COLOR = "#2563eb";

export const defaultSiteOptions: SiteBuilderOptions = {
  kind: "company", color: DEFAULT_COLOR, dark: false,
  sections: ["about", "services", "contact"], buttons: ["start", "contact"], buttonShape: "rounded",
  title: "", tagline: "", phone: "", logo: "",
};

export function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

export function safeSiteColor(value: string): string {
  return /^#[\da-f]{6}$/i.test(value) ? value.toLowerCase() : DEFAULT_COLOR;
}

/** Only small bitmap images produced by the page's own resizer may be embedded as a logo. */
export function safeSiteLogo(value: string): string {
  return /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value) && value.length <= 400_000 ? value : "";
}

function textOn(color: string): string {
  const n = parseInt(color.slice(1), 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.62 ? "#111111" : "#ffffff";
}

function cards(items: Card[]): string {
  return items.map((c) => `        <article class="card"><h3>${escapeHtml(c.title)}</h3><p>${escapeHtml(c.text)}</p></article>`).join("\n");
}

function buttonHref(id: SiteButtonId, sections: SiteSectionId[], phone: string): string {
  const contact = sections.includes("contact") ? "#contact" : "#footer";
  if (id === "whatsapp") return `https://wa.me/${phone}`;
  if (id === "call") return phone ? `tel:+${phone}` : contact;
  if (id === "start") return sections[0] ? `#${sections[0]}` : contact;
  return contact;
}

function sectionHtml(id: SiteSectionId, content: KindContent, title: string): string {
  const heading = escapeHtml(content.titles[id]);
  const open = `    <section id="${id}">\n      <h2>${heading}</h2>`;
  const close = "\n    </section>";
  if (id === "about") return `${open}\n      <p class="lead">${escapeHtml(content.about)}</p>${close}`;
  if (id === "services") return `${open}\n      <div class="grid">\n${cards(content.services)}\n      </div>${close}`;
  if (id === "news") return `${open}\n      <div class="grid">\n${cards(content.news)}\n      </div>${close}`;
  if (id === "gallery") return `${open}\n      <div class="gallery">\n${[1, 2, 3, 4, 5, 6].map((n) => `        <div class="tile t${n}" role="img" aria-label="صورة ${n}"></div>`).join("\n")}\n      </div>${close}`;
  if (id === "pricing") return `${open}\n      <div class="grid">\n${[["الأساسية", "99"], ["المتقدمة", "199"], ["الاحترافية", "399"]].map(([name, price]) => `        <article class="card plan"><h3>${name}</h3><p class="price">${price} <small>ريال</small></p><p>اكتب هنا مميزات هذه الباقة.</p></article>`).join("\n")}\n      </div>${close}`;
  if (id === "testimonials") return `${open}\n      <div class="grid">\n${[["خدمة ممتازة وتعامل راقٍ.", "محمد"], ["تجربة سهلة وسريعة، أنصح بها.", "سارة"], ["جودة عالية والتزام بالمواعيد.", "خالد"]].map(([quote, name]) => `        <blockquote class="card"><p>«${quote}»</p><footer>— ${name}</footer></blockquote>`).join("\n")}\n      </div>${close}`;
  return `${open}\n      <form class="contact" action="#contact">\n        <input type="text" name="name" placeholder="الاسم" aria-label="الاسم">\n        <input type="email" name="email" placeholder="البريد الإلكتروني" aria-label="البريد الإلكتروني">\n        <textarea name="message" rows="4" placeholder="رسالتك" aria-label="رسالتك"></textarea>\n        <button type="submit" class="btn">إرسال إلى ${title}</button>\n      </form>${close}`;
}

/** Builds one self-contained RTL HTML page from the visitor's choices. */
export function buildSiteHtml(input: SiteBuilderOptions): string {
  const content = siteKinds[input.kind] ?? siteKinds.company;
  const color = safeSiteColor(input.color);
  const logo = safeSiteLogo(input.logo);
  const rawTitle = input.title.trim().slice(0, 60) || DEFAULT_SITE_TITLE;
  const title = escapeHtml(rawTitle);
  const tagline = escapeHtml(input.tagline.trim().slice(0, 140) || content.tagline);
  const phone = input.phone.replace(/\D/g, "").slice(0, 15);
  const sections = siteSectionOrder.filter((id) => input.sections.includes(id));
  const buttons = siteButtonOrder.filter((id) => input.buttons.includes(id));
  const radius = input.buttonShape === "pill" ? "999px" : input.buttonShape === "square" ? "0" : "12px";
  const theme = input.dark
    ? "--bg:#0e1116;--fg:#f3f4f6;--card:#171b22;--muted:#9aa3b2;--line:#2a303a;"
    : "--bg:#ffffff;--fg:#14171c;--card:#f5f6f8;--muted:#5d6675;--line:#e3e6ea;";
  const mark = logo
    ? `<img src="${logo}" alt="شعار ${title}" width="40" height="40">`
    : `<span class="mark" aria-hidden="true">${escapeHtml([...rawTitle][0] ?? "م")}</span>`;
  const nav = sections.map((id) => `        <a href="#${id}">${escapeHtml(content.titles[id])}</a>`).join("\n");
  const heroButtons = buttons.map((id, i) => `        <a class="btn${i === 0 ? "" : " ghost"}" href="${buttonHref(id, sections, phone)}">${siteButtons[id]}</a>`).join("\n");

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${tagline}">
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;700;900&display=swap">
  <style>
    :root { --c:${color}; --on:${textOn(color)}; ${theme} --r:${radius}; }
    * { box-sizing: border-box; margin: 0; }
    html { scroll-behavior: smooth; }
    body { font-family: "Tajawal", system-ui, sans-serif; background: var(--bg); color: var(--fg); line-height: 1.8; }
    a { color: inherit; text-decoration: none; }
    header { position: sticky; top: 0; z-index: 5; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 20px; padding: 14px 6vw; background: var(--bg); border-bottom: 1px solid var(--line); }
    .brand { display: flex; align-items: center; gap: 10px; font-weight: 900; font-size: 20px; }
    .brand img { width: 40px; height: 40px; object-fit: contain; border-radius: 10px; }
    .mark { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 10px; background: var(--c); color: var(--on); }
    nav { display: flex; gap: 18px; overflow-x: auto; font-size: 15px; color: var(--muted); white-space: nowrap; }
    nav a:hover { color: var(--c); }
    .hero { padding: 90px 6vw; text-align: center; background: linear-gradient(160deg, color-mix(in srgb, var(--c) 16%, var(--bg)), var(--bg) 70%); }
    .hero h1 { font-size: clamp(32px, 6vw, 60px); font-weight: 900; line-height: 1.3; }
    .hero p { max-width: 620px; margin: 16px auto 0; font-size: 18px; color: var(--muted); }
    .actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; margin-top: 30px; }
    .btn { display: inline-block; padding: 13px 26px; border: 2px solid var(--c); border-radius: var(--r); background: var(--c); color: var(--on); font: inherit; font-weight: 700; cursor: pointer; }
    .btn.ghost { background: transparent; color: var(--fg); }
    section { padding: 70px 6vw; border-top: 1px solid var(--line); }
    section h2 { font-size: clamp(24px, 4vw, 34px); font-weight: 900; text-align: center; margin-bottom: 30px; }
    section h2::after { content: ""; display: block; width: 56px; height: 4px; margin: 10px auto 0; border-radius: 4px; background: var(--c); }
    .lead { max-width: 720px; margin: 0 auto; text-align: center; font-size: 18px; color: var(--muted); }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 18px; max-width: 1080px; margin: 0 auto; }
    .card { padding: 24px; border: 1px solid var(--line); border-radius: 16px; background: var(--card); }
    .card h3 { margin-bottom: 8px; color: var(--c); font-size: 19px; }
    .card p, .card footer { color: var(--muted); }
    .plan { text-align: center; }
    .price { font-size: 34px; font-weight: 900; color: var(--fg) !important; }
    .price small { font-size: 15px; font-weight: 400; }
    .gallery { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; max-width: 1080px; margin: 0 auto; }
    .tile { aspect-ratio: 4 / 3; border-radius: 14px; background: linear-gradient(135deg, var(--c), color-mix(in srgb, var(--c) 35%, var(--card))); }
    .t2, .t5 { background: linear-gradient(225deg, var(--c), var(--card)); }
    .t3, .t4 { background: linear-gradient(45deg, color-mix(in srgb, var(--c) 60%, #000), var(--c)); }
    .contact { display: grid; gap: 12px; max-width: 520px; margin: 0 auto; }
    .contact input, .contact textarea { width: 100%; padding: 13px 14px; border: 1px solid var(--line); border-radius: 12px; background: var(--card); color: var(--fg); font: inherit; }
    footer.site { padding: 26px 6vw; border-top: 1px solid var(--line); text-align: center; color: var(--muted); font-size: 14px; }
  </style>
</head>
<body>
  <header>
    <a class="brand" href="#top">${mark}<span>${title}</span></a>
    <nav aria-label="أقسام الموقع">
${nav}
    </nav>
  </header>
  <main id="top">
    <div class="hero">
      <h1>${title}</h1>
      <p>${tagline}</p>
      <div class="actions">
${heroButtons}
      </div>
    </div>
${sections.map((id) => sectionHtml(id, content, title)).join("\n")}
  </main>
  <footer class="site" id="footer">جميع الحقوق محفوظة © ${title}</footer>
</body>
</html>
`;
}
