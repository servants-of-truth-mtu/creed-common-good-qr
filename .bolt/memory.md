# Project memory

## Product intent & audience

- Offline-first Russian-language mutual-aid community app («взаимовыручка») from GitHub org servants-of-truth-mtu, now replicated locally (repo: `creed-common-good-mtu`).
- Features: entry gated by a fathers' prayer key, mutual-aid tab, teachings, 12 articles of the Nicene Creed, and new «QR-обмен (Без сети)» tab for phone-to-phone exchange without network.
- Audience: Russian-speaking faith community; content and UI entirely in Russian.

## Brand personality & voice

- Faith-based, creed-anchored tone; concepts like «Передача Добра» (passing on good) and «Просьба о помощи» (request for help) define the domain vocabulary.
- Trust and tamper-evidence matter: a "seal" derived from the Nicene Creed foundation validates payloads.

## Visual design & UX direction

- App uses a tab navigation (Взаимовыручка, Истина, Символ веры, QR-обмен); new features follow the existing tab pattern.
- QR tab has two sub-modes: «Показать QR-код» and «Принять с другого телефона», with a saved «Принятые» list on device.
- Mobile-first (QR shown on phone, camera scanning on real devices); desktop preview uses paste field fallback.
- Uses `qrcode.react` (QRCodeSVG, rendered offline) and `html5-qrcode` (camera scanner; requires camera permission).

## Decisions, constraints & rationale

- Full offline operation for QR exchange: no network; payloads carried as QR JSON (senderId, text) plus creed-based seal.
- Seal verification rejects tampered/invalid codes with a clear message; valid ones persist to localStorage.
- Repo structure includes Supabase migration for a help-requests table, though QR flow is localStorage-only.
- Entry uses a prayer key as authentication/access control — treat as a credential reference (never store the key value in memory or code comments).
- Build verified compiling after adding the tab; html5-qrcode type signatures required adjustment.

## Open questions & assumptions

- Camera scanner assumed to use the rear camera; untested on real devices in preview.
- Assumed public repo access was sufficient for replication; authenticated GitHub API still unaddressed if more org data is needed later.
- Whether accepted QR items should later sync to Supabase when online is undecided.