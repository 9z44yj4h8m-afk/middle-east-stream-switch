type InviteSharing = {
  share?: (data: ShareData) => Promise<void>;
  copy?: (text: string) => Promise<void>;
};

export async function shareScreenInvite(url: string, actions: InviteSharing): Promise<"shared" | "copied" | "cancelled" | "manual"> {
  if (actions.share) {
    try {
      await actions.share({ title: "دعوة مشاهدة الشاشة — المغني", text: "افتح الرابط وانضم لمشاهدة شاشتي. الدعوة لشخص واحد فقط.", url });
      return "shared";
    } catch (error) {
      if (typeof error === "object" && error !== null && "name" in error && error.name === "AbortError") return "cancelled";
    }
  }
  try {
    if (actions.copy) { await actions.copy(url); return "copied"; }
  } catch { /* The visible input remains available for manual copying. */ }
  return "manual";
}