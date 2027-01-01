import { useEffect, useRef, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { exchangeScreenShare } from "@/lib/share-gate.functions";
import { newCallToken, readCallInvite, type CallSignal, type CallState, type CallInput } from "@/lib/private-call";
import { addBthIceCandidate, flushBthIceCandidates } from "@/lib/bth-ice";
import { replaceShareScreen, requestShareScreen } from "@/lib/share-media";
import { shareScreenInvite } from "@/lib/share-invite";
import { SHARE_MINI_WIDTHS, closeSharePip, openSharePip, shareMiniBox } from "@/lib/share-pip";
import { shareStageState } from "@/lib/share-stage";
import { Maximize2, MoveDiagonal, PictureInPicture2 } from "lucide-react";
import {
  encodePointerMessage,
  normalizedPointer,
  parsePointerMessage,
  pointerPixel,
  videoContentBox,
  type PointerBox,
  type PointerMessage,
} from "@/lib/share-pointer";
import type { PointerEvent as ReactPointerEvent } from "react";
import "./screen-share.css";

type Session = { id: string; invite: string; token: string; role: "host" | "guest" };

export function ScreenShare() {
  const exchange = useServerFn(exchangeScreenShare);
  const href = useRouterState({ select: (s) => s.location.href });
  const [ready, setReady] = useState(false);
  const [invitation, setInvitation] = useState<ReturnType<typeof readCallInvite>>(null);
  const [embedded, setEmbedded] = useState(false);
  const [active, setActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [mySharing, setMySharing] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [theirSharing, setTheirSharing] = useState(true);
  const [hasRemote, setHasRemote] = useState(false);
  const [connected, setConnected] = useState(false);
  const [status, setStatus] = useState("ابدأ المشاركة ثم أرسل الرابط لشخص واحد.");
  const [error, setError] = useState("");
  const [inviteUrl, setInviteUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [inviteStatus, setInviteStatus] = useState("");
  const [sendingInvite, setSendingInvite] = useState(false);
  const [pointing, setPointing] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [pipMessage, setPipMessage] = useState("");
  const [miniPos, setMiniPos] = useState<{ x: number; y: number } | null>(null);
  const [miniSize, setMiniSize] = useState(1);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const drag = useRef<{ id: number; dx: number; dy: number } | null>(null);
  const autoPip = useRef(false);
  const [pipBlocked, setPipBlocked] = useState(false);
  const [viewOnlyNotice, setViewOnlyNotice] = useState("");
  const [remotePoint, setRemotePoint] = useState<{ x: number; y: number } | null>(null);
  const [contentBox, setContentBox] = useState<PointerBox>({ left: 0, top: 0, width: 0, height: 0 });
  const mainVideo = useRef<HTMLVideoElement>(null);
  const selfVideo = useRef<HTMLVideoElement>(null);
  const media = useRef<MediaStream | null>(null);
  const remote = useRef<MediaStream | null>(null);
  const peer = useRef<RTCPeerConnection | null>(null);
  const sender = useRef<RTCRtpSender | null>(null);
  const dataChannel = useRef<RTCDataChannel | null>(null);
  const session = useRef<Session | null>(null);
  const pendingIce = useRef<RTCIceCandidateInit[]>([]);
  const cursor = useRef(0);
  const offered = useRef(false);
  const guestOffered = useRef(false);
  const generation = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sharingRef = useRef(false);
  const connectedRef = useRef(false);
  const screenFrame = useRef<HTMLElement>(null);
  const contentBoxRef = useRef<PointerBox>({ left: 0, top: 0, width: 0, height: 0 });
  const lastPointerSend = useRef(0);
  const pointerHide = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { setInvitation(readCallInvite(window.location.hash)); setEmbedded(window.self !== window.top); setReady(true); }, [href]);

  const stage = shareStageState({ hasRemote, theirSharing, mySharing });

  function sendPointer(message: PointerMessage) {
    const channel = dataChannel.current;
    if (channel?.readyState !== "open") return;
    channel.send(encodePointerMessage(message));
  }
  function notifySharing() { sendPointer({ kind: "sharing", sharing: sharingRef.current }); }
  function clearPointerHide() { if (pointerHide.current) clearTimeout(pointerHide.current); pointerHide.current = null; }
  function receivePointer(text: string) {
    const message = parsePointerMessage(text);
    if (!message) return;
    if (message.kind === "sharing") { setTheirSharing(message.sharing); return; }
    if (message.kind === "pointer-off") { clearPointerHide(); setRemotePoint(null); return; }
    setRemotePoint({ x: message.x, y: message.y });
    clearPointerHide();
    pointerHide.current = setTimeout(() => setRemotePoint(null), 4000);
  }
  function stopCapture() {
    media.current?.getTracks().forEach((t) => t.stop()); media.current = null;
    if (selfVideo.current) selfVideo.current.srcObject = null;
    sharingRef.current = false; setMySharing(false); notifySharing();
    if (sender.current) void sender.current.replaceTrack(null).catch(() => {});
  }
  function cleanup() {
    void closeSharePip(mainVideo.current, document);
    autoPip.current = false; setPipBlocked(false);
    setMinimized(false); setPipMessage("");
    generation.current++;
    if (timer.current) clearTimeout(timer.current);
    stopCapture(); peer.current?.close(); peer.current = null;
    dataChannel.current = null; sender.current = null; session.current = null;
    remote.current = null;
    if (mainVideo.current) mainVideo.current.srcObject = null;
    pendingIce.current = []; cursor.current = 0; offered.current = false; guestOffered.current = false;
    connectedRef.current = false; setConnected(false);
    setHasRemote(false); setTheirSharing(true); setCanShare(false);
    clearPointerHide(); setRemotePoint(null); setPointing(false);
    contentBoxRef.current = { left: 0, top: 0, width: 0, height: 0 }; setContentBox(contentBoxRef.current);
  }
  useEffect(() => () => {
    const current = session.current; cleanup();
    if (current) void exchange({ data: { ...current, action: "end" } }).catch(() => {});
  }, [exchange]);

  async function request(action: CallInput["action"], payload?: CallSignal): Promise<CallState> {
    const current = session.current;
    if (!current) throw new Error("انتهت الجلسة.");
    return exchange({ data: { ...current, action, after: cursor.current, ...(payload ? { payload } : {}) } });
  }
  async function send(payload: CallSignal) { await request("signal", payload); }
  async function end(remoteEnd = false) {
    const current = session.current;
    cleanup(); setActive(false); setInviteUrl(""); setInviteStatus("");
    setStatus(remoteEnd ? "أنهى الطرف الآخر الجلسة." : "انتهت الجلسة.");
    if (current && !remoteEnd) try { await exchange({ data: { ...current, action: "end" } }); } catch { setError("توقفت المشاركة؛ تعذّر إبلاغ الطرف الآخر بسبب الشبكة."); }
  }

  async function processState(state: CallState, run: number) {
    if (generation.current !== run) return;
    if (state.ended) { await end(true); return; }
    const pc = peer.current; if (!pc) return;
    for (const signal of state.signals) {
      if (generation.current !== run) return;
      const payload = signal.payload;
      if (payload.type === "ice") await addBthIceCandidate(pc, { candidate: payload.candidate.candidate, sdpMid: payload.candidate.sdpMid ?? null, sdpMLineIndex: payload.candidate.sdpMLineIndex ?? null }, pendingIce.current);
      else if (payload.type === "offer" && pc.signalingState === "stable") {
        await pc.setRemoteDescription({ type: "offer", sdp: payload.sdp }); await flushBthIceCandidates(pc, pendingIce.current);
        const answer = await pc.createAnswer(); await pc.setLocalDescription(answer);
        if (answer.sdp) await send({ type: "answer", sdp: answer.sdp });
      } else if (payload.type === "answer" && pc.signalingState === "have-local-offer") {
        await pc.setRemoteDescription({ type: "answer", sdp: payload.sdp }); await flushBthIceCandidates(pc, pendingIce.current);
      }
    }
    cursor.current = Math.max(cursor.current, state.sequence);
    if (state.joined && session.current?.role === "host" && !offered.current) {
      offered.current = true; const offer = await pc.createOffer(); await pc.setLocalDescription(offer);
      if (offer.sdp) await send({ type: "offer", sdp: offer.sdp });
    }
    // A browser only binds a screen to the connection that offered it, so the guest
    // sends its own screen in a second offer once the first connection is up.
    if (session.current?.role === "guest" && connectedRef.current && sender.current && !guestOffered.current) {
      guestOffered.current = true;
      try {
        const offer = await pc.createOffer(); await pc.setLocalDescription(offer);
        if (offer.sdp) await send({ type: "offer", sdp: offer.sdp });
      } catch { guestOffered.current = false; }
    }
  }

  async function poll(run: number) {
    if (generation.current !== run || !session.current) return;
    try { await processState(await request("poll"), run); }
    catch (e) { if (generation.current === run) setError(e instanceof Error ? e.message : "تعذّر الاتصال."); }
    if (generation.current === run && session.current) timer.current = setTimeout(() => void poll(run), connectedRef.current ? 3000 : 1000);
  }

  function measure() {
    const frame = screenFrame.current;
    const video = mainVideo.current;
    if (!frame || !video) return;
    const outer = frame.getBoundingClientRect();
    const inner = video.getBoundingClientRect();
    const picture = videoContentBox({ width: video.videoWidth, height: video.videoHeight }, { width: inner.width, height: inner.height });
    const size = { width: picture.width, height: picture.height };
    // Sending compares against pointer events, which are viewport coordinates;
    // painting the dot needs coordinates inside the frame itself.
    contentBoxRef.current = { left: inner.left + picture.left, top: inner.top + picture.top, ...size };
    setContentBox({ left: inner.left - outer.left + picture.left, top: inner.top - outer.top + picture.top, ...size });
  }
  function sendPointerFromEvent(event: ReactPointerEvent<HTMLElement>) {
    if (!pointing) return;
    const position = normalizedPointer(contentBoxRef.current, event.clientX, event.clientY);
    if (!position) return;
    const now = Date.now();
    if (now - lastPointerSend.current < 40) return;
    lastPointerSend.current = now;
    sendPointer({ kind: "pointer", x: position.x, y: position.y });
  }
  function togglePointing() {
    const next = !pointing;
    setPointing(next);
    if (!next) sendPointer({ kind: "pointer-off" });
  }

  function startDrag(event: ReactPointerEvent<HTMLElement>) {
    if (!minimized || pointing || (event.target as Element).closest("button")) return;
    const rect = event.currentTarget.getBoundingClientRect();
    drag.current = { id: event.pointerId, dx: event.clientX - rect.left, dy: event.clientY - rect.top };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function moveDrag(event: ReactPointerEvent<HTMLElement>) {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    setMiniPos({ x: event.clientX - current.dx, y: event.clientY - current.dy });
  }
  function endDrag(event: ReactPointerEvent<HTMLElement>) {
    if (drag.current?.id === event.pointerId) drag.current = null;
  }

  useEffect(() => {
    if (!minimized) { drag.current = null; return; }
    const update = () => setViewport({ width: window.innerWidth, height: window.innerHeight });
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [minimized]);

  // Starting a share floats the picture right away, so it stays visible while you use other apps.
  async function tryAutoPip() {
    const video = mainVideo.current;
    if (!autoPip.current || !video || video.videoWidth === 0) return;
    autoPip.current = false;
    const run = generation.current;
    const opened = await openSharePip(video, document);
    if (generation.current !== run) { await closeSharePip(video, document); return; }
    if (opened) { setMinimized(true); setPipMessage("فُتحت صورة داخل صورة مع بدء المشاركة؛ المشاركة مستمرة."); }
    else setPipBlocked(true);
  }

  async function toggleMinimize() {
    const video = mainVideo.current;
    autoPip.current = false; setPipBlocked(false);
    if (minimized) {
      setMinimized(false); setPipMessage("");
      await closeSharePip(video, document);
      return;
    }
    setMinimized(true);
    const run = generation.current;
    const opened = await openSharePip(video, document);
    if (generation.current !== run) { await closeSharePip(video, document); return; }
    setPipMessage(opened ? "فُتحت صورة داخل صورة؛ المشاركة مستمرة. مؤشر الليزر يظهر داخل الصفحة فقط." : "صغّرنا الشاشة داخل الصفحة والمشاركة مستمرة؛ اسحبها لأي مكان وغيّر حجمها من الزر الذي عليها.");
  }

  useEffect(() => {
    if (!active) return;
    const video = mainVideo.current;
    if (!video) return;
    const restore = () => { setMinimized(false); setPipMessage(""); };
    const entered = () => { setMinimized(true); setPipBlocked(false); };
    const presentation = () => {
      const mode = (video as HTMLVideoElement & { webkitPresentationMode?: string }).webkitPresentationMode;
      if (mode === "picture-in-picture") entered(); else restore();
    };
    video.addEventListener("enterpictureinpicture", entered);
    video.addEventListener("leavepictureinpicture", restore);
    video.addEventListener("webkitpresentationmodechanged", presentation);
    // Lets supporting browsers float the picture by themselves when you leave the tab.
    const setAuto = (handler: (() => void) | null) => {
      try { navigator.mediaSession?.setActionHandler("enterpictureinpicture" as MediaSessionAction, handler); } catch { /* Not supported here. */ }
    };
    setAuto(() => { void openSharePip(video, document); });
    return () => {
      setAuto(null);
      video.removeEventListener("enterpictureinpicture", entered);
      video.removeEventListener("leavepictureinpicture", restore);
      video.removeEventListener("webkitpresentationmodechanged", presentation);
    };
  }, [active]);

  useEffect(() => {
    if (!active) return;
    measure();
    const frame = screenFrame.current;
    if (!frame) return;
    const observer = new ResizeObserver(() => measure());
    observer.observe(frame);
    return () => observer.disconnect();
  }, [active, stage.main, mySharing]);

  // The big frame always shows the other device when it sends a screen, otherwise your own.
  useEffect(() => {
    if (!active) return;
    const video = mainVideo.current;
    if (!video) return;
    const source = stage.main === "remote" ? remote.current : media.current;
    if (video.srcObject !== source) {
      video.srcObject = source;
      if (source) void video.play().catch(() => {});
    }
  }, [active, stage.main, hasRemote, mySharing]);

  useEffect(() => {
    if (!mySharing) return;
    const video = selfVideo.current;
    if (!video || !media.current) return;
    if (video.srcObject !== media.current) {
      video.srcObject = media.current;
      void video.play().catch(() => {});
    }
  }, [mySharing]);

  async function capture() {
    setBusy(true); setError(""); const run = generation.current;
    try {
      const stream = await requestShareScreen(navigator.mediaDevices?.getDisplayMedia?.bind(navigator.mediaDevices));
      if (generation.current !== run || !sender.current) { stream.getTracks().forEach((t) => t.stop()); return; }
      await replaceShareScreen(sender.current, stream);
      if (generation.current !== run) { stream.getTracks().forEach((t) => t.stop()); return; }
      media.current?.getTracks().forEach((t) => t.stop()); media.current = stream;
      sharingRef.current = true; setMySharing(true); notifySharing();
      if (!minimized) { autoPip.current = true; void tryAutoPip(); }
      const track = stream.getVideoTracks()[0]; if (track) track.onended = stopCapture;
    } catch (e) { setError(e instanceof Error ? e.message : "تعذّرت المشاركة."); }
    finally { setBusy(false); }
  }

  async function start(guestShares: boolean) {
    setBusy(true); setError(""); setCopied(false); setInviteStatus(""); setViewOnlyNotice("");
    cleanup(); const run = generation.current;
    let stream: MediaStream | null = null;
    try {
      if (!window.RTCPeerConnection) throw new Error("افتح الصفحة في متصفح حديث.");
      if (!invitation || guestShares) {
        try {
          stream = await requestShareScreen(navigator.mediaDevices?.getDisplayMedia?.bind(navigator.mediaDevices));
        } catch (e) {
          if (!invitation) throw e;
          stream = null;
          setViewOnlyNotice("لم تُشارك شاشتك؛ ستنضم للمشاهدة فقط.");
        }
      }
      if (generation.current !== run) { stream?.getTracks().forEach((t) => t.stop()); return; }
      const current: Session = { id: invitation?.id ?? crypto.randomUUID(), invite: invitation?.invite ?? newCallToken(), token: newCallToken(), role: invitation ? "guest" : "host" };
      session.current = current;
      // Hosts and viewers alike get the floating picture as soon as there is a picture to float.
      autoPip.current = true;
      const pc = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" }] });
      peer.current = pc;
      if (stream) {
        const track = stream.getVideoTracks()[0]; if (!track) throw new Error("لم يتم اختيار شاشة.");
        // sendrecv so both devices send their screen and receive the other one over the same connection.
        sender.current = pc.addTransceiver(track, { direction: "sendrecv", streams: [stream] }).sender;
        track.onended = stopCapture;
        media.current = stream;
        sharingRef.current = true; setMySharing(true); setCanShare(true);
      } else {
        pc.addTransceiver("video", { direction: "recvonly" });
      }
      if (!invitation) {
        const dc = pc.createDataChannel("screen-status"); dataChannel.current = dc;
        dc.onopen = notifySharing;
        dc.onmessage = (message) => { if (generation.current === run && typeof message.data === "string") receivePointer(message.data); };
      } else {
        pc.ondatachannel = (event) => {
          const dc = event.channel; dataChannel.current = dc;
          dc.onopen = notifySharing;
          dc.onmessage = (message) => {
            if (generation.current !== run || typeof message.data !== "string") return;
            receivePointer(message.data);
          };
        };
      }
      pc.onicecandidate = (event) => { if (event.candidate && generation.current === run) void send({ type: "ice", candidate: { candidate: event.candidate.candidate, sdpMid: event.candidate.sdpMid, sdpMLineIndex: event.candidate.sdpMLineIndex } }).catch(() => setError("تعذّر ربط الشبكتين.")); };
      pc.ontrack = (event) => {
        if (generation.current !== run) return;
        const stream = event.streams[0] ?? new MediaStream([event.track]); remote.current = stream;
        setHasRemote(true);
      };
      pc.onconnectionstatechange = () => {
        if (generation.current !== run) return;
        const live = pc.connectionState === "connected"; connectedRef.current = live; setConnected(live);
        if (live) { setStatus("الطرفان متصلان"); setError(""); }
        else if (pc.connectionState === "failed") setError("تعذّر ربط الشبكتين. جرّب شبكة أخرى وأعد إنشاء الجلسة.");
        else if (pc.connectionState === "disconnected") setStatus("انقطع الاتصال؛ نحاول استعادته…");
      };
      setActive(true);
      if (!invitation) setInviteUrl(`${window.location.origin}/Share#${current.id}:${current.invite}`);
      setStatus(invitation ? "جارٍ الاتصال بالطرف الآخر…" : "بانتظار دخول الضيف…");
      const initial = await request(invitation ? "join" : "create");
      if (generation.current !== run) return;
      await processState(initial, run); void poll(run);
    } catch (e) {
      const current = session.current; cleanup(); stream?.getTracks().forEach((t) => t.stop()); setActive(false);
      if (current) void exchange({ data: { ...current, action: "end" } }).catch(() => {});
      setError(e instanceof Error ? e.message : "تعذّر بدء الجلسة.");
    } finally { setBusy(false); }
  }

  async function copy() { try { await navigator.clipboard.writeText(inviteUrl); setCopied(true); } catch { setError("انسخ الرابط من الخانة وأرسله للضيف."); } }
  async function shareInvite() {
    setSendingInvite(true); setInviteStatus("");
    const run = generation.current;
    try {
      const result = await shareScreenInvite(inviteUrl, {
        ...(navigator.share ? { share: navigator.share.bind(navigator) } : {}),
        ...(navigator.clipboard?.writeText ? { copy: navigator.clipboard.writeText.bind(navigator.clipboard) } : {}),
      });
      if (generation.current !== run) return;
      if (result === "shared") setInviteStatus("أُغلق اختيار التطبيق؛ تأكد من إرسال الدعوة للشخص المقصود داخل التطبيق.");
      if (result === "copied") { setCopied(true); setInviteStatus("تم نسخ رابط الدعوة؛ الصقه في أي تطبيق وأرسله للضيف."); }
      if (result === "manual") setInviteStatus("المشاركة المباشرة غير متاحة هنا؛ اضغط خانة الرابط وانسخه ثم أرسله من أي تطبيق.");
    } finally { setSendingInvite(false); }
  }

  const miniBox = minimized && viewport.width > 0 ? shareMiniBox(miniPos, SHARE_MINI_WIDTHS[miniSize] ?? 280, viewport) : null;
  // The pointer maths reads the frame's place on screen, which moves with the miniature.
  useEffect(() => { measure(); }, [minimized, miniBox?.left, miniBox?.top, miniBox?.width]); // eslint-disable-line react-hooks/exhaustive-deps

  const laser = remotePoint ? pointerPixel(contentBox, remotePoint.x, remotePoint.y) : null;

  return <main className="screen-share" dir="rtl">
    <header><div><p>ALMOGHANI · SHARE</p><h1>مشاركة الشاشة</h1></div><Link to="/">الرئيسية</Link></header>
    <p className="share-description">{invitation ? "أنت الضيف — شارك شاشتك لترى شاشته، وشاهد شاشته عندك." : "أنت المضيف — اختر شاشتك، وشاهد شاشة الطرف الآخر في نفس اللحظة."}</p>
    {!active && <section className="share-welcome">
      <h2>{invitation ? "لديك دعوة مشاهدة" : "شاشتكما تجمعكما، أينما كنتما"}</h2>
      <p>مشاركة مباشرة بين جهازين: كل طرف يرى شاشة الآخر، دون تسجيل الشاشة أو منح التحكم بالجهاز.</p>
      {invitation ? <div className="share-choice">
        <Button disabled={!ready || busy} onClick={() => void start(true)}>{busy ? "جارٍ التجهيز…" : "انضمام مع مشاركة شاشتي"}</Button>
        <Button variant="secondary" disabled={!ready || busy} onClick={() => void start(false)}>مشاهدة فقط</Button>
      </div> : <Button disabled={!ready || busy} onClick={() => void start(true)}>{busy ? "جارٍ التجهيز…" : "بدء مشاركة الشاشة"}</Button>}
      <p>رابط خاص لشخصين، صالح لساعتين. أرسله للشخص المقصود فقط.</p>
    </section>}
    {active && <>
      <section
        className={`share-screen${pointing ? " is-pointing" : ""}${minimized ? " is-minimized" : ""}`}
        aria-label={stage.main === "remote" ? "شاشة الطرف الآخر" : "شاشتك"}
        ref={screenFrame}
        style={miniBox ? { left: miniBox.left, top: miniBox.top, width: miniBox.width, bottom: "auto" } : undefined}
        onPointerMove={(event) => { sendPointerFromEvent(event); moveDrag(event); }}
        onPointerDown={(event) => { sendPointerFromEvent(event); startDrag(event); }}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={() => { if (pointing) sendPointer({ kind: "pointer-off" }); }}
      >
        <video ref={mainVideo} autoPlay muted playsInline aria-label={stage.main === "remote" ? "فيديو شاشة الطرف الآخر" : "معاينة شاشتك"} onLoadedMetadata={() => { measure(); void tryAutoPip(); }} />
        {stage.placeholder && <div className="share-placeholder">{stage.placeholder}</div>}
        {laser && <span className="share-laser" aria-hidden="true" style={{ left: laser.left, top: laser.top }} />}
        {minimized && <Button className="share-restore" variant="secondary" aria-label="تكبير الشاشة المصغرة" onClick={() => void toggleMinimize()}><Maximize2 aria-hidden="true" /></Button>}
        {minimized && <Button className="share-resize" variant="secondary" aria-label="تغيير حجم الشاشة المصغرة" onClick={() => setMiniSize((size) => (size + 1) % SHARE_MINI_WIDTHS.length)}><MoveDiagonal aria-hidden="true" /></Button>}
      </section>
      {pipBlocked && !minimized && <div className="share-pip-cta" role="alert">
        <p>المتصفح منع فتح صورة داخل صورة تلقائيًا. اضغط الزر لفتحها والمشاركة مستمرة.</p>
        <Button onClick={() => void toggleMinimize()}><PictureInPicture2 aria-hidden="true" />فتح صورة داخل صورة الآن</Button>
      </div>}
      {mySharing && <video ref={selfVideo} className="share-self" autoPlay muted playsInline aria-label="شاشتك" />}
      <p role="status">{status}</p>
      {viewOnlyNotice && <p role="status" className="share-notice">{viewOnlyNotice}</p>}
      <div className="share-actions">
        {canShare && <Button variant="secondary" disabled={busy} onClick={() => mySharing ? stopCapture() : void capture()}>{mySharing ? "إيقاف المشاركة" : "استئناف المشاركة"}</Button>}
        <Button variant={pointing ? "default" : "secondary"} aria-pressed={pointing} onClick={togglePointing}>{pointing ? "إيقاف التأشير" : "وضع التأشير"}</Button>
        <Button variant="secondary" aria-pressed={minimized} onClick={() => void toggleMinimize()}>{minimized ? <Maximize2 aria-hidden="true" /> : <PictureInPicture2 aria-hidden="true" />}{minimized ? "تكبير الشاشة" : "تصغير الشاشة — صورة داخل صورة"}</Button>
        <Button variant="destructive" onClick={() => void end()}>إنهاء الجلسة</Button>
      </div>
      {pipMessage && <p role="status" className="share-pointer-hint">{pipMessage}</p>}
      {pointing && <p className="share-pointer-hint">حرّك إصبعك أو الماوس على الشاشة؛ سيظهر المؤشر الأحمر للطرف الآخر في نفس اللحظة.</p>}
      {inviteUrl && <section className="share-invite"><h2>دعوة الضيف</h2><p>أرسل الرابط الكامل عبر أي تطبيق مراسلة. يمكن للضيف فتحه من هاتف أو جهاز آخر، وليس من تبويب على جهازك فقط.</p><input aria-label="رابط دعوة المشاهدة" value={inviteUrl} readOnly dir="ltr" onFocus={(e) => e.currentTarget.select()} /><Button disabled={sendingInvite} onClick={() => void shareInvite()}>{sendingInvite ? "جارٍ فتح المشاركة…" : "مشاركة الرابط عبر التطبيقات"}</Button><Button variant="secondary" onClick={() => void copy()}>{copied ? "تم نسخ الرابط" : "نسخ الرابط"}</Button>{inviteStatus && <p role="status">{inviteStatus}</p>}</section>}
    </>}
    {!active && (status.startsWith("انته") || status === "أنهى الطرف الآخر الجلسة.") && <p role="status">{status}</p>}
    {error && <p role="alert" className="share-error">{error}</p>}
    {invitation && <section className="share-help"><p>اضغط «انضمام مع مشاركة شاشتي» ليصلك بثه ويصله بثك. إذا لم يعمل داخل تطبيق المراسلة، اختر «فتح في المتصفح» من قائمة التطبيق وافتح الرابط كاملًا في Safari أو Chrome.</p><Button asChild variant="secondary"><Link to="/Share" hash={`${invitation.id}:${invitation.invite}`} target="_blank" rel="noopener noreferrer" reloadDocument>فتح الدعوة في نافذة مستقلة</Link></Button></section>}
    {embedded && <section className="share-help"><p>إذا منعت المعاينة مشاركة الشاشة، افتح الصفحة في نافذة مستقلة.</p><Button asChild variant="secondary"><Link to="/Share" hash={invitation ? `${invitation.id}:${invitation.invite}` : ""} target="_blank" rel="noopener noreferrer" reloadDocument>فتح المشاركة في نافذة مستقلة</Link></Button></section>}
    <footer>يمكن للطرفين المشاركة من الجوال والكمبيوتر. بدء مشاركة الشاشة يحتاج متصفحًا يدعمها، بعض الشبكات تمنع الاتصال المباشر.</footer>
  </main>;
}
