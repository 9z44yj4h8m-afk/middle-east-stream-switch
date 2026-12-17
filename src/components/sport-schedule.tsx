import { useMemo, useState, type FormEvent } from "react";
import { queryOptions, useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CalendarDays, Lock, Play, Radio, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { getSportWatchState, unlockSportWatch } from "@/lib/sport-watch.functions";
import { canWatchMatch, watchDestination } from "@/lib/sport-watch";

import { SPORTS, type SportId } from "@/lib/sport-catalog";
import { LEAGUES } from "@/lib/sport-catalog";
import { getRouteApi } from "@tanstack/react-router";
import { scheduleMatches, type ScheduleTab } from "@/lib/sport-schedule";
import { getMatches, type Match } from "@/lib/sport-matches.functions";
import { arName } from "@/lib/sport-teams";

export const matchesQuery = queryOptions({
  queryKey: ["sport-page", "matches"],
  queryFn: () => getMatches(),
  staleTime: 60_000,
  refetchInterval: 60_000,
});

const fmtDay = new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", {
  timeZone: "Asia/Riyadh",
  weekday: "long",
  day: "numeric",
  month: "long",
});

const fmtTime = new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", {
  timeZone: "Asia/Riyadh",
  hour: "2-digit",
  minute: "2-digit",
});

const TABS: { id: ScheduleTab; label: string }[] = [
  { id: "in", label: "الجارية الآن" },
  { id: "pre", label: "القادمة" },
  { id: "post", label: "المنتهية" },
];

const sportRoute = getRouteApi("/sport");

const watchStateQuery = queryOptions({
  queryKey: ["sport-page", "watch-state"],
  queryFn: () => getSportWatchState(),
  staleTime: 5 * 60_000,
});

export function SportSchedulePage({ sport }: { sport?: SportId }) {
  const { tab: requestedTab } = sportRoute.useSearch();
  const navigate = sportRoute.useNavigate();
  const tab = TABS.find((item) => item.id === requestedTab)?.id ?? null;
  const { data: matches } = useSuspenseQuery(matchesQuery);
  const leagueList = LEAGUES;

  const pool = useMemo(
    () => matches.filter((match) => !sport || match.sport === sport),
    [matches, sport],
  );
  const counts = {
    in: pool.filter((match) => match.state === "in").length,
    pre: pool.filter((match) => match.state === "pre").length,
    post: pool.filter((match) => match.state === "post").length,
  };
  const activeTab: ScheduleTab = tab ?? (counts.in > 0 ? "in" : "pre");
  const tabMatches = useMemo(() => scheduleMatches(pool, activeTab), [pool, activeTab]);

  const grouped = useMemo(() => {
    const names = new Set([
      ...leagueList.map((league) => league.name),
      ...tabMatches.map((match) => match.league),
    ]);
    return [...names]
      .map((name) => ({ name, items: tabMatches.filter((match) => match.league === name) }))
      .filter((group) => group.items.length > 0);
  }, [leagueList, tabMatches]);

  const sportInfo = sport ? SPORTS.find((item) => item.id === sport) : undefined;

  const liveNow = useMemo(() => scheduleMatches(pool, "in"), [pool]);

  const queryClient = useQueryClient();
  const { data: watchState } = useQuery(watchStateQuery);
  const unlock = useServerFn(unlockSportWatch);
  const [pending, setPending] = useState<Match | null>(null);
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState("");

  const openChannel = (match: Match) => void navigate(watchDestination(match.channel));
  const unlockMutation = useMutation({
    mutationFn: (value: string) => unlock({ data: { pin: value } }),
    onSuccess: (result) => {
      if (!result.ok) {
        setPinError("الرقم السري غير صحيح.");
        setPin("");
        return;
      }
      queryClient.setQueryData(watchStateQuery.queryKey, { unlocked: true });
      const match = pending;
      setPending(null);
      if (match) openChannel(match);
    },
    onError: () => setPinError("تعذر التحقق الآن. حاول مرة أخرى."),
  });
  const requestWatch = (match: Match) => {
    if (watchState?.unlocked) {
      openChannel(match);
      return;
    }
    setPin("");
    setPinError("");
    setPending(match);
  };
  const submitPin = (event: FormEvent) => {
    event.preventDefault();
    if (!pin.trim() || unlockMutation.isPending) return;
    setPinError("");
    unlockMutation.mutate(pin);
  };

  return (
    <div dir="rtl" className="sport-schedule min-h-screen bg-background text-foreground">
      <LiveTicker items={liveNow} />

      <header className="border-b border-primary/30 bg-linear-to-l from-primary/10 via-background to-background">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-3 py-5 sm:px-6 sm:py-7">
          <div className="min-w-0">
            <p dir="ltr" className="font-display text-right text-3xl tracking-wider sm:text-5xl">
              ALMOGHANI <span className="text-primary">LIVE</span>
            </p>
            <p className="mt-1 text-xs text-muted-foreground sm:text-sm">المواعيد والنتائج بتوقيت السعودية</p>
          </div>
          <div className="flex shrink-0 flex-col items-center rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2">
            <span className="font-display text-2xl text-destructive sm:text-3xl">{counts.in}</span>
            <span className="text-[10px] font-bold text-destructive sm:text-xs">مباشر الآن</span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-3 py-5 sm:px-6 sm:py-8">
        <div className="mb-4 flex items-center gap-2 border-r-4 border-primary pr-3">
          <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
            {sportInfo ? `جدول ${sportInfo.label}` : "جدول المباريات"}
          </h1>
        </div>

        <div className="mb-5 grid grid-cols-3 gap-1 rounded-lg border border-border bg-card p-1" role="tablist" aria-label="حالة المباريات">
          {TABS.map((item) => (
            <Button
              key={item.id}
              variant="ghost"
              type="button"
              role="tab"
              aria-selected={activeTab === item.id}
              onClick={() => void navigate({ search: (prev) => ({ ...prev, tab: item.id }), replace: true })}
              className={`h-auto rounded-md px-1.5 py-2.5 text-xs font-bold transition sm:px-3 sm:text-base ${
                activeTab === item.id
                  ? item.id === "in"
                    ? "bg-destructive text-destructive-foreground hover:bg-destructive/90 hover:text-destructive-foreground"
                    : "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              {item.label}
              <span className="mr-1 text-xs opacity-80">({counts[item.id]})</span>
            </Button>
          ))}
        </div>

        {grouped.length === 0 ? (
          <div className="rounded-lg border border-border bg-card flex flex-col items-center gap-3 py-16 text-center">
            <CalendarDays className="size-9 text-muted-foreground" aria-hidden="true" />
            <p className="text-muted-foreground">
              {activeTab === "in"
                ? "لا توجد مباريات جارية الآن."
                : activeTab === "pre"
                  ? "لا توجد مباريات قادمة مؤكدة حاليًا."
                  : "لا توجد مباريات منتهية مؤكدة حاليًا."}
            </p>
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {grouped.map((group) => (
              <section key={group.name} aria-label={group.name} className="rounded-lg border border-border bg-card overflow-hidden">
                <h2 className="font-display flex items-center gap-2 border-b border-border bg-primary/10 px-4 py-3 text-base font-bold sm:text-lg">
                  <Trophy className="size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span className="truncate">{group.name}</span>
                  <span className="mr-auto text-xs font-normal text-muted-foreground">{group.items.length}</span>
                </h2>
                <div className="divide-y divide-border">
                  {group.items.map((match) => (
                    <MatchRow key={match.id} match={match} onWatch={requestWatch} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        <p className="mt-6 text-center text-xs text-muted-foreground">
          المصدر: ESPN • تحديث تلقائي كل دقيقة • التوقيت: السعودية
        </p>
      </main>

      <Dialog open={pending !== null} onOpenChange={(open) => { if (!open) setPending(null); }}>
        <DialogContent dir="rtl" className="max-w-sm">
          <DialogHeader className="text-right sm:text-right">
            <DialogTitle className="flex items-center gap-2">
              <Lock className="size-5 text-primary" aria-hidden="true" />
              الرقم السري للمشاهدة
            </DialogTitle>
            <DialogDescription>أدخل الرقم السري لفتح القناة الناقلة.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submitPin} className="grid gap-3">
            <Input
              type="password"
              inputMode="numeric"
              autoComplete="off"
              autoFocus
              dir="ltr"
              maxLength={32}
              aria-label="الرقم السري"
              aria-invalid={pinError ? true : undefined}
              value={pin}
              onChange={(event) => setPin(event.target.value)}
              className="text-center text-lg tracking-[0.4em]"
            />
            {pinError && <p role="alert" className="text-sm font-bold text-destructive">{pinError}</p>}
            <Button type="submit" disabled={!pin.trim() || unlockMutation.isPending}>
              {unlockMutation.isPending ? "جارٍ التحقق…" : "فتح القناة"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function LiveTicker({ items }: { items: Match[] }) {
  return (
    <div className="border-b border-border bg-card/80">
      <div className="mx-auto flex max-w-6xl items-stretch">
        <div className="flex shrink-0 items-center gap-2 bg-destructive px-3 py-2 text-xs font-extrabold text-destructive-foreground sm:px-4 sm:text-sm">
          <Radio className="size-4 motion-safe:animate-pulse" aria-hidden="true" />
          مباشر
        </div>
        <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto px-2 py-2" aria-label="المباريات الجارية الآن">
          {items.length === 0 ? (
            <span className="self-center px-2 text-xs text-muted-foreground sm:text-sm">لا توجد مباريات جارية الآن</span>
          ) : (
            items.map((match) => (
              <div key={match.id} className="flex shrink-0 items-center gap-2 rounded-lg border border-border bg-background/70 px-3 py-1 text-xs font-bold sm:text-sm">
                {match.home && match.away ? (
                  <>
                    <span className="max-w-28 truncate">{arName(match.home.name)}</span>
                    <span className="font-display text-base text-primary" dir="ltr">
                      {match.home.score ?? "-"}:{match.away.score ?? "-"}
                    </span>
                    <span className="max-w-28 truncate">{arName(match.away.name)}</span>
                  </>
                ) : (
                  <span className="max-w-48 truncate" dir="ltr">{match.name}</span>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function MatchRow({ match, onWatch }: { match: Match; onWatch: (match: Match) => void }) {
  const date = new Date(match.date);

  return (
    <article className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-3 px-3 py-4 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-5 sm:px-5">
      <div className="border-l border-border pl-3 text-center sm:pl-5">
        <time dateTime={match.date} className="block">
          <span className="block whitespace-nowrap text-center text-base font-bold text-foreground sm:text-lg" dir="ltr">
            {fmtTime.format(date).replace(/\s/g, " ")}
          </span>
          <span className="mt-1 block text-[11px] leading-5 text-muted-foreground sm:text-xs">{fmtDay.format(date)}</span>
        </time>
      </div>

      {match.home && match.away ? (
        <div className="flex min-w-0 items-center gap-2 sm:gap-4">
          <TeamSide team={match.home} />
          <div className="flex w-12 shrink-0 flex-col items-center gap-1 sm:w-16">
            <span className="font-display text-center text-xl sm:text-2xl" dir="ltr">
              {match.state === "pre" ? "VS" : `${match.home.score ?? "-"} : ${match.away.score ?? "-"}`}
            </span>
            {match.state === "in" && <span className="text-[10px] font-bold text-destructive">● مباشر</span>}
          </div>
          <TeamSide team={match.away} end />
        </div>
      ) : (
        <div className="flex min-w-0 items-center text-sm font-bold sm:text-base" dir="ltr">
          <span className="truncate">{match.name}</span>
        </div>
      )}

      {canWatchMatch(match.state) && (
        <Button
          type="button"
          size="sm"
          variant={match.state === "in" ? "default" : "outline"}
          onClick={() => onWatch(match)}
          className="col-span-2 justify-self-stretch sm:justify-self-end"
        >
          <Play className="size-4" aria-hidden="true" />
          {match.state === "in" ? "شاهد المباراة" : "القناة الناقلة"}
        </Button>
      )}
    </article>
  );
}

function TeamSide({ team, end = false }: { team: NonNullable<Match["home"]>; end?: boolean }) {
  return (
    <div className={`flex min-w-0 flex-1 items-center gap-2 ${end ? "flex-row-reverse text-left" : ""}`}>
      {team.logo ? (
        <img src={team.logo} alt="" width={36} height={36} className="size-7 shrink-0 object-contain sm:size-9" />
      ) : (
        <span className="size-7 shrink-0 rounded-full bg-muted sm:size-9" aria-hidden="true" />
      )}
      <span className="truncate text-sm font-semibold sm:text-base">{arName(team.name)}</span>
    </div>
  );
}
