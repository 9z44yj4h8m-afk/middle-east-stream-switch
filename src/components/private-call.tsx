import { useEffect, useRef, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Camera, CameraOff, Copy, Maximize2, Minimize2, Mic, MicOff, Phone, PhoneOff, Share2, ShieldCheck, SwitchCamera, Users, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { exchangePrivateCall } from "@/lib/private-call.functions";
import { newCallToken, readCallInvite, type CallInput, type CallSignal, type CallState } from "@/lib/private-call";
import { addBthIceCandidate, flushBthIceCandidates } from "@/lib/bth-ice";
import { CallMediaAccessError, callMediaPolicyAllows, requestCallMedia, type CallMediaIssue } from "@/lib/private-call-media";
import "./private-call.css";

type Session = { id: string; token: string; invite: string; role: "host" | "guest" };
export function PrivateCall() {
  const exchange = useServerFn(exchangePrivateCall);
  const pageHref = useRouterState({ select: (state) => state.location.href });
  const [ready, setReady] = useState(false);
  const [embedded, setEmbedded] = useState(false);
  const [mediaIssue, setMediaIssue] = useState<CallMediaIssue | null>(null);
  const [invitation, setInvitation] = useState<{ id: string; invite: string } | null>(null);
  const [active, setActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [connected, setConnected] = useState(false);
  const [status, setStatus] = useState("أنشئ رابطًا وشاركه مع شخص واحد.");
  const [error, setError] = useState("");
  const [inviteUrl, setInviteUrl] = useState("");
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [audioOnly, setAudioOnly] = useState(false);
  const [copied, setCopied] = useState(false);
  const [soundBlocked, setSoundBlocked] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const localVideo = useRef<HTMLVideoElement>(null);
  const remoteVideo = useRef<HTMLVideoElement>(null);
  const media = useRef<MediaStream | null>(null);
  const peer = useRef<RTCPeerConnection | null>(null);
  const session = useRef<Session | null>(null);
  const pendingIce = useRef<RTCIceCandidateInit[]>([]);
  const cursor = useRef(0);
  const offerStarted = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const generation = useRef(0);
  const facing = useRef<"user" | "environment">("user");
  const connectedRef = useRef(false);
  useEffect(() => { setInvitation(readCallInvite(window.location.hash)); setEmbedded(window.self !== window.top); setReady(true); }, [pageHref]);

  function cleanup() {
    generation.current++;
    setMinimized(false);
    if (typeof document !== "undefined" && document.pictureInPictureElement === remoteVideo.current) void document.exitPictureInPicture().catch(() => {});
    if (timer.current) clearTimeout(timer.current);
    peer.current?.close(); peer.current = null;
    media.current?.getTracks().forEach((track) => track.stop()); media.current = null;
    if (localVideo.current) localVideo.current.srcObject = null;
    if (remoteVideo.current) remoteVideo.current.srcObject = null;
    pendingIce.current = []; offerStarted.current = false; cursor.current = 0;
    session.current = null; connectedRef.current = false;
  }
  useEffect(() => () => {
    const current = session.current;
    cleanup();
    if (current) void exchange({ data: { ...current, action: "end" } }).catch(() => {});
  }, [exchange]);

  async function request(action: CallInput["action"], payload?: CallSignal): Promise<CallState> {
    const current = session.current;
    if (!current) throw new Error("انتهت المكالمة.");
    return exchange({ data: { ...current, action, after: cursor.current, ...(payload ? { payload } : {}) } });
  }
  async function send(payload: CallSignal) { await request("signal", payload); }
  async function processState(state: CallState, run: number) {
    if (generation.current !== run) return;
    if (state.ended) { cleanup(); setActive(false); setConnected(false); setInviteUrl(""); setStatus("أنهى الطرف الآخر المكالمة."); return; }
    const pc = peer.current;
    if (!pc) return;
    for (const signal of state.signals) {
      if (generation.current !== run) return;
      const payload = signal.payload;
      if (payload.type === "ice") await addBthIceCandidate(pc, { candidate: payload.candidate.candidate, sdpMid: payload.candidate.sdpMid ?? null, sdpMLineIndex: payload.candidate.sdpMLineIndex ?? null, ...(payload.candidate.usernameFragment ? { usernameFragment: payload.candidate.usernameFragment } : {}) }, pendingIce.current);
      else if (payload.type === "offer" && session.current?.role === "guest") {
        await pc.setRemoteDescription({ type: "offer", sdp: payload.sdp });
        await flushBthIceCandidates(pc, pendingIce.current);
        const answer = await pc.createAnswer(); await pc.setLocalDescription(answer);
        if (answer.sdp) await send({ type: "answer", sdp: answer.sdp });
      } else if (payload.type === "answer" && session.current?.role === "host" && pc.signalingState === "have-local-offer") {
        await pc.setRemoteDescription({ type: "answer", sdp: payload.sdp });
        await flushBthIceCandidates(pc, pendingIce.current);
      }
    }
    cursor.current = Math.max(cursor.current, state.sequence);
    if (state.joined && session.current?.role === "host" && !offerStarted.current) {
      offerStarted.current = true;
      setStatus("انضم الطرف الآخر؛ جارٍ ربط المكالمة…");
      const offer = await pc.createOffer(); await pc.setLocalDescription(offer);
      if (offer.sdp) await send({ type: "offer", sdp: offer.sdp });
    }
  }
  async function poll(run: number) {
    if (generation.current !== run || !session.current) return;
    try { await processState(await request("poll"), run); }
    catch (e) { if (generation.current === run) setError(e instanceof Error ? e.message : "تعذّر تحديث الاتصال."); }
    if (generation.current === run && session.current) timer.current = setTimeout(() => void poll(run), connectedRef.current ? 5000 : 2000);
  }
  async function start(voiceOnly: boolean) {
    setBusy(true); setError(""); setMediaIssue(null); setCopied(false); setMuted(false); setCameraOff(voiceOnly); setAudioOnly(voiceOnly); setConnected(false); setSoundBlocked(false);
    cleanup(); facing.current = "user"; const run = generation.current;
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection) throw new Error("افتح الصفحة في متصفح حديث واتصال آمن.");
      const stream = await requestCallMedia((constraints) => navigator.mediaDevices.getUserMedia(constraints), voiceOnly, { embedded, allowed: callMediaPolicyAllows(document, voiceOnly) });
      if (generation.current !== run) { stream.getTracks().forEach((t) => t.stop()); return; }
      media.current = stream;
      const current: Session = { id: invitation?.id ?? crypto.randomUUID(), invite: invitation?.invite ?? newCallToken(), token: newCallToken(), role: invitation ? "guest" : "host" };
      session.current = current;
      const initial = await request(invitation ? "join" : "create");
      if (generation.current !== run) return;
      const pc = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" }] });
      peer.current = pc;
      for (const track of stream.getTracks()) pc.addTrack(track, stream);
      // Keep a video sender even for a voice-only participant so the other person's camera can arrive.
      if (voiceOnly) pc.addTransceiver("video", { direction: "recvonly" });
      pc.onicecandidate = (event) => { if (event.candidate && generation.current === run) void send({ type: "ice", candidate: { candidate: event.candidate.candidate, sdpMid: event.candidate.sdpMid, sdpMLineIndex: event.candidate.sdpMLineIndex, usernameFragment: event.candidate.usernameFragment } }).catch((e) => setError(e instanceof Error ? e.message : "تعذّر ربط الاتصال.")); };
      pc.ontrack = (event) => {
        if (generation.current !== run || !remoteVideo.current) return;
        const remote = event.streams[0] ?? new MediaStream([event.track]);
        remoteVideo.current.srcObject = remote;
        void remoteVideo.current.play().catch(() => setSoundBlocked(true));
      };
      pc.onconnectionstatechange = () => {
        if (generation.current !== run) return;
        const live = pc.connectionState === "connected";
        connectedRef.current = live; setConnected(live);
        if (live) { setStatus("المكالمة متصلة"); setError(""); }
        else if (pc.connectionState === "failed") setError("تعذّر ربط الشبكتين. جرّب شبكة أخرى وأنشئ مكالمة جديدة.");
        else if (pc.connectionState === "disconnected") setStatus("انقطع الاتصال؛ نحاول استعادته…");
      };
      setActive(true);
      if (!invitation) setInviteUrl(`${window.location.origin}/call#${current.id}:${current.invite}`);
      setStatus(invitation ? "جارٍ الاتصال بالطرف الأول…" : "بانتظار دخول الشخص الثاني…");
      await processState(initial, run);
      void poll(run);
    } catch (e) {
      const current = session.current;
      if (current) void exchange({ data: { ...current, action: "end" } }).catch(() => {});
      cleanup(); setActive(false); setMediaIssue(e instanceof CallMediaAccessError ? e.issue : null); setError(e instanceof Error ? e.message : "تعذّر بدء المكالمة.");
    } finally { setBusy(false); }
  }
  useEffect(() => { if (active && localVideo.current) { localVideo.current.srcObject = media.current; void localVideo.current.play().catch(() => {}); } }, [active]);
  async function end() {
    const current = session.current;
    cleanup(); setActive(false); setConnected(false); setInviteUrl(""); setStatus("انتهت المكالمة.");
    if (current) try { await exchange({ data: { ...current, action: "end" } }); } catch { setError("أُغلقت الكاميرا؛ تعذّر إبلاغ الطرف الآخر بسبب الشبكة."); }
  }
  useEffect(() => {
    const video = remoteVideo.current;
    if (!active || !video) return;
    const restore = () => setMinimized(false);
    video.addEventListener("leavepictureinpicture", restore);
    return () => video.removeEventListener("leavepictureinpicture", restore);
  }, [active]);
  async function toggleMinimize() {
    const video = remoteVideo.current;
    if (minimized) {
      setMinimized(false);
      if (document.pictureInPictureElement) await document.exitPictureInPicture().catch(() => {});
      return;
    }
    // Always keep an in-page small window so restoring works even when the browser refuses a floating window.
    setMinimized(true);
    if (video && document.pictureInPictureEnabled && video.videoWidth > 0 && !video.disablePictureInPicture) {
      try { await video.requestPictureInPicture(); } catch { /* in-page minimized view stays */ }
    }
  }
  function toggleMic() { const next = !muted; media.current?.getAudioTracks().forEach((t) => { t.enabled = !next; }); setMuted(next); }
  function toggleCamera() { const next = !cameraOff; media.current?.getVideoTracks().forEach((t) => { t.enabled = !next; }); setCameraOff(next); }
  async function switchCamera() {
    setBusy(true); setError(""); const run = generation.current;
    try {
      const next = facing.current === "user" ? "environment" : "user";
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { exact: next } }, audio: false });
      const track = stream.getVideoTracks()[0];
      if (!track || generation.current !== run) { stream.getTracks().forEach((t) => t.stop()); return; }
      const sender = peer.current?.getSenders().find((s) => s.track?.kind === "video");
      if (!sender || !media.current) { stream.getTracks().forEach((t) => t.stop()); return; }
      try { await sender.replaceTrack(track); } catch (e) { track.stop(); throw e; }
      media.current.getVideoTracks().forEach((old) => { old.stop(); media.current?.removeTrack(old); });
      track.enabled = !cameraOff; media.current.addTrack(track); facing.current = next;
      if (localVideo.current) localVideo.current.srcObject = new MediaStream(media.current.getTracks());
    } catch { setError("تعذّر التبديل؛ الكاميرا الحالية باقية. قد لا تتوفر كاميرا ثانية."); } finally { setBusy(false); }
  }
  async function copy() { try { await navigator.clipboard.writeText(inviteUrl); setCopied(true); } catch { setError("انسخ الرابط من الخانة وأرسله للشخص الثاني."); } }
  async function share() { if (!navigator.share) { await copy(); return; } try { await navigator.share({ title: "مكالمة خاصة — المغني", url: inviteUrl }); } catch { /* user dismissed sharing */ } }
  return <main className="private-call" dir="rtl">
    <header className="call-header"><div><span className="call-eyebrow" dir="ltr">ALMOGHANI · CONNECT</span><h1>اتصال صوت وصورة</h1></div><Link to="/" className="call-home">الرئيسية <ArrowLeft aria-hidden="true" /></Link></header>
    {!active && <section className="call-intro">
      <div className="call-intro-top"><span className="call-badge"><ShieldCheck aria-hidden="true" /> مساحة خاصة لشخصين</span><span className="call-edition" dir="ltr">01 / CONNECT</span></div>
      <div className="call-orbit" aria-hidden="true"><div className="call-orbit-ring" /><div className="call-orb"><Video /></div><span className="call-orbit-person"><Users /></span><span className="call-orbit-audio"><Mic /></span></div>
      <div className="call-intro-copy"><span className="call-eyebrow">المسافة لا تمنع القرب</span><h2>{invitation ? "لديك دعوة اتصال" : <>قريب منك،<br /><em>أينما كان.</em></>}</h2><p>{invitation ? "اضغط للانضمام. لن تفتح الكاميرا قبل موافقتك." : "لحظة تجمعكما بالصوت والصورة. أنشئ مكالمة خاصة، وأرسل الرابط لشخص واحد فقط."}</p></div>
      <div className="call-start-actions"><Button className="call-start-video" disabled={!ready || busy} onClick={() => void start(false)}><Camera />{busy ? "جارٍ التجهيز…" : invitation ? "انضمام بالصوت والصورة" : "إنشاء مكالمة فيديو"}<ArrowLeft aria-hidden="true" /></Button><Button variant="secondary" disabled={!ready || busy} onClick={() => void start(true)}><Phone />{invitation ? "انضمام بالصوت فقط" : "إنشاء مكالمة صوتية"}</Button></div>
      <div className="call-how"><div><span>01</span><p>أنشئ المكالمة</p></div><div><span>02</span><p>شارك الرابط</p></div><div><span>03</span><p>تواصلا مباشرة</p></div></div>
      <p className="call-privacy"><ShieldCheck aria-hidden="true" /><span>لا نسجّل الصوت أو الفيديو.<br />الرابط صالح لساعتين؛ أرسله للشخص المقصود فقط.</span></p>
    </section>}
    {active && <><section className={minimized ? "call-stage is-minimized" : "call-stage"} aria-label="شاشة المكالمة"><video className="call-remote" ref={remoteVideo} autoPlay playsInline aria-label="فيديو الطرف الآخر" />{!connected && <div className="call-placeholder"><Phone /><p>{status}</p></div>}<div className="call-self"><video ref={localVideo} autoPlay muted playsInline aria-label="كاميرتك" /><span>{cameraOff ? "الكاميرا مغلقة" : "أنت"}</span></div>{minimized && <button type="button" className="call-restore" onClick={() => void toggleMinimize()} aria-label="تكبير الشاشة"><Maximize2 /></button>}</section><p role="status" className="call-status call-live-status"><span className={connected ? "call-state-dot is-connected" : "call-state-dot"} />{status}</p><div className="call-controls" aria-label="أدوات المكالمة"><Button variant="secondary" onClick={toggleMic} aria-pressed={muted}>{muted ? <MicOff /> : <Mic />}{muted ? "تشغيل الميكروفون" : "كتم الميكروفون"}</Button><Button variant="secondary" disabled={audioOnly} onClick={toggleCamera} aria-pressed={cameraOff}>{cameraOff ? <CameraOff /> : <Camera />}{cameraOff ? "تشغيل الكاميرا" : "إغلاق الكاميرا"}</Button><Button variant="secondary" disabled={busy || audioOnly} onClick={() => void switchCamera()}><SwitchCamera />تبديل الكاميرا</Button><Button variant="secondary" onClick={() => void toggleMinimize()} aria-pressed={minimized}>{minimized ? <Maximize2 /> : <Minimize2 />}{minimized ? "تكبير الشاشة" : "تصغير الشاشة"}</Button><Button variant="destructive" onClick={() => void end()}><PhoneOff />إنهاء المكالمة</Button></div>{soundBlocked && <Button onClick={() => { void remoteVideo.current?.play().then(() => setSoundBlocked(false)).catch(() => setError("اضغط لتشغيل صوت الطرف الآخر.")); }}>تشغيل صوت الطرف الآخر</Button>}{inviteUrl && <section className="call-invite"><div className="call-invite-heading"><span className="call-invite-icon"><Share2 aria-hidden="true" /></span><div><h2>دعوة إلى مكالمتك</h2><p>أرسل هذا الرابط للشخص الثاني فقط</p></div></div><input aria-label="رابط دعوة المكالمة" value={inviteUrl} readOnly dir="ltr" onFocus={(e) => e.currentTarget.select()} /><div className="call-invite-actions"><Button variant="secondary" onClick={() => void copy()}><Copy />{copied ? "تم نسخ الرابط" : "نسخ الرابط"}</Button><Button onClick={() => void share()}><Share2 />مشاركة الدعوة</Button></div></section>}</>}
    {!active && status === "انتهت المكالمة." && <p role="status">{status}</p>}
    {!active && status === "أنهى الطرف الآخر المكالمة." && <p role="status">{status}</p>}
    {error && <p role="alert" className="call-error">{error}</p>}
    {!active && (embedded || mediaIssue === "permission" || mediaIssue === "policy") && <section className="call-invite" aria-label="السماح بالكاميرا والميكروفون">
      <p>إذا لم تظهر رسالة السماح داخل المعاينة، افتح الاتصال في نافذة مستقلة.</p>
      <Button asChild><Link to="/call" hash={invitation ? `${invitation.id}:${invitation.invite}` : ""} target="_blank" rel="noopener noreferrer" reloadDocument>فتح الاتصال في نافذة مستقلة</Link></Button>
      <p className="call-status">من إعدادات هذا الموقع في المتصفح، اجعل الكاميرا والميكروفون «سماح»، ثم اضغط زر بدء المكالمة مجددًا. إذا فتحت الرابط داخل تطبيق آخر، افتحه في Safari أو Chrome.</p>
    </section>}
    <footer className="call-footer"><span dir="ltr">ALMOGHANI CONNECT</span><p>جودة الاتصال تعتمد على الإنترنت. بعض الشبكات قد تمنع المكالمات المباشرة.</p></footer>
  </main>;
}
