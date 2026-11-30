import { describe, expect, it } from "vitest";
import {
  BTH_LABEL_MAX_LENGTH,
  DEFAULT_BTH_BUTTON_LABELS,
  hasCustomBthButtonLabels,
  normalizeBthButtonLabels,
} from "./bth-labels";

describe("bth button labels", () => {
  it("returns defaults when stored data is missing or invalid", () => {
    expect(normalizeBthButtonLabels(null)).toEqual(DEFAULT_BTH_BUTTON_LABELS);
    expect(normalizeBthButtonLabels(undefined)).toEqual(DEFAULT_BTH_BUTTON_LABELS);
    expect(normalizeBthButtonLabels("invalid")).toEqual(DEFAULT_BTH_BUTTON_LABELS);
    expect(hasCustomBthButtonLabels(normalizeBthButtonLabels(null))).toBe(false);
  });

  it("applies custom labels, trims whitespace, and falls back for blank values", () => {
    const labels = normalizeBthButtonLabels({
      startBroadcast: "  تشغيل   المعاينة  ",
      startAudience: "   ",
      copyLink: 123,
      playStream: "ابدأ المشاهدة\nالآن",
    });

    expect(labels.startBroadcast).toBe("تشغيل المعاينة");
    expect(labels.startAudience).toBe(DEFAULT_BTH_BUTTON_LABELS.startAudience);
    expect(labels.copyLink).toBe(DEFAULT_BTH_BUTTON_LABELS.copyLink);
    expect(labels.playStream).toBe("ابدأ المشاهدة الآن");
    expect(hasCustomBthButtonLabels(labels)).toBe(true);
  });

  it("caps long button labels to BTH_LABEL_MAX_LENGTH characters", () => {
    const longText = "أ".repeat(60);
    const labels = normalizeBthButtonLabels({ controlPanel: longText });
    expect(labels.controlPanel.length).toBe(BTH_LABEL_MAX_LENGTH);
  });

  it("names the camera button after the rear camera and upgrades the old front-camera wording", () => {
    expect(DEFAULT_BTH_BUTTON_LABELS.cameraSource).toBe("الكاميرا الخلفية");
    expect(normalizeBthButtonLabels(null).cameraSource).toBe("الكاميرا الخلفية");
    expect(normalizeBthButtonLabels({ cameraSource: "الكاميرا" }).cameraSource).toBe("الكاميرا الخلفية");
    expect(normalizeBthButtonLabels({ cameraSource: "بث الجوال" }).cameraSource).toBe("بث الجوال");
  });
});
