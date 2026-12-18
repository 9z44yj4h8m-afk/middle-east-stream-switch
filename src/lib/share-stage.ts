export type ShareStageInput = {
  /** A video track from the other device has arrived. */
  hasRemote: boolean;
  /** The other device reported it is still sending its screen. */
  theirSharing: boolean;
  /** This device is sending its own screen. */
  mySharing: boolean;
};

export type ShareStage = {
  main: "remote" | "self";
  placeholder: string | null;
};

/** Decides which screen fills the big frame and what to say when it is empty. */
export function shareStageState({ hasRemote, theirSharing, mySharing }: ShareStageInput): ShareStage {
  if (hasRemote) {
    return theirSharing
      ? { main: "remote", placeholder: null }
      : { main: "remote", placeholder: "الطرف الآخر أوقف مشاركة شاشته؛ بانتظار استئنافها." };
  }
  if (mySharing) return { main: "self", placeholder: "لم تصل شاشة الطرف الآخر بعد." };
  return { main: "self", placeholder: "لا توجد شاشة معروضة الآن." };
}
