export type CallMediaIssue = "permission" | "policy" | "missing" | "busy" | "constraints" | "interrupted" | "unknown";

export function classifyCallMediaError(error: unknown): CallMediaIssue {
  const name = typeof error === "object" && error !== null && "name" in error ? error.name : "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError" || name === "SecurityError") return "permission";
  if (name === "NotFoundError" || name === "DevicesNotFoundError") return "missing";
  if (name === "NotReadableError" || name === "TrackStartError") return "busy";
  if (name === "OverconstrainedError" || name === "ConstraintNotSatisfiedError") return "constraints";
  if (name === "AbortError") return "interrupted";
  return "unknown";
}

export class CallMediaAccessError extends Error {
  constructor(public readonly issue: CallMediaIssue, voiceOnly: boolean, embedded: boolean) {
    const devices = voiceOnly ? "الميكروفون" : "الكاميرا والميكروفون";
    const messages: Record<CallMediaIssue, string> = {
      policy: "هذه المعاينة لا تسمح باستخدام الكاميرا أو الميكروفون. اضغط «فتح الاتصال في نافذة مستقلة» ثم اسمح باستخدامهما.",
      permission: embedded
        ? "لم يسمح المتصفح باستخدام الكاميرا أو الميكروفون داخل المعاينة. افتح الاتصال في نافذة مستقلة، ثم اسمح باستخدامهما."
        : `لم يسمح المتصفح باستخدام ${devices}. غيّر إذن هذا الموقع إلى «سماح» في إعدادات المتصفح، ثم حاول مجددًا.`,
      missing: voiceOnly ? "لم نجد ميكروفونًا متاحًا. تحقق من توصيله ثم حاول مجددًا." : "لم نجد كاميرا أو ميكروفونًا متاحًا. تحقق من الجهاز، أو جرّب الاتصال الصوتي إذا كان الميكروفون متوفرًا.",
      busy: `تعذّر تشغيل ${devices}. أغلق التطبيقات أو المكالمات الأخرى التي تستخدمهما، ثم حاول مجددًا.`,
      constraints: "تعذّر تشغيل الكاميرا بالإعدادات المطلوبة. جرّب اتصالًا صوتيًا أو متصفحًا آخر.",
      interrupted: "توقف فتح الكاميرا أو الميكروفون. حاول مجددًا.",
      unknown: `تعذّر تشغيل ${devices}. تحقق من إعدادات الجهاز والمتصفح ثم حاول مجددًا.`,
    };
    super(messages[issue]);
    this.name = "CallMediaAccessError";
  }
}

export async function requestCallMedia(
  request: (constraints: MediaStreamConstraints) => Promise<MediaStream>,
  voiceOnly: boolean,
  context: { embedded: boolean; allowed?: boolean | undefined },
): Promise<MediaStream> {
  if (context.allowed === false) throw new CallMediaAccessError("policy", voiceOnly, context.embedded);
  try {
    return await request({ audio: true, video: voiceOnly ? false : { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } } });
  } catch (error) {
    throw new CallMediaAccessError(classifyCallMediaError(error), voiceOnly, context.embedded);
  }
}

export function callMediaPolicyAllows(doc: Document, voiceOnly: boolean): boolean | undefined {
  type Policy = { allowsFeature: (feature: string) => boolean };
  const source = doc as Document & { permissionsPolicy?: Policy; featurePolicy?: Policy };
  const policy = source.permissionsPolicy ?? source.featurePolicy;
  if (!policy) return undefined;
  return policy.allowsFeature("microphone") && (voiceOnly || policy.allowsFeature("camera"));
}