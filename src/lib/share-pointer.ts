// Laser-pointer messages travel over the same peer channel as the screen status,
// so pointing never opens a second connection and never touches the camera.
export type PointerBox = { left: number; top: number; width: number; height: number };

export type PointerMessage =
  | { kind: "sharing"; sharing: boolean }
  | { kind: "pointer"; x: number; y: number }
  | { kind: "pointer-off" };

export const POINTER_MESSAGE_LIMIT = 200;

export function encodePointerMessage(message: PointerMessage): string {
  return JSON.stringify(message);
}

export function parsePointerMessage(text: string): PointerMessage | null {
  if (text.length > POINTER_MESSAGE_LIMIT) return null;
  let value: unknown;
  try { value = JSON.parse(text); } catch { return null; }
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  const kind = record["kind"];
  if (kind === "sharing") return typeof record["sharing"] === "boolean" ? { kind: "sharing", sharing: record["sharing"] } : null;
  if (kind === "pointer-off") return { kind: "pointer-off" };
  const x = record["x"];
  const y = record["y"];
  if (kind === "pointer" && typeof x === "number" && typeof y === "number"
    && Number.isFinite(x) && Number.isFinite(y)
    && x >= 0 && x <= 1 && y >= 0 && y <= 1) {
    return { kind: "pointer", x, y };
  }
  return null;
}

// The video is letterboxed inside its frame, so the pointer must follow the
// picture itself and not the empty bars around it.
export function videoContentBox(intrinsic: { width: number; height: number }, box: { width: number; height: number }): PointerBox {
  if (!intrinsic.width || !intrinsic.height || !box.width || !box.height) {
    return { left: 0, top: 0, width: box.width, height: box.height };
  }
  const scale = Math.min(box.width / intrinsic.width, box.height / intrinsic.height);
  const width = intrinsic.width * scale;
  const height = intrinsic.height * scale;
  return { left: (box.width - width) / 2, top: (box.height - height) / 2, width, height };
}

export function normalizedPointer(box: PointerBox, clientX: number, clientY: number): { x: number; y: number } | null {
  if (!box.width || !box.height) return null;
  const x = (clientX - box.left) / box.width;
  const y = (clientY - box.top) / box.height;
  if (x < 0 || x > 1 || y < 0 || y > 1) return null;
  return { x, y };
}

export function pointerPixel(box: PointerBox, x: number, y: number): { left: number; top: number } {
  return { left: box.left + x * box.width, top: box.top + y * box.height };
}
