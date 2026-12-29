<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture
- Translate UI locally; preserve user input and active media.
- Use site-palette for all page colors from the saved homepage theme; preserve page layout, typography, media and status colors.
- /admin reuses protected editors; a public revision counter refreshes content without private row events.
- AI chat attachments share browser-safe validation and picker; send bounded inline images/PDF/text only to the authenticated AI endpoint, never persist attachment bytes in history, to protect privacy and storage.
- Keep /bth mobile-first with refresh/minimize, shared persistent session and return dock, real Presence counts, PiP and YouTube/Kick/Twitch/X/HLS playback. Mount capture/publish controls only inside owner-verified /bth-dashboard, using the same session so navigation preserves broadcasting. Home, /bth and /bth-dashboard have no built-in AI shortcut or embedded AI chat; keep /ai independent. Dashboard edits site_settings button labels and bth_app_name (manifest and iOS title).
- Keep /manage-channels as the imported dashboard shell backed by this site's existing owner login, channel panel and section editor; never copy the source project's backend or private records, so all saves update this site's shared catalogs under admin RLS.
- Keep /iptv as a public standalone installable viewing app using public channel/movie/series catalogs and the shared LivePlayer; namespace favorites by content kind and bare /vip renders the same public IptvApp with no site/member gate, while /vip?kind=… private library deep links keep the member gate.
- Keep /control as a standalone owner channel panel reusing password login, has_role, admin-RLS tables and shared site-config invalidation; persist last-import IDs in site_settings and count only surviving saved rows, separate unsaved previews, parse M3U with iptv-playlist-parser, fetch only allow-listed official playlists, and never import credential-bearing private IPTV into public catalogs.
- Home and /bth render the shared BroadcastPage component directly, preserving the root URL and the same player/session/settings; suppress the floating broadcast dock on both viewing paths to avoid duplicate playback; the live console remains on /live. Global and per-route logo/app-name settings in almoghani_platform apply across all hosts and routes via /api/public/app-manifest and the bounded private /api/public/brand-media relay, editable in both /platform-admin and /admin under admin RLS. /live, /bth and /mic share the royal palette and /portal keeps the category home.
- Resolve voice profile IDs to supported provider IDs centrally; share preview/chat delivery prompts for compatibility.
- Keep /admin-chat open and /admin-voices viewport-height, ending with save; extra tools stay in a dialog, owner guards and writes protected. Crop header/avatar artwork separately so controls remain interactive.
- Store performers and named clips in private chat-recordings with admin-only storage and normalized voice_chat settings; public playback serves only enabled configured paths to prevent arbitrary private-file access.
- Render the chat transcript and roster above one full-width composer; use container-bounded appearance sizing so saved owner dimensions never overflow the chat window.
- Merge per-series YouTube metadata into one ordered drama catalog at /bedouin-drama; never mix public videos with private IPTV or claim a live channel.
- Keep optional series cover artwork separate from episode thumbnails in the typed drama catalog; render cover banners intact without duplicate overlays so episode imagery stays unchanged.
- Admin password-only login authenticates the fixed owner account server-side through Cloud Auth and checks user_roles before returning a session; never bypass RLS with a shared PIN.

- Keep channel metadata in one typed array in src/lib/channels.ts so the player, AI search and AI chat share one catalog; deep links use /live?channel=<id> and /channels/<section-slug> (slugs defined once in the sections array in portal-page).
- Keep AI channel search server-side and validate returned IDs against the supplied catalog so generated channels can never enter the player.
- Resolve each YouTube channel's current live video server-side (resolveYoutubeLive, using youtubeChannelId) and embed by video ID, because YouTube's embed/live_stream?channel= URL shows "video unavailable".
- Keep homepage member/chat entry artwork separate from the shared MemberPlatforms destinations on /auth; preserve private access gates so moving cards never exposes streams.
- Keep the homepage player explicit-start and public category/live players active on entry; public movie pages choose a language-matched random film after hydration and autoplay muted to respect browser policies.
- Ship installable web apps with no service worker: /api/public/app-manifest validates and returns each content route's own start_url, while dedicated manifests cover /iptv and admin tools, so installs open their original page without stale cached files.
- Relay streams whose CDN demands a specific Referer through /api/public/hls (host allow-list, playlists rewritten), because browsers cannot set Referer.
- Build the featured-movies list server-side from official YouTube channel searches (getFeaturedMovies, 1h cache, full-length filter) with the hand-picked list in src/lib/movies.ts as fallback.
- Keep the private IPTV library as one responsive Smarters-style interface with server-side search and in-site playback; group series episodes by series title and live channels by stream group before listing individual items, and support movie group/search deep links from homepage collections.
- Private playback uses encrypted relay capabilities containing the member JWT; recheck JWT and session-unlock RLS per request, conceal provider URLs, validate redirects, and rewrite HLS dependencies so browsers can play HTTP subscriptions safely over HTTPS.

- Persist member names in profiles and gate all private stream reads with authenticated, JWT-session-scoped unlock rows; a separate public Smarters catalog exposes only channel names and groups, never URLs, provider IDs or credential-bearing logos.
- Keep featured subscription metadata separate from public streams and resolve library matches server-side; detail pages must never substitute unrelated channels or fabricate schedules.
- Owner-editable site data (texts, contacts, design colors, extra/hidden channels and movies) lives in admin-only-write tables and is merged client-side via src/lib/site-config.ts on top of the static catalogs, so the code catalogs stay the fallback.

- Share the broadcast shell, wordmark, footer and four-item nav; preserve page guards. Keep section artwork in a browser-safe map separate from streams, with owner image overrides winning.
- Keep bulk channel creation and editable broadcast schedules in the admin content manager using existing admin-RLS tables; validate streams before batch insertion and invalidate shared schedule queries after saves so public schedules stay current.
- Store card copy, images, allow-listed destinations, order and visibility in section-content with static defaults; apply ordering to home categories, member platforms and sections without changing category IDs or access guards.
- Manage chat rooms via create_chat_room and admin-RLS deletion; the general room has no deletable row.
- Persist per-card font and size overrides alongside section content and render them through bounded, allow-listed scoped SectionCardStyle rules; preserve existing styles when no override is saved.
- Keep Smarters banner presentation in a shared catalog component using featured-channel metadata; live banners filter public names and VOD links retain the existing member gate so artwork never exposes private streams.
- /100 edits site_settings("voice_panel") (panel texts, colors, hidden/custom voices); custom voices store only a built-in provider ID plus delivery prompt.
- Keep /ai backed by /api/public/almoghani-ai using the existing Gateway model; /admin_ai is a public owner sign-in shell with server-role-verified management endpoints, sharing site_settings("ai_page") and the validated logo relay. This preserves existing owner authentication while separating administration.
- AI conversations and library files are owner-scoped under member-active RLS; guest history stays device-local and account caches are namespaced. Contact messages use a bounded server submission and admin-only inbox to protect private data.
- /bth has no public source-entry/share/embed boxes; independent bthSiteButtons (below controls) and bthExtraButtons (below status) start empty in almoghani_platform. /bth-dashboard edits each group separately without a numeric cap; saving one preserves the other. Keep legacy buttons intact and validate destinations on save; owner guards remain required.
- Keep the red archive homepage CSS scoped to .royal-red-home and preserve its palette and layout with existing Cloud data and protected admin routes; isolation preserves other pages and avoids importing the source PIN/database runtime.
- Root error recovery distinguishes network failures from module failures and resets Query errors before router invalidation; online recovery restores pages without weakening owner guards.
- Home, /bth and /bth-embed share Player Card metadata using the request origin and the public embed player; never bypass access guards or expose private stream URLs for social previews.
- Minimize controls always update restore state even when native PiP succeeds; native close events restore inline state, and rejected PiP retains in-page minimization without touching capture.

- Keep /bth-private-embed separate from public broadcasting; store its subscription URL only in a server secret, issue encrypted playback capabilities only after an admin check, and revalidate owner auth on every playlist/segment request to protect private viewing.

- /call is isolated from broadcasting; WebRTC media is never recorded. Capability hashes and bounded signaling live in private_call_rooms via service-only atomic RPC; validate capabilities on every exchange, admit exactly two participants, expire rooms and erase signals on end.
- /aleem1 renders the owner-uploaded real-estate document in an opaque-origin sandbox with compiled styles; site state and contact requests live in service-only aleem1_site/aleem1_leads behind server functions, writes need the PIN session cookie, and the PIN (hashed) never enters the state sent to visitors.
