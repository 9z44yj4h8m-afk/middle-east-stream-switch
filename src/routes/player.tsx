import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { getPlayerGate, unlockPlayer } from "@/lib/player/gate.functions";

// Web export of the standalone phone player (expo/), built with base path /player-app and copied to public/player-app.
const APP_URL = "/player-app/index.html";
const title = "مشغّل المغني";
const description = "مشغّل المغني: أضف اشتراكك وشاهد قنواتك.";

const problems = {
  wrong: "الرقم السري غير صحيح",
  wait: "محاولات كثيرة. انتظر ربع ساعة ثم حاول مرة أخرى.",
  unset: "المشغّل مقفل حتى يضع المالك رقمه السري.",
} as const;

// Shows the standalone player app as it is, full screen, once the owner's code is entered.
// The relay the app depends on checks the same code, so the app's files alone open nothing.
export const Route = createFileRoute("/player")({
  staticData: { sitemap: false },
  loader: () => getPlayerGate(),
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  errorComponent: () => <p className="p-6 text-center text-foreground">تعذّر فتح المشغّل الآن. حدّث الصفحة.</p>,
  notFoundComponent: () => <p className="p-6 text-center text-foreground">الصفحة غير موجودة.</p>,
  component: PlayerPage,
});

function PlayerPage() {
  const { unlocked } = Route.useLoaderData();
  const router = useRouter();
  const unlock = useServerFn(unlockPlayer);
  const [problem, setProblem] = useState<keyof typeof problems | null>(null);
  const [busy, setBusy] = useState(false);

  if (unlocked) {
    return (
      <iframe
        src={APP_URL}
        title={title}
        allow="autoplay; fullscreen; picture-in-picture; encrypted-media; clipboard-read; clipboard-write"
        allowFullScreen
        className="fixed inset-0 z-[100] w-full border-0 bg-black"
        style={{ height: "100dvh" }}
      />
    );
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get("code") ?? "");
    setBusy(true);
    setProblem(null);
    try {
      const result = await unlock({ data: { code } });
      if (result.ok) await router.invalidate();
      else setProblem(result.reason);
    } catch {
      setProblem("wait");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-5">
      <form onSubmit={onSubmit} className="w-full max-w-sm rounded-2xl border border-primary/50 bg-card p-6 text-center shadow-lg">
        <h1 className="text-2xl font-black text-primary">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">أدخل الرقم السري لفتح المشغّل</p>
        <input
          name="code"
          type="password"
          required
          autoFocus
          autoComplete="current-password"
          aria-label="الرقم السري"
          className="mt-5 w-full rounded-lg border border-input bg-background px-4 py-3 text-center text-base text-foreground"
          placeholder="الرقم السري"
        />
        {problem ? <p role="alert" className="mt-3 text-sm text-destructive">{problems[problem]}</p> : null}
        <button disabled={busy} type="submit" className="mt-5 w-full rounded-lg bg-primary py-3 font-bold text-primary-foreground disabled:opacity-60">
          {busy ? "جارٍ التحقق..." : "دخول"}
        </button>
      </form>
    </main>
  );
}
