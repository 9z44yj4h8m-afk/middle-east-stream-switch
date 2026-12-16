import { z } from "zod";

export const callToken = z.string().regex(/^[a-f0-9]{64}$/);
export const callSignal = z.discriminatedUnion("type", [
  z.object({ type: z.literal("offer"), sdp: z.string().min(1).max(16000) }),
  z.object({ type: z.literal("answer"), sdp: z.string().min(1).max(16000) }),
  z.object({ type: z.literal("ice"), candidate: z.object({ candidate: z.string().max(2000), sdpMid: z.string().max(80).nullable().optional(), sdpMLineIndex: z.number().int().min(0).max(20).nullable().optional(), usernameFragment: z.string().max(256).nullable().optional() }) }),
]);
export const callInput = z.object({
  id: z.string().uuid(), token: callToken, invite: callToken.optional(),
  action: z.enum(["create", "join", "poll", "signal", "end"]),
  payload: callSignal.optional(), after: z.number().int().min(0).max(256).default(0),
}).superRefine((value, context) => {
  if ((value.action === "create" || value.action === "join") && !value.invite) context.addIssue({ code: "custom", message: "رابط الدعوة مطلوب." });
  if (value.action === "signal" && !value.payload) context.addIssue({ code: "custom", message: "بيانات الاتصال مطلوبة." });
});
export type CallInput = z.input<typeof callInput>;
export type CallSignal = z.infer<typeof callSignal>;
export type CallState = { role: "host" | "guest"; joined: boolean; ended: boolean; sequence: number; signals: { seq: number; sender: string; payload: CallSignal }[] };
export function newCallToken(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
export function readCallInvite(hash: string): { id: string; invite: string } | null {
  const [id, invite] = hash.replace(/^#/, "").split(":");
  if (!z.string().uuid().safeParse(id).success || !callToken.safeParse(invite).success || !id || !invite) return null;
  return { id, invite };
}
export function callFailure(code: string): string {
  if (code.includes("ROOM_FULL")) return "الغرفة مكتملة؛ المكالمة لشخصين فقط.";
  if (code.includes("ROOM_ENDED") || code.includes("ROOM_EXPIRED")) return "انتهت المكالمة أو صلاحية الرابط. اطلب رابطًا جديدًا.";
  if (code.includes("INVALID_INVITE") || code.includes("INVALID_PARTICIPANT")) return "رابط الدعوة غير صالح.";
  if (code.includes("CREATE_LIMIT")) return "أنشأت عدة غرف؛ حاول لاحقًا.";
  return "تعذّر الاتصال بالخدمة. تحقق من الإنترنت وحاول مجددًا.";
}
