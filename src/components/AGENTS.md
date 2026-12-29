# Chat rules
- Public chat rooms use chat_rooms and bounded RPC creation; scope history, realtime and bot replies by room_id to isolate conversations.
- Reuse LiveChat with nickname entry, messages, bot replies and notifications; /chat and /live-chat use a standalone shell to match the reference, /auth embeds it; never restore the floating launcher.
- Store chat appearance and bots in admin-write site_settings; bot aliases preserve old message names after renaming. Private bot-avatars uses admin writes and signed reads, never public buckets.
- Normalize bot message vocalization through the shared chat-text helper on write and historical display; preserve visitor text and decorative names so cleanup does not alter identities.
- Voice chat (/voice-chat) reuses LiveChat with voice mode; bot speech is generated server-side only for existing chat message IDs so the endpoint cannot be used as open TTS.
- Keep player behaviour (volume, quality, auto-reconnect with backoff, settings in localStorage) in src/components/live-player.tsx so every page shares one player.
- /call uses private-call-media for policy checks and device-specific failures; never retry denied permissions or request video for audio-only calls. Offer an independent-tab link preserving the invitation, because embedded previews can block media access.
- /call minimize always sets in-page minimized state and also tries native PiP of the remote video; leaving PiP restores inline, so restore works when PiP is refused.
- /bein's static page receives the saved homepage palette via a same-origin style injected by RawHtmlPage (bein-palette); its own saved neon colors are overridden so it matches the rest of the site.
- /Share carries the laser pointer over the same peer data channel as the screen status; pointer positions are normalized to the letterboxed picture (share-pointer.ts) so the dot follows the video on both devices, and stopping pointing clears it on the other side.
- /Share shares screens both ways: the host offers first and the guest sends its own screen in a second offer once the connection is up, because a browser only binds a screen to the connection that offered it; the big frame always shows the other device (share-stage.ts) and your own screen stays in a small tile.

# Site admin pages
- Site admin landing pages use site-admin-catalog and standalone /<site>/admin routes; /dashboard is a directory, never an iframe viewer. Existing tool destinations keep their own auth and shared-data semantics, so landing pages do not imply isolated storage.

# Site designer publishing
- /html keeps published designs in owner-scoped builder_sites via authenticated functions and an atomic ownership-checked RPC; /sites/$slug returns only published HTML under a CSP sandbox and no-store, so visitor sites cannot access main-site sessions and updates/unpublishing apply on the next visit.
