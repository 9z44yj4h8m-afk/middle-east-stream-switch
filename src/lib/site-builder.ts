// Free, fully local website generator for /html: every page is assembled from the visitor's choices, with no AI call.
export type SiteKind = "company" | "sports" | "news" | "store" | "restaurant" | "personal" | "live" | "social";
export type SiteSectionId = "about" | "live" | "services" | "features" | "news" | "schedule" | "stats" | "gallery" | "pricing" | "team" | "testimonials" | "faq" | "social" | "contact";
export type SiteSectionRef = SiteSectionId | `custom-${string}`;
export type SiteButtonId = "start" | "contact" | "whatsapp" | "call" | "subscribe";
export type SiteButtonShape = "rounded" | "pill" | "square";
export type SiteHeaderStyle = "classic" | "center" | "color";
export type SiteBannerStyle = "gradient" | "solid" | "image" | "split";
export type SiteBannerSize = "small" | "medium" | "full";
export type SiteShape = "none" | "wave" | "circles" | "dots" | "grid" | "diagonal";
export type SiteCardStyle = "soft" | "shadow" | "outline" | "accent";
export type SiteFont = "Tajawal" | "Cairo" | "Almarai" | "Changa";
export type SiteExtraId = "announce" | "ticker" | "liveBadge" | "toTop" | "floatWhatsapp" | "footerNav";
export type SiteSocialId = "x" | "instagram" | "snapchat" | "tiktok" | "youtube" | "telegram" | "facebook" | "twitch" | "kick";

export interface SiteCustomSection { id: string; title: string; text: string }
export interface SiteCustomButton { label: string; url: string }

export interface SiteBuilderOptions {
  kind: SiteKind;
  color: string;
  dark: boolean;
  /** Output order of the page sections; custom sections are referenced by their id. */
  sections: SiteSectionRef[];
  buttons: SiteButtonId[];
  buttonShape: SiteButtonShape;
  title: string;
  tagline: string;
  phone: string;
  logo: string;
  headerStyle: SiteHeaderStyle;
  headerSticky: boolean;
  headerNav: boolean;
  headerCta: boolean;
  bannerStyle: SiteBannerStyle;
  bannerSize: SiteBannerSize;
  bannerCenter: boolean;
  bannerImage: string;
  shape: SiteShape;
  cardStyle: SiteCardStyle;
  font: SiteFont;
  customButtons: SiteCustomButton[];
  customSections: SiteCustomSection[];
  sectionTitles: Partial<Record<SiteSectionId, string>>;
  aboutText: string;
  liveUrl: string;
  socials: Partial<Record<SiteSocialId, string>>;
  extras: SiteExtraId[];
  announce: string;
}

interface Card { title: string; text: string }
interface KindContent {
  label: string;
  icon: string;
  tagline: string;
  about: string;
  titles: Record<SiteSectionId, string>;
  defaults?: SiteSectionId[];
  services: [Card, Card, Card];
  news: [Card, Card, Card];
}

const baseTitles: Record<SiteSectionId, string> = {
  about: "من نحن", live: "البث المباشر", services: "خدماتنا", features: "مميزاتنا", news: "آخر الأخبار", schedule: "جدول المواعيد",
  stats: "أرقامنا", gallery: "معرض الصور", pricing: "الباقات والأسعار", team: "فريق العمل", testimonials: "آراء العملاء",
  faq: "الأسئلة الشائعة", social: "حساباتنا في مواقع التواصل", contact: "تواصل معنا",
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
  live: {
    label: "بث مباشر", icon: "📡", tagline: "شاهد البث المباشر لحظة بلحظة وبجودة عالية",
    about: "موقع بث مباشر ينقل الفعاليات والبرامج أولًا بأول، مع جدول واضح للمواعيد وطرق سهلة للمتابعة.",
    titles: { ...baseTitles, services: "أقسام البث", news: "آخر البثوث", gallery: "لقطات من البث", pricing: "باقات المشاهدة", testimonials: "آراء المشاهدين", schedule: "جدول البث" },
    defaults: ["live", "schedule", "services", "social", "contact"],
    services: [
      { title: "بث الفعاليات", text: "تغطية مباشرة للفعاليات والمناسبات." },
      { title: "بث الألعاب", text: "جلسات لعب مباشرة مع التفاعل مع المتابعين." },
      { title: "لقاءات مباشرة", text: "حوارات وضيوف على الهواء." },
    ],
    news: [
      { title: "بث الليلة", text: "موعدنا الليلة مع بث جديد على الهواء." },
      { title: "إعادة آخر بث", text: "شاهد تسجيل البث السابق كاملًا." },
      { title: "ضيف الأسبوع", text: "لقاء مباشر مع ضيف مميز هذا الأسبوع." },
    ],
  },
  social: {
    label: "تواصل اجتماعي", icon: "💬", tagline: "تابعنا وتواصل معنا على كل المنصات",
    about: "صفحة تجمع كل حساباتنا في مواقع التواصل في مكان واحد، لتتابع جديدنا وتتواصل معنا بسهولة.",
    titles: { ...baseTitles, services: "ماذا ننشر", news: "آخر المنشورات", gallery: "صور من حساباتنا", testimonials: "آراء المتابعين", pricing: "باقات الإعلان" },
    defaults: ["about", "social", "news", "contact"],
    services: [
      { title: "محتوى يومي", text: "منشورات جديدة كل يوم على حساباتنا." },
      { title: "بث وقصص", text: "قصص يومية وبث مباشر مع المتابعين." },
      { title: "مسابقات", text: "مسابقات وجوائز لمتابعينا." },
    ],
    news: [
      { title: "منشور جديد", text: "شاهد أحدث ما نشرناه اليوم." },
      { title: "وصلنا لمتابعين جدد", text: "شكرًا لكل من انضم إلينا." },
      { title: "مسابقة الأسبوع", text: "شارك واربح معنا هذا الأسبوع." },
    ],
  },
};

export const siteSectionOrder: SiteSectionId[] = ["about", "live", "services", "features", "news", "schedule", "stats", "gallery", "pricing", "team", "testimonials", "faq", "social", "contact"];
export const siteButtons: Record<SiteButtonId, string> = {
  start: "ابدأ الآن", contact: "تواصل معنا", whatsapp: "واتساب", call: "اتصل بنا", subscribe: "اشترك",
};
export const siteButtonOrder: SiteButtonId[] = ["start", "contact", "whatsapp", "call", "subscribe"];
export const siteColors: Array<{ name: string; value: string }> = [
  { name: "أزرق", value: "#2563eb" }, { name: "أخضر", value: "#059669" }, { name: "أحمر", value: "#dc2626" },
  { name: "ذهبي", value: "#c9982a" }, { name: "بنفسجي", value: "#7c3aed" }, { name: "برتقالي", value: "#ea580c" },
  { name: "وردي", value: "#db2777" }, { name: "أسود", value: "#111827" },
];
export const siteSocials: Record<SiteSocialId, { label: string; base: string }> = {
  x: { label: "إكس", base: "https://x.com/" },
  instagram: { label: "انستقرام", base: "https://instagram.com/" },
  snapchat: { label: "سناب شات", base: "https://snapchat.com/add/" },
  tiktok: { label: "تيك توك", base: "https://tiktok.com/@" },
  youtube: { label: "يوتيوب", base: "https://youtube.com/@" },
  telegram: { label: "تيليجرام", base: "https://t.me/" },
  facebook: { label: "فيسبوك", base: "https://facebook.com/" },
  twitch: { label: "تويتش", base: "https://twitch.tv/" },
  kick: { label: "كيك", base: "https://kick.com/" },
};
export const siteSocialOrder = Object.keys(siteSocials) as SiteSocialId[];
export const siteExtras: Record<SiteExtraId, string> = {
  announce: "شريط إعلان أعلى الموقع", ticker: "شريط أخبار متحرك", liveBadge: "شارة «مباشر» في البنر",
  toTop: "زر العودة للأعلى", floatWhatsapp: "زر واتساب عائم", footerNav: "روابط الأقسام في أسفل الموقع",
};
export const siteExtraOrder = Object.keys(siteExtras) as SiteExtraId[];
export const siteFonts: SiteFont[] = ["Tajawal", "Cairo", "Almarai", "Changa"];
export const DEFAULT_SITE_TITLE = "اسم موقعك";
export const MAX_CUSTOM_ITEMS = 12;
const DEFAULT_COLOR = "#2563eb";

export const defaultSiteOptions: SiteBuilderOptions = {
  kind: "company", color: DEFAULT_COLOR, dark: false,
  sections: ["about", "services", "contact"], buttons: ["start", "contact"], buttonShape: "rounded",
  title: "", tagline: "", phone: "", logo: "",
  headerStyle: "classic", headerSticky: true, headerNav: true, headerCta: false,
  bannerStyle: "gradient", bannerSize: "medium", bannerCenter: true, bannerImage: "",
  shape: "none", cardStyle: "soft", font: "Tajawal",
  customButtons: [], customSections: [], sectionTitles: {}, aboutText: "",
  liveUrl: "", socials: {}, extras: [], announce: "",
};

export function isSiteSection(value: string): value is SiteSectionId {
  return Object.prototype.hasOwnProperty.call(baseTitles, value);
}

/** Ready-made sections in their natural order, then the visitor's own sections, with contact kept last. */
export function sortSiteSections(list: SiteSectionRef[]): SiteSectionRef[] {
  const builtIn = siteSectionOrder.filter((id) => id !== "contact" && list.includes(id));
  const custom = list.filter((ref) => !isSiteSection(ref));
  return [...builtIn, ...custom, ...(list.includes("contact") ? (["contact"] as SiteSectionRef[]) : [])];
}

export function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

export function safeSiteColor(value: string): string {
  return /^#[\da-f]{6}$/i.test(value) ? value.toLowerCase() : DEFAULT_COLOR;
}

function safeImage(value: string, limit: number): string {
  return /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value) && value.length <= limit ? value : "";
}

/** Only small bitmap images produced by the page's own resizer may be embedded as a logo. */
export function safeSiteLogo(value: string): string {
  return safeImage(value, 400_000);
}

/** Links typed by the visitor: web, mail, phone and in-page anchors only. */
export function safeSiteLink(value: string): string {
  const text = value.trim();
  if (/^#[\w-]*$/.test(text)) return text;
  try {
    const url = new URL(text);
    return ["https:", "http:", "mailto:", "tel:"].includes(url.protocol) ? url.href : "#";
  } catch {
    return "#";
  }
}

/** Accepts a full https link or just the account name. */
export function siteSocialHref(id: SiteSocialId, value: string): string {
  const text = value.trim();
  if (!text) return "";
  if (/^https?:\/\//i.test(text)) {
    try {
      const url = new URL(text);
      return url.protocol === "https:" ? url.href : "";
    } catch {
      return "";
    }
  }
  const handle = text.replace(/^@/, "");
  return /^[\w.-]{1,60}$/.test(handle) ? `${siteSocials[id].base}${handle}` : "";
}

export type SiteLive =
  | { type: "youtube"; id: string }
  | { type: "kick"; channel: string }
  | { type: "link"; url: string };

/** YouTube videos and Kick channels play inside the page; any other https link opens from a button. */
export function parseSiteLive(value: string): SiteLive | null {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const host = url.hostname.replace(/^(www|m)\./, "");
  const parts = url.pathname.split("/").filter(Boolean);
  if (host === "youtube.com" || host === "youtu.be") {
    const first = parts[0] ?? "";
    const id = host === "youtu.be" ? first : url.searchParams.get("v") ?? (["live", "embed", "shorts"].includes(first) ? parts[1] ?? "" : "");
    if (/^[\w-]{11}$/.test(id)) return { type: "youtube", id };
  }
  if (host === "kick.com" && parts.length === 1 && /^[\w-]{1,40}$/.test(parts[0] ?? "")) return { type: "kick", channel: parts[0] ?? "" };
  return { type: "link", url: url.href };
}

function textOn(color: string): string {
  const n = parseInt(color.slice(1), 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.62 ? "#111111" : "#ffffff";
}

function str(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function cards(items: Card[]): string {
  return items.map((c) => `        <article class="card"><h3>${escapeHtml(c.title)}</h3><p>${escapeHtml(c.text)}</p></article>`).join("\n");
}

interface Ctx {
  content: KindContent;
  title: string;
  about: string;
  contactHref: string;
  live: SiteLive | null;
  socials: Array<{ label: string; href: string }>;
  preview: boolean;
}

function liveHtml(ctx: Ctx): string {
  const live = ctx.live;
  if (!live) return `      <div class="player empty"><p>ضع رابط بثك المباشر هنا</p></div>`;
  if (live.type === "link") return `      <p class="center"><a class="btn" href="${escapeHtml(live.url)}" target="_blank" rel="noopener">▶ شاهد البث المباشر</a></p>`;
  if (ctx.preview) {
    const thumb = live.type === "youtube" ? ` style="background-image:url(https://i.ytimg.com/vi/${live.id}/hqdefault.jpg)"` : "";
    return `      <div class="player empty"${thumb}><p>▶ ${live.type === "youtube" ? "بث يوتيوب" : "بث كيك"} — يشتغل المشغّل بعد وضع الكود في موقعك</p></div>`;
  }
  const src = live.type === "youtube" ? `https://www.youtube.com/embed/${live.id}` : `https://player.kick.com/${live.channel}`;
  return `      <div class="player"><iframe src="${src}" title="البث المباشر" loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`;
}

function builtInBody(id: SiteSectionId, ctx: Ctx): string {
  const c = ctx.content;
  switch (id) {
    case "about": return `      <p class="lead">${escapeHtml(ctx.about)}</p>`;
    case "live": return liveHtml(ctx);
    case "services": return `      <div class="grid">\n${cards(c.services)}\n      </div>`;
    case "news": return `      <div class="grid">\n${cards(c.news)}\n      </div>`;
    case "features": return `      <div class="grid">\n${[["⚡", "سرعة", "تجربة سريعة وسهلة من أول زيارة."], ["🛡️", "ثقة", "نلتزم بما نعد به دائمًا."], ["🎯", "جودة", "نهتم بأدق التفاصيل."]].map(([icon, name, text]) => `        <article class="card feature"><span class="icon" aria-hidden="true">${icon}</span><h3>${name}</h3><p>${text}</p></article>`).join("\n")}\n      </div>`;
    case "schedule": return `      <div class="table"><table>\n        <thead><tr><th>اليوم</th><th>الوقت</th><th>العنوان</th></tr></thead>\n        <tbody>\n${[["السبت", "8:00 م"], ["الاثنين", "9:00 م"], ["الخميس", "10:00 م"]].map(([day, time]) => `          <tr><td>${day}</td><td>${time}</td><td>اكتب العنوان هنا</td></tr>`).join("\n")}\n        </tbody>\n      </table></div>`;
    case "stats": return `      <div class="stats">\n${[["+500", "عميل"], ["+120", "مشروع"], ["10", "سنوات خبرة"], ["24/7", "دعم مستمر"]].map(([num, label]) => `        <div class="stat"><strong>${num}</strong><span>${label}</span></div>`).join("\n")}\n      </div>`;
    case "gallery": return `      <div class="gallery">\n${[1, 2, 3, 4, 5, 6].map((n) => `        <div class="tile t${n}" role="img" aria-label="صورة ${n}"></div>`).join("\n")}\n      </div>`;
    case "pricing": return `      <div class="grid">\n${[["الأساسية", "99"], ["المتقدمة", "199"], ["الاحترافية", "399"]].map(([name, price]) => `        <article class="card plan"><h3>${name}</h3><p class="price">${price} <small>ريال</small></p><p>اكتب هنا مميزات هذه الباقة.</p></article>`).join("\n")}\n      </div>`;
    case "team": return `      <div class="grid">\n${[["أحمد", "المدير"], ["نورة", "التصميم"], ["فهد", "الدعم"]].map(([name, role]) => `        <article class="card member"><span class="avatar" aria-hidden="true">${[...(name ?? "")][0] ?? ""}</span><h3>${name}</h3><p>${role}</p></article>`).join("\n")}\n      </div>`;
    case "testimonials": return `      <div class="grid">\n${[["خدمة ممتازة وتعامل راقٍ.", "محمد"], ["تجربة سهلة وسريعة، أنصح بها.", "سارة"], ["جودة عالية والتزام بالمواعيد.", "خالد"]].map(([quote, name]) => `        <blockquote class="card"><p>«${quote}»</p><footer>— ${name}</footer></blockquote>`).join("\n")}\n      </div>`;
    case "faq": return `      <div class="faq">\n${[["كيف أبدأ؟", "تواصل معنا وسنرشدك خطوة بخطوة."], ["ما طرق الدفع؟", "اكتب هنا طرق الدفع المتاحة."], ["هل يوجد دعم؟", "نعم، فريقنا جاهز للرد على استفساراتك."]].map(([q, a]) => `        <details><summary>${q}</summary><p>${a}</p></details>`).join("\n")}\n      </div>`;
    case "social": return ctx.socials.length
      ? `      <div class="socials big">\n${ctx.socials.map((s) => `        <a href="${escapeHtml(s.href)}" target="_blank" rel="noopener">${s.label}</a>`).join("\n")}\n      </div>`
      : `      <p class="lead">أضف روابط حساباتك في مواقع التواصل هنا.</p>`;
    case "contact": return `      <form class="contact" action="#contact">\n        <input type="text" name="name" placeholder="الاسم" aria-label="الاسم">\n        <input type="email" name="email" placeholder="البريد الإلكتروني" aria-label="البريد الإلكتروني">\n        <textarea name="message" rows="4" placeholder="رسالتك" aria-label="رسالتك"></textarea>\n        <button type="submit" class="btn">إرسال إلى ${ctx.title}</button>\n      </form>`;
  }
}

function buttonHref(id: SiteButtonId, firstId: string, contact: string, phone: string): string {
  if (id === "whatsapp") return `https://wa.me/${phone}`;
  if (id === "call") return phone ? `tel:+${phone}` : contact;
  if (id === "start") return firstId ? `#${firstId}` : contact;
  return contact;
}

const bannerCss: Record<SiteBannerStyle, string> = {
  gradient: `.hero { background: linear-gradient(160deg, color-mix(in srgb, var(--c) 16%, var(--bg)), var(--bg) 70%); }`,
  solid: `.hero { --d: var(--on); background: var(--c); color: var(--on); }
    .hero p { color: inherit; opacity: .85; }
    .hero .btn { border-color: var(--on); background: var(--on); color: var(--c); }
    .hero .btn.ghost { background: transparent; color: var(--on); }`,
  image: `.hero { --d: #ffffff; background: linear-gradient(135deg, color-mix(in srgb, var(--c) 70%, #000), #000) center / cover; color: #ffffff; }
    .hero p { color: #e5e7eb; }
    .hero .btn.ghost { border-color: #ffffff; color: #ffffff; }`,
  split: `.hero { background: var(--card); }
    .hero-in { display: grid; gap: 34px; align-items: center; }
    .hero-art { aspect-ratio: 4 / 3; border-radius: 60% 40% 55% 45% / 45% 55% 45% 55%; background: linear-gradient(135deg, var(--c), color-mix(in srgb, var(--c) 35%, var(--bg))); }
    @media (min-width: 760px) { .hero-in { grid-template-columns: 1.1fr .9fr; } }`,
};

const shapeCss: Record<SiteShape, string> = {
  none: "",
  wave: `.wave { position: absolute; inset-inline: 0; bottom: -1px; width: 100%; height: 60px; color: var(--bg); }`,
  circles: `.deco::before, .deco::after { content: ""; position: absolute; border-radius: 50%; background: var(--d); opacity: .16; }
    .deco::before { width: 320px; height: 320px; top: -110px; inset-inline-start: -90px; }
    .deco::after { width: 220px; height: 220px; bottom: -80px; inset-inline-end: -50px; }`,
  dots: `.deco { position: absolute; inset: 0; opacity: .35; background-image: radial-gradient(var(--d) 1.5px, transparent 1.5px); background-size: 22px 22px; }`,
  grid: `.deco { position: absolute; inset: 0; opacity: .14; background-image: linear-gradient(var(--d) 1px, transparent 1px), linear-gradient(90deg, var(--d) 1px, transparent 1px); background-size: 38px 38px; }`,
  diagonal: `.hero { clip-path: polygon(0 0, 100% 0, 100% 100%, 0 calc(100% - 48px)); padding-bottom: calc(var(--pad) + 48px); }`,
};

const cardCss: Record<SiteCardStyle, string> = {
  soft: `.card { border: 1px solid var(--line); background: var(--card); }`,
  shadow: `.card { background: var(--card); box-shadow: 0 14px 34px -18px color-mix(in srgb, var(--c) 55%, #000); }`,
  outline: `.card { border: 2px solid var(--c); background: transparent; }`,
  accent: `.card { border: 1px solid var(--line); border-top: 5px solid var(--c); background: var(--card); }`,
};

const headerCss: Record<SiteHeaderStyle, string> = {
  classic: `header { justify-content: space-between; background: var(--bg); border-bottom: 1px solid var(--line); }`,
  center: `header { flex-direction: column; justify-content: center; background: var(--bg); border-bottom: 1px solid var(--line); }`,
  color: `header { justify-content: space-between; background: var(--c); color: var(--on); }
    header nav { color: inherit; opacity: .9; }
    header nav a:hover { color: inherit; text-decoration: underline; }
    header .mark, header .btn { border-color: var(--on); background: var(--on); color: var(--c); }`,
};

const pads: Record<SiteBannerSize, string> = { small: "48px", medium: "90px", full: "90px" };

export interface BuildSiteOptions {
  /** The in-page preview cannot run players, so it shows a still frame in their place. */
  preview?: boolean;
}

/** Builds one self-contained RTL HTML page from the visitor's choices. */
export function buildSiteHtml(input: SiteBuilderOptions, build: BuildSiteOptions = {}): string {
  const content = siteKinds[input.kind] ?? siteKinds.company;
  const color = safeSiteColor(input.color);
  const logo = safeSiteLogo(input.logo);
  const rawTitle = str(input.title, 60) || DEFAULT_SITE_TITLE;
  const title = escapeHtml(rawTitle);
  const tagline = escapeHtml(str(input.tagline, 140) || content.tagline);
  const phone = input.phone.replace(/\D/g, "").slice(0, 15);
  const extras = new Set(input.extras);
  const headerStyle = headerCss[input.headerStyle] ? input.headerStyle : "classic";
  const bannerStyle = bannerCss[input.bannerStyle] ? input.bannerStyle : "gradient";
  const bannerSize = pads[input.bannerSize] ? input.bannerSize : "medium";
  const shape = shapeCss[input.shape] === undefined ? "none" : input.shape;
  const cardStyle = cardCss[input.cardStyle] ? input.cardStyle : "soft";
  const font = siteFonts.includes(input.font) ? input.font : "Tajawal";
  const bannerImage = bannerStyle === "image" ? safeImage(input.bannerImage, 900_000) : "";
  const centered = input.bannerCenter && bannerStyle !== "split";

  const custom = new Map(input.customSections.slice(0, MAX_CUSTOM_ITEMS).map((s) => [s.id, s]));
  const seen = new Set<string>();
  const blocks: Array<{ id: string; heading: string; body: string }> = [];
  const refs = input.sections.filter((ref) => (seen.has(ref) ? false : (seen.add(ref), true)));
  const hasContact = refs.includes("contact");
  const socials = siteSocialOrder
    .map((id) => ({ label: siteSocials[id].label, href: siteSocialHref(id, input.socials[id] ?? "") }))
    .filter((s) => s.href);
  const ctx: Ctx = {
    content, title, about: str(input.aboutText, 600) || content.about, contactHref: hasContact ? "#contact" : "#footer",
    live: parseSiteLive(input.liveUrl), socials, preview: build.preview === true,
  };
  refs.forEach((ref, index) => {
    if (isSiteSection(ref)) {
      blocks.push({ id: ref, heading: escapeHtml(str(input.sectionTitles[ref], 60) || content.titles[ref]), body: builtInBody(ref, ctx) });
      return;
    }
    const section = custom.get(ref);
    const heading = section ? str(section.title, 60) : "";
    if (!section || !heading) return;
    const paragraphs = str(section.text, 1200).split(/\n+/).filter(Boolean).map((line) => `      <p class="lead">${escapeHtml(line)}</p>`).join("\n");
    blocks.push({ id: `section-${index + 1}`, heading: escapeHtml(heading), body: paragraphs || `      <p class="lead">اكتب محتوى هذا القسم هنا.</p>` });
  });

  const radius = input.buttonShape === "pill" ? "999px" : input.buttonShape === "square" ? "0" : "12px";
  const theme = input.dark
    ? "--bg:#0e1116;--fg:#f3f4f6;--card:#171b22;--muted:#9aa3b2;--line:#2a303a;"
    : "--bg:#ffffff;--fg:#14171c;--card:#f5f6f8;--muted:#5d6675;--line:#e3e6ea;";
  const mark = logo
    ? `<img src="${logo}" alt="شعار ${title}" width="40" height="40">`
    : `<span class="mark" aria-hidden="true">${escapeHtml([...rawTitle][0] ?? "م")}</span>`;
  const navLinks = blocks.map((b) => `<a href="#${b.id}">${b.heading}</a>`);
  const firstId = blocks[0]?.id ?? "";
  const links = [
    ...siteButtonOrder.filter((id) => input.buttons.includes(id)).map((id) => ({ label: siteButtons[id], href: buttonHref(id, firstId, ctx.contactHref, phone) })),
    ...input.customButtons.slice(0, MAX_CUSTOM_ITEMS)
      .map((b) => ({ label: escapeHtml(str(b.label, 40)), href: escapeHtml(safeSiteLink(typeof b.url === "string" ? b.url : "")) }))
      .filter((b) => b.label),
  ];
  const heroButtons = links.map((b, i) => `          <a class="btn${i === 0 ? "" : " ghost"}" href="${b.href}">${b.label}</a>`).join("\n");
  const cta = input.headerCta && links[0] ? `\n    <a class="btn small" href="${links[0].href}">${links[0].label}</a>` : "";
  const nav = input.headerNav && navLinks.length ? `\n    <nav aria-label="أقسام الموقع">\n${navLinks.map((a) => `      ${a}`).join("\n")}\n    </nav>` : "";
  const announce = extras.has("announce") ? `\n  <div class="announce">${escapeHtml(str(input.announce, 160) || "أهلًا بكم في موقعنا")}</div>` : "";
  const tickerText = content.news.map((n) => escapeHtml(n.title)).join(" &nbsp;•&nbsp; ");
  const ticker = extras.has("ticker")
    ? `\n  <div class="ticker">\n    <input type="checkbox" id="tk" class="tk">\n    <label for="tk">إيقاف / تشغيل</label>\n    <div class="track">${tickerText}</div>\n  </div>` : "";
  const badge = extras.has("liveBadge") ? `\n          <span class="live">● مباشر</span>` : "";
  const floatWa = extras.has("floatWhatsapp") && phone ? `\n  <a class="float wa" href="https://wa.me/${phone}" target="_blank" rel="noopener">واتساب</a>` : "";
  const toTop = extras.has("toTop") ? `\n  <a class="float top" href="#top" aria-label="العودة للأعلى">↑</a>` : "";
  const footerNav = extras.has("footerNav") && navLinks.length ? `\n    <nav aria-label="روابط سريعة">${navLinks.join("")}</nav>` : "";
  const footerSocials = socials.length ? `\n    <div class="socials">${socials.map((s) => `<a href="${escapeHtml(s.href)}" target="_blank" rel="noopener">${s.label}</a>`).join("")}</div>` : "";
  const deco = shape === "wave"
    ? `\n      <svg class="wave" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true"><path fill="currentColor" d="M0 40c240 50 480 50 720 10s480-40 720 10v40H0z"/></svg>`
    : shape === "circles" || shape === "dots" || shape === "grid" ? `\n      <div class="deco" aria-hidden="true"></div>` : "";
  const heroStyle = bannerImage ? ` style="background-image:linear-gradient(rgba(0,0,0,.55),rgba(0,0,0,.55)),url(${bannerImage})"` : "";
  const css = [
    headerCss[headerStyle],
    input.headerSticky ? `header { position: sticky; top: 0; z-index: 5; }` : "",
    bannerCss[bannerStyle],
    bannerSize === "full" ? `.hero { display: grid; align-items: center; min-height: 86vh; }` : "",
    centered ? `.hero-text { text-align: center; }\n    .hero p { margin-inline: auto; }\n    .actions { justify-content: center; }` : "",
    shapeCss[shape],
    cardCss[cardStyle],
    extras.has("announce") ? `.announce { padding: 8px 6vw; background: var(--fg); color: var(--bg); text-align: center; font-size: 14px; font-weight: 700; }` : "",
    extras.has("ticker") ? `.ticker { position: relative; display: flex; align-items: center; overflow: hidden; background: var(--c); color: var(--on); font-weight: 700; }
    .ticker .tk { position: absolute; opacity: 0; }
    .ticker label { position: relative; z-index: 1; flex-shrink: 0; padding: 8px 12px; background: var(--fg); color: var(--bg); font-size: 12px; cursor: pointer; }
    .ticker .tk:focus-visible + label { outline: 2px solid var(--on); outline-offset: -4px; }
    .track { display: inline-block; padding-inline-start: 100%; white-space: nowrap; animation: ticker 22s linear infinite; }
    .tk:checked ~ .track, .ticker:hover .track { animation-play-state: paused; }
    @keyframes ticker { to { transform: translateX(100%); } }
    @media (prefers-reduced-motion: reduce) { .track { padding-inline-start: 12px; animation: none; } }` : "",
    extras.has("liveBadge") ? `.live { display: inline-block; margin-bottom: 14px; padding: 4px 14px; border-radius: 999px; background: #dc2626; color: #ffffff; font-size: 14px; font-weight: 700; }` : "",
    floatWa || toTop ? `.float { position: fixed; bottom: 18px; z-index: 6; display: grid; place-items: center; min-width: 48px; height: 48px; padding: 0 16px; border-radius: 999px; font-weight: 700; box-shadow: 0 8px 22px rgba(0,0,0,.25); }
    .float.wa { inset-inline-end: 18px; background: #25d366; color: #06310f; }
    .float.top { inset-inline-start: 18px; background: var(--c); color: var(--on); }` : "",
  ].filter(Boolean).join("\n    ");

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${tagline}">
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${font}:wght@400;700;800&display=swap">
  <style>
    :root { --c:${color}; --on:${textOn(color)}; ${theme} --r:${radius}; --d:var(--c); --pad:${pads[bannerSize]}; }
    * { box-sizing: border-box; margin: 0; }
    html { scroll-behavior: smooth; }
    body { font-family: "${font}", system-ui, sans-serif; background: var(--bg); color: var(--fg); line-height: 1.8; }
    a { color: inherit; text-decoration: none; }
    header { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 20px; padding: 14px 6vw; }
    .brand { display: flex; align-items: center; gap: 10px; font-weight: 800; font-size: 20px; }
    .brand img { width: 40px; height: 40px; object-fit: contain; border-radius: 10px; }
    .mark { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 10px; background: var(--c); color: var(--on); }
    nav { display: flex; gap: 18px; max-width: 100%; overflow-x: auto; font-size: 15px; color: var(--muted); white-space: nowrap; }
    nav a:hover { color: var(--c); }
    .hero { position: relative; overflow: hidden; padding: var(--pad) 6vw; }
    .hero-in { position: relative; z-index: 1; width: 100%; max-width: 1080px; margin: 0 auto; }
    .hero h1 { font-size: clamp(32px, 6vw, 60px); font-weight: 800; line-height: 1.3; }
    .hero p { max-width: 620px; margin-top: 16px; font-size: 18px; color: var(--muted); }
    .actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 30px; }
    .btn { display: inline-block; padding: 13px 26px; border: 2px solid var(--c); border-radius: var(--r); background: var(--c); color: var(--on); font: inherit; font-weight: 700; cursor: pointer; }
    .btn.ghost { background: transparent; color: var(--fg); }
    .btn.small { padding: 7px 16px; font-size: 14px; }
    section { padding: 70px 6vw; border-top: 1px solid var(--line); }
    section h2 { font-size: clamp(24px, 4vw, 34px); font-weight: 800; text-align: center; margin-bottom: 30px; }
    section h2::after { content: ""; display: block; width: 56px; height: 4px; margin: 10px auto 0; border-radius: 4px; background: var(--c); }
    .lead { max-width: 720px; margin: 0 auto 10px; text-align: center; font-size: 18px; color: var(--muted); }
    .center { text-align: center; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 18px; max-width: 1080px; margin: 0 auto; }
    .card { padding: 24px; border-radius: 16px; }
    .card h3 { margin-bottom: 8px; color: var(--c); font-size: 19px; }
    .card p, .card footer { color: var(--muted); }
    .plan, .member, .feature { text-align: center; }
    .icon { display: block; font-size: 34px; }
    .avatar { display: grid; place-items: center; width: 64px; height: 64px; margin: 0 auto 10px; border-radius: 50%; background: var(--c); color: var(--on); font-size: 26px; font-weight: 800; }
    .price { font-size: 34px; font-weight: 800; color: var(--fg) !important; }
    .price small { font-size: 15px; font-weight: 400; }
    .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 16px; max-width: 900px; margin: 0 auto; text-align: center; }
    .stat strong { display: block; font-size: 38px; font-weight: 800; color: var(--c); }
    .stat span { color: var(--muted); }
    .table { max-width: 820px; margin: 0 auto; overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: 12px 14px; border-bottom: 1px solid var(--line); text-align: start; }
    th { color: var(--c); }
    .faq { display: grid; gap: 10px; max-width: 760px; margin: 0 auto; }
    .faq details { padding: 14px 18px; border: 1px solid var(--line); border-radius: 12px; background: var(--card); }
    .faq summary { font-weight: 700; cursor: pointer; }
    .faq p { margin-top: 8px; color: var(--muted); }
    .player { position: relative; max-width: 960px; margin: 0 auto; aspect-ratio: 16 / 9; overflow: hidden; border-radius: 18px; background: #000 center / cover; }
    .player iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
    .player.empty { display: grid; place-items: center; padding: 16px; color: #ffffff; text-align: center; }
    .player.empty p { padding: 8px 14px; border-radius: 10px; background: rgba(0,0,0,.6); }
    .gallery { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; max-width: 1080px; margin: 0 auto; }
    .tile { aspect-ratio: 4 / 3; border-radius: 14px; background: linear-gradient(135deg, var(--c), color-mix(in srgb, var(--c) 35%, var(--card))); }
    .t2, .t5 { background: linear-gradient(225deg, var(--c), var(--card)); }
    .t3, .t4 { background: linear-gradient(45deg, color-mix(in srgb, var(--c) 60%, #000), var(--c)); }
    .contact { display: grid; gap: 12px; max-width: 520px; margin: 0 auto; }
    .contact input, .contact textarea { width: 100%; padding: 13px 14px; border: 1px solid var(--line); border-radius: 12px; background: var(--card); color: var(--fg); font: inherit; }
    .socials { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; }
    .socials a { padding: 6px 16px; border: 1px solid var(--line); border-radius: 999px; color: var(--fg); font-weight: 700; }
    .socials a:hover { border-color: var(--c); color: var(--c); }
    .socials.big a { padding: 14px 26px; background: var(--card); font-size: 17px; }
    footer.site { display: grid; gap: 14px; justify-items: center; padding: 26px 6vw; border-top: 1px solid var(--line); text-align: center; color: var(--muted); font-size: 14px; }
    ${css}
  </style>
</head>
<body>${announce}
  <header>
    <a class="brand" href="#top">${mark}<span>${title}</span></a>${nav}${cta}
  </header>${ticker}
  <main id="top">
    <div class="hero"${heroStyle}>${deco}
      <div class="hero-in">
        <div class="hero-text">${badge}
          <h1>${title}</h1>
          <p>${tagline}</p>
          <div class="actions">
${heroButtons}
          </div>
        </div>${bannerStyle === "split" ? `\n        <div class="hero-art" aria-hidden="true"></div>` : ""}
      </div>
    </div>
${blocks.map((b) => `    <section id="${b.id}">\n      <h2>${b.heading}</h2>\n${b.body}\n    </section>`).join("\n")}
  </main>
  <footer class="site" id="footer">${footerNav}${footerSocials}
    <p>جميع الحقوق محفوظة © ${title}</p>
  </footer>${floatWa}${toTop}
</body>
</html>
`;
}

/** Restores a design saved on this device, keeping only values of the expected kind. */
export function normalizeSiteOptions(value: unknown): SiteBuilderOptions {
  if (!value || typeof value !== "object") return defaultSiteOptions;
  const raw = value as Record<string, unknown>;
  const base = defaultSiteOptions as unknown as Record<string, unknown>;
  const out: Record<string, unknown> = { ...base };
  for (const key of Object.keys(base)) {
    const next = raw[key];
    const def = base[key];
    if (Array.isArray(def)) {
      if (Array.isArray(next)) out[key] = next;
    } else if (def !== null && typeof def === "object") {
      if (next && typeof next === "object" && !Array.isArray(next)) out[key] = Object.fromEntries(Object.entries(next).filter(([, v]) => typeof v === "string"));
    } else if (typeof next === typeof def) out[key] = next;
  }
  const strings = (list: unknown): string[] => (list as unknown[]).filter((x): x is string => typeof x === "string");
  const record = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object";
  out["sections"] = strings(out["sections"]);
  out["buttons"] = strings(out["buttons"]);
  out["extras"] = strings(out["extras"]);
  out["customButtons"] = (out["customButtons"] as unknown[]).filter(record)
    .map((b) => ({ label: str(b["label"], 40), url: typeof b["url"] === "string" ? b["url"].slice(0, 300) : "" })).slice(0, MAX_CUSTOM_ITEMS);
  out["customSections"] = (out["customSections"] as unknown[]).filter(record)
    .map((s) => ({ id: typeof s["id"] === "string" ? s["id"] : "", title: typeof s["title"] === "string" ? s["title"].slice(0, 60) : "", text: typeof s["text"] === "string" ? s["text"].slice(0, 1200) : "" }))
    .filter((s) => s.id.startsWith("custom-")).slice(0, MAX_CUSTOM_ITEMS);
  if (!Object.prototype.hasOwnProperty.call(siteKinds, out["kind"] as string)) out["kind"] = "company";
  return out as unknown as SiteBuilderOptions;
}
