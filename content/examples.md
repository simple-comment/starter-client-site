# Four ways to follow a conversation

If comments are connected, try these short walks through the journal. Otherwise, [connect a copy of the site](https://github.com/simple-comment/starter-client-site#connect-comments) first. Use a test name and leave out personal details.

## A · A conversation for each story

Leave a comment on [the festival story](/blog/2026-12-15-winter-holiday-festival/), then visit [the repair café](/blog/2026-09-12-saturday-at-the-repair-cafe/). Go back and reload the first page. Your comment belongs to the first story. Both pages use the same [standard embed](https://github.com/simple-comment/starter-client-site/blob/master/comments.mjs).

Here’s the route we recorded with Simple Comment [242de38](https://github.com/rendall/simple-comment/tree/242de38a710b803ae4a31511f12f10a127168739) on our local test website.

1. [Markdown file](https://github.com/simple-comment/starter-client-site/blob/master/content/blog/2026-12-15-winter-holiday-festival.md) · `content/blog/2026-12-15-winter-holiday-festival.md`
2. [Published page](/blog/2026-12-15-winter-holiday-festival/) · `/blog/2026-12-15-winter-holiday-festival/`
3. Discussion at `https://localhost:7443` · `https-localhost-7443-blog-2026-12-15-winter-holiday-festival`

That widget uses the full address. Changing just the headline keeps the conversation. Changing domains or adding a query or fragment can select a different one. [More about connecting pages](https://github.com/rendall/simple-comment/issues/566).

## B · A page nobody has visited

Try this in your fork. Add `content/blog/first-frost.md` with a heading and a paragraph, then rebuild. Visit `/blog/first-frost/` while signed out. Post as a guest if allowed, and reload.

The [build](https://github.com/simple-comment/starter-client-site/blob/master/build.mjs) turns the file into a page with the [shared template](https://github.com/simple-comment/starter-client-site/blob/master/template.html) before anyone visits. A dynamic site could generate a page when requested. Either way, the service can start the discussion on that first visit, even if its owner has never seen the new address. Posting and registration have separate rules.

## C · Two pages, one festival

Ask a question on [the programme](/festival/), then open [visitor information](/festival/visit/). Both pages select `winter-festival` in the [module following the widget](https://github.com/simple-comment/starter-client-site/blob/master/comments.mjs). Change that selection to open a different conversation. The festival story still has its own.

## D · A noticeboard prepared in advance

Visit the [noticeboard](/noticeboard/). Its owner can [prepare a discussion](https://github.com/rendall/simple-comment/blob/master/docs/create-discussion.md) in Service Home, even when automatic creation is off. Copy the exact ID from **Use on website** into [the public settings](https://github.com/simple-comment/starter-client-site/blob/master/site.json), including any suffix. Choosing an ID grants no extra permissions.
