// Screen sharing is opt-in and never falls back to camera capture.
export async function requestShareScreen(request: ((options: DisplayMediaStreamOptions) => Promise<MediaStream>) | undefined): Promise<MediaStream> {
  if (!request) throw new Error("هذا المتصفح لا يدعم مشاركة الشاشة. جرّب Chrome أو Edge على الكمبيوتر؛ يمكنك مشاهدة المشاركة من الجوال.");
  try { return await request({ video: true, audio: false }); }
  catch (error) {
    if (typeof error === "object" && error !== null && "name" in error && error.name === "NotAllowedError") throw new Error("لم تسمح بمشاركة الشاشة أو ألغيت الاختيار. اضغط البدء واختر الشاشة التي تريد مشاركتها.");
    throw new Error("تعذّرت مشاركة الشاشة. افتح الصفحة في نافذة مستقلة وحاول مجددًا.");
  }
}
export async function replaceShareScreen(sender: Pick<RTCRtpSender, "replaceTrack">, stream: MediaStream): Promise<void> {
  const track = stream.getVideoTracks()[0];
  if (!track) { stream.getTracks().forEach((t) => t.stop()); throw new Error("لم يتم اختيار شاشة للمشاركة."); }
  try { await sender.replaceTrack(track); }
  catch (error) { stream.getTracks().forEach((t) => t.stop()); throw error; }
}
