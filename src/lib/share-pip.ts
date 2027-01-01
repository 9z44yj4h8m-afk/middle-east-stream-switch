type SharePipVideo = HTMLVideoElement & {
  webkitPresentationMode?: string;
  webkitSupportsPresentationMode?: (mode: string) => boolean;
  webkitSetPresentationMode?: (mode: string) => void;
};

export async function openSharePip(video: SharePipVideo | null, doc: Document): Promise<boolean> {
  if (!video || video.videoWidth === 0) return false;
  // Phones often refuse the standard call but accept Safari's own mode, so try both.
  try {
    if (doc.pictureInPictureEnabled && !video.disablePictureInPicture && video.requestPictureInPicture) {
      await video.requestPictureInPicture();
      return true;
    }
  } catch { /* Fall through to the Safari mode, then to the in-page miniature. */ }
  try {
    if (video.webkitSupportsPresentationMode?.("picture-in-picture") && video.webkitSetPresentationMode) {
      video.webkitSetPresentationMode("picture-in-picture");
      // Phones ignore this call outside a tap without throwing, so only the mode itself proves it opened.
      for (let tries = 0; tries < 8 && video.webkitPresentationMode !== "picture-in-picture"; tries++) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      return video.webkitPresentationMode === "picture-in-picture";
    }
  } catch { /* The in-page miniature remains available after rejection. */ }
  return false;
}

export async function closeSharePip(video: SharePipVideo | null, doc: Document) {
  if (!video) return;
  try {
    if (doc.pictureInPictureElement === video) await doc.exitPictureInPicture();
    else if (video.webkitPresentationMode === "picture-in-picture") video.webkitSetPresentationMode?.("inline");
  } catch { /* Restore the page even if the browser refuses to close PiP. */ }
}

export const SHARE_MINI_WIDTHS = [200, 280, 360] as const;

/** Keeps the in-page miniature fully on screen wherever it is dragged or resized. */
export function shareMiniBox(
  position: { x: number; y: number } | null,
  wanted: number,
  viewport: { width: number; height: number },
  margin = 14,
) {
  const width = Math.max(120, Math.min(wanted, viewport.width - margin * 2));
  const height = (width * 9) / 16;
  const maxLeft = Math.max(margin, viewport.width - width - margin);
  const maxTop = Math.max(margin, viewport.height - height - margin);
  const left = Math.min(Math.max(position?.x ?? margin, margin), maxLeft);
  const top = Math.min(Math.max(position?.y ?? maxTop, margin), maxTop);
  return { left, top, width, height };
}
