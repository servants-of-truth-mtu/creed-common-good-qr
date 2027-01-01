# Project memory

## Product intent & audience

- Offline-first Russian-language mutual-aid community app («взаимовыручка»), repo `creed-common-good-mtu` (originally from GitHub org servants-of-truth-mtu).
- Features: entry gated by a fathers' prayer key (credential reference; value never stored in memory or code), mutual-aid tab, teachings, 12 articles of the Nicene Creed, and «QR-обмен (Без сети)» tab for network-free phone-to-phone exchange.
- Audience: Russian-speaking faith community; all content and UI in Russian.

## Brand personality & voice

- Faith-based, creed-anchored tone; domain vocabulary includes «Передача Добра» and «Просьба о помощи».
- Trust and tamper-evidence matter: a "seal" derived from the Nicene Creed validates QR payloads.

## Visual design & UX direction

- Tab navigation: Взаимовыручка, Истина, Символ веры, QR-обмен; new features follow the existing tab pattern.
- QR tab has «Показать QR-код» / «Принять с другого телефона» sub-modes and a saved «Принятые» list on device.
- Mobile-first; desktop preview uses a paste-field fallback for QR input.
- Libraries: `qrcode.react` (offline SVG QR), `html5-qrcode` (camera scanner, camera permission required).
- OLED power-saving mode: header toggle «OLED Экономия заряда» switches the whole app (all tabs, cards, fields, lists, including the key-entry screen) to pure black `#000000` with light text; user choice persists on device and toggles back to light mode.

## Decisions, constraints & rationale

- QR exchange is fully offline: payload QR JSON (senderId, text) plus creed-based seal; seal verification rejects tampered codes with a clear message; valid items persist to localStorage.
- QR scanner auto-stops the camera (video stream fully stopped) immediately after the first successful scan to save battery.
- Deduplication in «Принятые»: entries with the same senderId + title + description are not saved again; user sees an "already saved" message on duplicate scan.
- «Очистить список» button removes all saved accepted entries.
- Full airplane-mode support: Service Worker precaches all app files (page, styles, JS, icons) on first open, serves them from cache offline, and falls back to the saved page for unknown offline routes; requires one first launch with internet.
- Entry prayer key serves as authentication/access control (secure reference only; never store the key value).
- Repo includes a Supabase migration for a help-requests table, though the QR flow is localStorage-only.
- html5-qrcode type signatures previously required adjustment; unused-variable lint warnings were cleaned up so builds pass with no errors or warnings.

## Open questions & assumptions

- Camera scanner assumed to use the rear camera; real-device behavior untested in preview.
- Whether accepted QR items should later sync to Supabase when online is undecided.
- Service Worker cache lifetime/update strategy beyond initial precache is untested.