import { afterEach, describe, expect, it } from "vitest";
import { createLanguageDom, readSiteLanguage } from "./site-language-dom";

const dictionary = { "الرئيسية": "Home", "حفظ": "Save", "الرقم السري": "Passcode", "مشاركة الشاشة": "Screen sharing" };
let controller: ReturnType<typeof createLanguageDom> | undefined;
afterEach(() => { controller?.destroy(); document.body.innerHTML = ""; });
describe("site language", () => {
  it("switches interface labels and direction reversibly", () => {
    document.body.innerHTML = '<main dir="rtl"><h1>مشاركة الشاشة</h1><button>حفظ</button></main>';
    controller = createLanguageDom(document, dictionary);
    controller.setLanguage("en");
    expect(document.querySelector("h1")?.textContent).toBe("Screen sharing");
    expect(document.documentElement.dir).toBe("ltr");
    expect(document.querySelector("main")?.dir).toBe("ltr");
    controller.setLanguage("ar");
    expect(document.querySelector("h1")?.textContent).toBe("مشاركة الشاشة");
    expect(document.documentElement.dir).toBe("rtl");
    expect(document.querySelector("main")?.dir).toBe("rtl");
  });
  it("does not change typed data, messages, select values or video elements", () => {
    document.body.innerHTML = '<input value="حفظ" placeholder="الرقم السري"><p class="mg-body">حفظ</p><div data-no-translate>الرئيسية</div><select><option>الرئيسية</option></select><video></video>';
    const video = document.querySelector("video");
    controller = createLanguageDom(document, dictionary);
    controller.setLanguage("en");
    expect(document.querySelector("input")?.value).toBe("حفظ");
    expect(document.querySelector("input")?.placeholder).toBe("Passcode");
    expect(document.querySelector(".mg-body")?.textContent).toBe("حفظ");
    expect(document.querySelector("[data-no-translate]")?.textContent).toBe("الرئيسية");
    expect(document.querySelector("select")?.value).toBe("الرئيسية");
    expect(document.querySelector("video")).toBe(video);
  });
  it("translates new labels and respects text updated by the application", async () => {
    document.body.innerHTML = '<button>حفظ</button>';
    controller = createLanguageDom(document, dictionary);
    controller.setLanguage("en");
    document.querySelector("button")!.firstChild!.nodeValue = "الرئيسية";
    const label = document.createElement("h2"); label.textContent = "مشاركة الشاشة"; document.body.append(label);
    await Promise.resolve();
    expect(document.querySelector("button")?.textContent).toBe("Home");
    expect(label.textContent).toBe("Screen sharing");
    controller.setLanguage("ar");
    expect(document.querySelector("button")?.textContent).toBe("الرئيسية");
  });
  it("keeps language selection independent of account sessions", () => {
    expect(readSiteLanguage("other=en; almoghani_language=en")).toBe("en");
    expect(readSiteLanguage("almoghani_language=ar; other=en")).toBe("ar");
    expect(readSiteLanguage("")).toBe("ar");
  });
});