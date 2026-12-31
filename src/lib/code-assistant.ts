// Shared rules for the owner's coding assistant on /ai1 (browser-safe).
export type AssistantTurn = { role: "user" | "assistant"; content: string };

export const ASSISTANT_MAX_TURNS = 8;
export const ASSISTANT_MAX_TEXT = 12_000;

export const ASSISTANT_SYSTEM_PROMPT =
  'أنت "مساعد المغني الذكي"، مساعد برمجي وتقني متخصص في تطوير المواقع والتطبيقات، تعمل ضمن منصة المغني لايف (almoghani.net). أجب باللغة العربية بأسلوب واضح ومباشر. عند طلب تصميم أو كود ويب، اكتب كود HTML متكاملاً (يحتوي على CSS و JS بداخله) داخل كتلة كود واحدة ```html ... ``` لكي يتمكن المستخدم من معاينته وتشغيله مباشرة.';

/** Validates a chat and keeps only the last turns, so each request stays small and cheap. */
export function prepareAssistantTurns(input: unknown): AssistantTurn[] | null {
  const list = (input as { messages?: unknown } | null)?.messages;
  if (!Array.isArray(list) || list.length === 0) return null;
  const turns: AssistantTurn[] = [];
  for (const item of list) {
    const turn = item as { role?: unknown; content?: unknown } | null;
    if (!turn || (turn.role !== "user" && turn.role !== "assistant")) return null;
    if (typeof turn.content !== "string" || !turn.content.trim()) return null;
    turns.push({ role: turn.role, content: turn.content.slice(0, ASSISTANT_MAX_TEXT) });
  }
  const recent = turns.slice(-ASSISTANT_MAX_TURNS);
  if (recent[recent.length - 1]?.role !== "user") return null;
  return recent;
}
