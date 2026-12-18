type SharePipVideo = HTMLVideoElement & {
  webkitPresentationMode?: string;
  webkitSupportsPresentationMode?: (mode: string) => boolean;
  webkitSetPresentationMode?: (mode: string) => void;
};

export async function openSharePip(video: SharePipVideo | null, doc: Document): Promise<boolean> {
  if (!video || video.videoWidth === 0) return false;
  try {
    if (doc.pictureInPictureEnabled && !video.disablePictureInPicture && video.requestPictureInPicture) {
      await video.requestPictureInPicture();
      return true;
    }
    if (video.webkitSupportsPresentationMode?.("picture-in-picture") && video.webkitSetPresentationMode) {
      video.webkitSetPresentationMode("picture-in-picture");
      return true;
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