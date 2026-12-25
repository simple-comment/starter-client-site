# The Common Ground

A small, forkable neighborhood journal and a working example of [Simple Comment](https://github.com/rendall/simple-comment). Markdown goes in, regular HTML comes out. The only build dependency is [Marked](https://marked.js.org/). Readers can use the entire journal without JavaScript. Comments need JavaScript and a service you choose.

## Read it locally

Fork this repository, clone **your fork** and open its directory. With Node.js 22 or newer and npm installed, run

```sh
npm ci
npm run build
npm start
```

Open [the journal](http://127.0.0.1:8080/). After edits, run `npm run build` again and refresh. Run `npm test` to check generated links, title changes and embeds. Only `dist/` is published. Each build replaces it.

## Make it yours

1. Edit [site.json](site.json) for the name, place, author and navigation. Edit [the introduction](content/index.md) and [About](content/about.md). You can drop Examples by removing its navigation entry and `content/examples.md`.
2. Change the colors and type at the top of [assets/site.css](assets/site.css). Replace the village illustration and mark there or change their paths in [build.mjs](build.mjs) and [template.html](template.html).
3. Add a file like `content/blog/2027-01-03-first-frost.md` with this content.

   ```md
   # First frost

   The first footprints on the bridge belonged to a heron.
   ```

4. Rebuild. Your article appears in [the journal](content/blog) at `/blog/2027-01-03-first-frost/`. Use lowercase letters, digits and hyphens. Entries sort by filename, descending. A date prefix is optional. The first paragraph supplies the teaser. For a photo, add the file under `assets/` and an entry in [content/photos.json](content/photos.json) with its credit. Plain posts need neither.
5. Keep the filename when revising a headline. When replacing sample pages, update incoming links as well. Use only trusted Markdown since authors can include HTML.

## Connect comments

[Install Simple Comment](https://github.com/rendall/simple-comment/blob/master/docs/INSTALLATION.md) separately. A fresh fork makes **no requests to a comment service**. Start with one ordinary article.

1. In the **service**, [allow the publisher's exact origin](https://github.com/rendall/simple-comment/blob/master/docs/CONFIGURATION.md#allowed-origins-and-new-discussions) in `ALLOW_ORIGIN`, for example `https://news.example.org`. Include the scheme and any non-default port. Omit the path and trailing slash. Check first-visit creation and posting policy separately.
2. On the [tested service revision](https://github.com/rendall/simple-comment/tree/242de38a710b803ae4a31511f12f10a127168739), set its **build** variable `SIMPLE_COMMENT_API_URL` to `*/.netlify/functions` for independent hosting. The widget contacts its module’s origin. A fixed absolute service API URL also works. The relative value `/.netlify/functions` assumes the API lives on the page’s origin. [API choices](https://github.com/rendall/simple-comment/blob/master/docs/CONFIGURATION.md#choose-an-api-address)
3. Check the [service’s cookie mode](https://github.com/rendall/simple-comment/blob/master/docs/CONFIGURATION.md#partitioned-sessions) below and redeploy it after configuration changes.
4. In the **journal**, set the public build variable `COMMENT_SERVICE=https://comments.example.org` or change `comments.service` in [site.json](site.json). Use the service origin alone. Build variables override the file. Prefer deployment variables for a public reference so new forks start disconnected. Never put passwords, keys or tokens here.
5. Rebuild and visit an article signed out. Check that the stylesheet, module and API requests go to the intended service. Try a guest comment, reload and follow [the four examples](content/examples.md). If the widget is unavailable the article and links still work.

[comments.mjs](comments.mjs) contains the entire integration. The widget chooses each ordinary discussion from the **full browser address** in this version. Moving sites, adding a query or opening a new fragment address can change the conversation. Distinct addresses can also normalize to the same ID. Use a stable explicit selection when continuity matters.

- **Festival** · The programme and visitor page both select `winter-festival`. The journal story uses the ordinary default.
- **Noticeboard** · In Service Home choose **Discussions → Create discussion**, supply only a title and open **Use on website**. Copy the exact generated identifier, suffix included, into `NOTICEBOARD_ID` or `comments.noticeboard`, then rebuild. Without it the board stays disconnected. [Prepared-discussion guide](https://github.com/rendall/simple-comment/blob/master/docs/create-discussion.md)

## Publish

For an independent site, import your fork as a static project in Netlify. [netlify.toml](netlify.toml) sets Node 24, `npm run build` and the publish directory `dist`. Set the public variables for that deployment, authorize its final address on your own service and deploy. Other static hosts can run `npm ci && npm run build` and serve `dist/` with directory indexes.

- **Same origin** means identical scheme, host and port. The service recognizes its own origin. To keep Service Home at `/`, build with `SITE_PATH=/village` and your service origin. On a disposable service checkout, copy the **contents** of `dist/` into a new `src/static/village/` directory before the service build. Visit `/village/`. Keep the same website source and repeat the copy after rebuilding. Leave `SITE_PATH` unset for root hosting and `npm start`.
- **Same site, different origins** includes HTTPS siblings such as `news.example.org` and `comments.example.org`. Authorize the publisher separately. Same-site-only installations normally use the default strict session cookie.
- **Cross-site** includes unrelated domains and distinct Netlify projects. Use `PARTITIONED_COOKIES=true` on the service for these clients. Supporting browsers keep sessions separate by top-level site. Test the browsers you expect visitors to use. When switching an existing installation, [rotate the signing key with the mode change](https://github.com/rendall/simple-comment/blob/master/docs/MAINTENANCE.md#change-or-roll-back-the-cookie-mode).

See [verification notes](VERIFICATION.md) for what ran and what still requires a public service.

## Credits

The original code and stories use the [MIT license](LICENSE). Millbrook and its residents are fictional. The village illustration was generated for this example. [Fraunces](https://github.com/undercasetype/Fraunces) by the Fraunces Project Authors is bundled as Latin variable WOFF2 via Fontsource under the [SIL Open Font License](assets/Fraunces-OFL.txt).

The photographs retain the [Unsplash License](https://unsplash.com/license). Each story also credits the photographer.

| Photograph | Photographer |
| --- | --- |
| [Market lights](https://unsplash.com/photos/DjXpk-YBNrw) | Marwa Kombanezhuth |
| [Bicycle repair](https://unsplash.com/photos/d284XSho6gU) | Bohdan Kadun |
| [Sharing tomatoes](https://unsplash.com/photos/qgHGDbbSNm8) | Elaine Casap |
