import { createHash, timingSafeEqual } from "node:crypto";
import dashboardHtml from "./dashboard.html?raw";

export function matchesAleemPin(input: string, expected: string): boolean {
  const cleanInput = input.trim();
  const cleanExpected = expected.trim();
  if (!cleanInput || !cleanExpected) return false;
  const a = createHash("sha256").update(cleanInput, "utf8").digest();
  const b = createHash("sha256").update(cleanExpected, "utf8").digest();
  return timingSafeEqual(a, b);
}

export function getAleemDashboardHtml(): string {
  return dashboardHtml;
}