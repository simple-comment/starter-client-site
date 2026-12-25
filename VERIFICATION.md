# Verification for the first edition

[Browser run](https://github.com/simple-comment/starter-client-site/actions/runs/51717148623) · [Disposable test driver](https://github.com/simple-comment/starter-client-site/blob/6383bd9fcea672091404ee0eeaac39c21d5a2cfc/rehearsal.mjs) · [Setup](https://github.com/simple-comment/starter-client-site/blob/6383bd9fcea672091404ee0eeaac39c21d5a2cfc/.github/workflows/check.yml) · [Simple Comment 242de38](https://github.com/rendall/simple-comment/tree/242de38a710b803ae4a31511f12f10a127168739)

The GitHub runner used Node 24, Chrome 159 and a clean MongoDB 8 database. It built the real widget, Service Home and Functions. A local HTTPS server passed browser requests to those compiled handlers. It used synthetic identities, temporary credentials and a local certificate. No live comment data or hosted Netlify deployment was involved.

The publisher ran at `https://localhost:7443`. The stylesheet, JavaScript and observed API calls went to the service at `https://127.0.0.1:8443`. Its build used `*/.netlify/functions`. The browser retained secure, HttpOnly, partitioned guest sessions after reload. The same-origin check copied the publication under `src/static/village/` before the service build. Both arrangements used the same partitioned service.

| Check | Observed outcome |
| --- | --- |
| A · Two articles | Distinct comments survived reload and navigation. Changing only the festival headline kept the URL, ID and saved comment. The exact ID appears in [Examples](content/examples.md). |
| B · A fresh page | Added `content/blog/first-frost.md` and rebuilt. The ID was absent before the first visit by a clean browser. The service created it on that visit (HTTP 201). A guest posted and reloaded successfully. |
| C · Shared | Posted on the programme and on visitor information. Each page displayed the other contribution under `winter-festival`. |
| D · Prepared | The owner entered “Millbrook notices” in Service Home. **Use on website** supplied `millbrook-notices`. Opening the board left the discussion count unchanged. A guest posted and read the notice back. |
| Same origin | A new guest posted and reloaded at `/village/blog/2026-12-15-winter-holiday-festival/`. Its address produced a different default ID. The programme selected the original shared conversation. |
| Static pages | Checked images, headings and overflow at 320, 390, 768, 1024 and 1440 CSS pixels. Reviewed desktop, phone and article captures. The preview server resolved the journal’s directory URL. |

## Still to confirm on an independent public deployment

1. Choose an isolated service and the final publisher address. Follow the [connection instructions](README.md#connect-comments) and prepare the board on that installation.
2. Check the actual hosted asset and API destinations. Repeat the four short journeys with disposable comments, including a new file and a signed-out browser.
3. Check session persistence and blocked-service behavior on the intended browsers. The local Chrome result does not establish support in Safari, Firefox or browser privacy modes.

The disconnected reading copy is for product critique. It cannot accept comments. No hosting or service credentials belong in this repository.
