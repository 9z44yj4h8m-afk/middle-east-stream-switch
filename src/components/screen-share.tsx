import { useEffect, useRef, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { exchangePrivateCall } from "@/lib/private-call.functions";
import { newCallToken, readCallInvite, type CallSignal, type CallState, type CallInput } from "@/lib/private-call";
import { addBthIceCandidate, flushBthIceCandidates } from "@/lib/bth-ice";
import { replaceShareScreen, requestShareScreen } from "@/lib/share-media";
import { shareScreenInvite } from "@/lib/share-invite";
import "./screen-share.css";

type Session = { id: string; invite: string; token: string; role: "host" | "guest" };
export function ScreenShare() {
  const exchange = useServerFn(exchangePrivateCall);
  const href = useRouterState({ select: (s) => s.location.href });
  const [ready, setReady] = useState(false);
  const [invitation, setInvitation] = useState<ReturnType<typeof readCallInvite>>(null);
  const [embedded, setEmbedded] = useState(false);
  const [active, setActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [connected, setConnected] = useState(false);
  const [status, setStatus] = useState("ابدأ المشاركة ثم أرسل الرابط لشخص واحد.");
  const [error, setError] = useState("");
  const [inviteUrl, setInviteUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [inviteStatus, setInviteStatus] = useState("");
  const [sendingInvite, setSendingInvite] = useState(false);
  const localVideo = useRef<HTMLVideoElement>(null);
  const remoteVideo = useRef<HTMLVideoElement>(null);
  const media = useRef<MediaStream | null>(null);
  const remote = useRef<MediaStream | null>(null);
  const peer = useRef<RTCPeerConnection | null>(null);
  const sender = useRef<RTCRtpSender | null>(null);
  const dataChannel = useRef<RTCDataChannel | null>(null);
  const session = useRef<Session | null>(null);
  const pendingIce = useRef<RTCIceCandidateInit[]>([]);
  const cursor = useRef(0);
  const offered = useRef(false);
  const generation = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sharingRef = useRef(false);
  const connectedRef = useRef(false);
  useEffect(() => { setInvitation(readCallInvite(window.location.hash)); setEmbedded(window.self !== window.top); setReady(true); }, [href]);
  function notifySharing() {
    if (dataChannel.current?.readyState === "open") dataChannel.current.send(JSON.stringify({ sharing: sharingRef.current }));
  }
  function stopCapture() {
    media.current?.getTracks().forEach((t) => t.stop()); media.current = null;
    if (localVideo.current) localVideo.current.srcObject = null;
    sharingRef.current = false; setSharing(false); notifySharing();
    if (sender.current) void sender.current.replaceTrack(null).catch(() => {});
  }
  function cleanup() {
    generation.current++;
    if (timer.current) clearTimeout(timer.current);
    stopCapture(); peer.current?.close(); peer.current = null;
    dataChannel.current = null; sender.current = null; session.current = null;
    remote.current = null; if (remoteVideo.current) remoteVideo.current.srcObject = null;
    pendingIce.current = []; cursor.current = 0; offered.current = false;
    connectedRef.current = false; setConnected(false);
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
    cleanup(); setActive(false); setInviteUrl(""); setInviteStatus(""); setStatus(remoteEnd ? "أنهى الطرف الآخر الجلسة." : "انتهت الجلسة.");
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
      else if (payload.type === "offer" && session.current?.role === "guest") {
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
  }
  async function poll(run: number) {
    if (generation.current !== run || !session.current) return;
    try { await processState(await request("poll"), run); }
    catch (e) { if (generation.current === run) setError(e instanceof Error ? e.message : "تعذّر الاتصال."); }
    if (generation.current === run && session.current) timer.current = setTimeout(() => void poll(run), connectedRef.current ? 3000 : 1000);
  }
  async function capture() {
    setBusy(true); setError(""); const run = generation.current;
    try {
      const stream = await requestShareScreen(navigator.mediaDevices?.getDisplayMedia?.bind(navigator.mediaDevices));
      if (generation.current !== run || !sender.current) { stream.getTracks().forEach((t) => t.stop()); return; }
      await replaceShareScreen(sender.current, stream);
      if (generation.current !== run) { stream.getTracks().forEach((t) => t.stop()); return; }
      media.current?.getTracks().forEach((t) => t.stop()); media.current = stream;
      sharingRef.current = true; setSharing(true); notifySharing();
      const track = stream.getVideoTracks()[0]; if (track) track.onended = stopCapture;
      if (localVideo.current) { localVideo.current.srcObject = stream; void localVideo.current.play().catch(() => {}); }
    } catch (e) { setError(e instanceof Error ? e.message : "تعذّرت المشاركة."); }
    finally { setBusy(false); }
  }
  async function start() {
    setBusy(true); setError(""); setCopied(false); setInviteStatus(""); cleanup(); const run = generation.current;
    let stream: MediaStream | null = null;
    try {
      if (!window.RTCPeerConnection) throw new Error("افتح الصفحة في متصفح حديث.");
      if (!invitation) stream = await requestShareScreen(navigator.mediaDevices?.getDisplayMedia?.bind(navigator.mediaDevices));
      if (generation.current !== run) { stream?.getTracks().forEach((t) => t.stop()); return; }
      media.current = stream;
      const current: Session = { id: invitation?.id ?? crypto.randomUUID(), invite: invitation?.invite ?? newCallToken(), token: newCallToken(), role: invitation ? "guest" : "host" };
      session.current = current;
      const initial = await request(invitation ? "join" : "create");
      if (generation.current !== run) return;
      const pc = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" }] });
      peer.current = pc;
      if (stream) {
        const track = stream.getVideoTracks()[0]; if (!track) throw new Error("لم يتم اختيار شاشة.");
        sender.current = pc.addTransceiver(track, { direction: "sendonly", streams: [stream] }).sender;
        track.onended = stopCapture;
        const dc = pc.createDataChannel("screen-status"); dataChannel.current = dc; dc.onopen = notifySharing;
      } else {
        pc.addTransceiver("video", { direction: "recvonly" });
        pc.ondatachannel = (event) => {
          const dc = event.channel; dataChannel.current = dc;
          dc.onmessage = (message) => {
            if (generation.current !== run || typeof message.data !== "string" || message.data.length > 100) return;
            try { const value: unknown = JSON.parse(message.data); if (typeof value === "object" && value !== null && "sharing" in value && typeof value.sharing === "boolean") setSharing(value.sharing); } catch { /* ignore invalid status */ }
          };
        };
      }
      pc.onicecandidate = (event) => { if (event.candidate && generation.current === run) void send({ type: "ice", candidate: { candidate: event.candidate.candidate, sdpMid: event.candidate.sdpMid, sdpMLineIndex: event.candidate.sdpMLineIndex } }).catch(() => setError("تعذّر ربط الشبكتين.")); };
      pc.ontrack = (event) => {
        if (generation.current !== run) return;
        const stream = event.streams[0] ?? new MediaStream([event.track]); remote.current = stream;
        if (remoteVideo.current) { remoteVideo.current.srcObject = stream; void remoteVideo.current.play().catch(() => {}); }
      };
      pc.onconnectionstatechange = () => {
        if (generation.current !== run) return;
        const live = pc.connectionState === "connected"; connectedRef.current = live; setConnected(live);
        if (live) { setStatus("الطرفان متصلان"); setError(""); }
        else if (pc.connectionState === "failed") setError("تعذّر ربط الشبكتين. جرّب شبكة أخرى وأعد إنشاء الجلسة.");
        else if (pc.connectionState === "disconnected") setStatus("انقطع الاتصال؛ نحاول استعادته…");
      };
      sharingRef.current = Boolean(stream); setSharing(Boolean(stream)); setActive(true);
      if (!invitation) setInviteUrl(`${window.location.origin}/Share#${current.id}:${current.invite}`);
      setStatus(invitation ? "جارٍ الاتصال بالمضيف…" : "بانتظار دخول الضيف…");
      await processState(initial, run); void poll(run);
    } catch (e) {
      const current = session.current; cleanup(); stream?.getTracks().forEach((t) => t.stop()); setActive(false);
      if (current) void exchange({ data: { ...current, action: "end" } }).catch(() => {});
      setError(e instanceof Error ? e.message : "تعذّر بدء الجلسة.");
    } finally { setBusy(false); }
  }
  useEffect(() => {
    if (active && localVideo.current && media.current) { localVideo.current.srcObject = media.current; void localVideo.current.play().catch(() => {}); }
    if (active && remoteVideo.current && remote.current) { remoteVideo.current.srcObject = remote.current; void remoteVideo.current.play().catch(() => {}); }
  }, [active]);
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
  return <main className="screen-share" dir="rtl">
    <header><div><p>ALMOGHANI · SHARE</p><h1>مشاركة الشاشة</h1></div><Link to="/">الرئيسية</Link></header>
    <p className="share-description">{invitation ? "أنت الضيف — تشاهد شاشة المضيف دون فتح كاميرتك أو ميكروفونك." : "أنت المضيف — اختر شاشة أو نافذة وأرسل رابط الدعوة لشخص واحد."}</p>
    {!active && <section className="share-welcome"><h2>{invitation ? "لديك دعوة مشاهدة" : "شاشتك تجمعكما، أينما كنتما"}</h2><p>مشاركة مباشرة بين جهازين، دون تسجيل الشاشة أو منح التحكم بالجهاز.</p><Button disabled={!ready || busy} onClick={() => void start()}>{busy ? "جارٍ التجهيز…" : invitation ? "انضمام للمشاهدة" : "بدء مشاركة الشاشة"}</Button><p>رابط خاص لشخصين، صالح لساعتين. أرسله للشخص المقصود فقط.</p></section>}
    {active && <><section className="share-screen" aria-label={invitation ? "شاشة المضيف" : "شاشتك المشتركة"}>
      {invitation ? <video ref={remoteVideo} autoPlay muted playsInline aria-label="فيديو شاشة المضيف" /> : <video ref={localVideo} autoPlay muted playsInline aria-label="معاينة شاشتك" />}
      {!sharing && <div className="share-placeholder">{invitation ? "المضيف أوقف مشاركة الشاشة؛ بانتظار استئنافها." : "المشاركة متوقفة؛ يمكنك استئنافها."}</div>}
    </section><p role="status">{status}</p><div className="share-actions">
      {!invitation && <Button variant="secondary" disabled={busy} onClick={() => sharing ? stopCapture() : void capture()}>{sharing ? "إيقاف المشاركة" : "استئناف المشاركة"}</Button>}
      <Button variant="destructive" onClick={() => void end()}>إنهاء الجلسة</Button>
    </div>{inviteUrl && <section className="share-invite"><h2>دعوة الضيف</h2><p>أرسل الرابط الكامل عبر أي تطبيق مراسلة. يمكن للضيف فتحه من هاتف أو جهاز آخر، وليس من تبويب على جهازك فقط.</p><input aria-label="رابط دعوة المشاهدة" value={inviteUrl} readOnly dir="ltr" onFocus={(e) => e.currentTarget.select()} /><Button disabled={sendingInvite} onClick={() => void shareInvite()}>{sendingInvite ? "جارٍ فتح المشاركة…" : "مشاركة الرابط عبر التطبيقات"}</Button><Button variant="secondary" onClick={() => void copy()}>{copied ? "تم نسخ الرابط" : "نسخ الرابط"}</Button>{inviteStatus && <p role="status">{inviteStatus}</p>}</section>}</>}
    {!active && (status.startsWith("انته") || status === "أنهى الطرف الآخر الجلسة.") && <p role="status">{status}</p>}
    {error && <p role="alert" className="share-error">{error}</p>}
    {invitation && <section className="share-help"><p>اضغط «انضمام للمشاهدة». إذا لم يعمل داخل تطبيق المراسلة، اختر «فتح في المتصفح» من قائمة التطبيق وافتح الرابط كاملًا في Safari أو Chrome.</p><Button asChild variant="secondary"><Link to="/Share" hash={`${invitation.id}:${invitation.invite}`} target="_blank" rel="noopener noreferrer" reloadDocument>فتح الدعوة في نافذة مستقلة</Link></Button></section>}
    {embedded && <section className="share-help"><p>إذا منعت المعاينة مشاركة الشاشة، افتح الصفحة في نافذة مستقلة.</p><Button asChild variant="secondary"><Link to="/Share" hash={invitation ? `${invitation.id}:${invitation.invite}` : ""} target="_blank" rel="noopener noreferrer" reloadDocument>فتح المشاركة في نافذة مستقلة</Link></Button></section>}
    <footer>يمكن للضيف المشاهدة من الجوال. بدء مشاركة الشاشة يحتاج متصفحًا يدعمها، غالبًا على الكمبيوتر. بعض الشبكات تمنع الاتصال المباشر.</footer>
  </main>;
}
