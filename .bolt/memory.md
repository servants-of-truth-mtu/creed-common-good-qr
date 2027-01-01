# Project memory

## Product intent & audience

- Offline-first Russian-language mutual-aid community app «Добро и Истина» («взаимовыручка»), repo `creed-common-good-mtu` (originally from GitHub org servants-of-truth-mtu).
- Features: entry gated by a fathers' prayer key (credential reference; value never stored in memory or code), mutual-aid tab, teachings, 12 articles of the Nicene Creed, «QR-обмен (Без сети)» tab for network-free phone-to-phone exchange.
- Distribution: hosted app URL (`servants-of-truth-re-dvpe.bolt.host`) and Android APK via GitHub releases; share button in the header spreads both links.
- Audience: Russian-speaking faith community; all content and UI in Russian.

## Brand personality & voice

- Faith-based, creed-anchored tone; domain vocabulary includes «Передача Добра» and «Просьба о помощи».
- Trust and tamper-evidence matter: a "seal" derived from the Nicene Creed validates QR payloads and imported backup files.
- Visual brand motif: glowing golden cross on dark background (used in app icons).

## Visual design & UX direction

- Tab navigation: Взаимовыручка, Истина, Символ веры, QR-обмен; new features follow the existing tab pattern.
- Compact «Поделиться» button in the header next to the participant ID: copies prepared share text (app link + APK release link), shows toast «Ссылка скопирована», and opens the system share sheet via `navigator.share` when available; clear error message if clipboard access fails.
- QR tab has «Показать QR-код» / «Принять с другого телефона» sub-modes and a saved «Принятые» list on device.
- Mobile-first; desktop preview uses a paste-field fallback for QR input.
- Libraries: `qrcode.react` (offline SVG QR), `html5-qrcode` (camera scanner, camera permission required), Web Audio API (built-in sounds, no external audio files).
- Backup UI: block «Перенос базы без интернета» in the receive sub-mode with buttons «Сохранить копию в файл (.json)» and «Загрузить из файла».
- OLED power-saving mode: header toggle «OLED Экономия заряда» switches the whole app (all tabs, cards, fields, lists, including the key-entry screen) to pure black `#000000` with light text; choice persists on device and toggles back to light mode.
- App icons: golden glowing cross on dark background, 192px and 512px PNG, `any maskable` support.

## Decisions, constraints & rationale

- QR exchange is fully offline: payload QR JSON (senderId, text) plus creed-based seal; seal verification rejects tampered codes with a clear message; valid items persist to localStorage.
- QR scanner auto-stops the camera immediately after the first successful scan to save battery.
- Success feedback: soft two-tone bell sound (Web Audio API, generated on device, works offline) on successful scan/verification/save and after successful file restore.
- Backup/export downloads all local help requests and accepted Добра entries into one `.json` file, transferable without internet.
- Import verifies the creed seal on every record **before** saving anything — any seal failure aborts the whole import atomically. Successful import adds entries without duplicates and reports restored counts.
- Deduplication in «Принятые»: same senderId + title + description entries are not saved twice; user sees an "already saved" message; «Очистить список» removes all saved accepted entries.
- Full airplane-mode support: Service Worker precaches all app files (page, styles, JS, icons, manifest.json) on first open, serves them from cache offline, falls back to the saved page for unknown offline routes; requires one first launch with internet.
- PWA: full `public/manifest.json` for PWABuilder — name «Добро и Истина», short_name «Добро», start_url `/`, display `standalone`, background/theme color `#000000`, plus language, orientation, categories fields; linked in `index.html` via `<link rel="manifest">`; both icons added to SW cache.
- Entry prayer key serves as authentication/access control (secure reference only; never store the key value).
- Repo includes a Supabase migration for a help-requests table, though the QR flow is localStorage-only.
- Icons generated programmatically (pixel-by-pixel PNG encoding, no external image libraries); cross legibility over the glow required a visual iteration.
- html5-qrcode type signatures previously required adjustment; unused-variable lint warnings cleaned so builds pass with no errors or warnings.

## Open questions & assumptions

- Camera scanner assumed to use the rear camera; real-device behavior untested in preview.
- Web Audio bell sound untested on real devices (autoplay policies, volume in loud environments).
- Clipboard `navigator.share` behavior varies by platform; real-device verification of the share button pending.
- Whether accepted QR items should later sync to Supabase when online is undecided.
- Service Worker cache lifetime/update strategy beyond initial precache is untested.
- Generated icon quality on real device launchers/masked shapes unverified.