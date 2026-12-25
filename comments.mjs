// The only settings a publisher needs are public. Keep credentials on the service.
export function comments(path, settings) {
  const article = path.startsWith('/blog/') && path !== '/blog/'
  const festival = ['/festival/', '/festival/visit/'].includes(path)
  const board = path === '/noticeboard/'
  if (!article && !festival && !board) return { style: '', section: '' }

  const service = settings.service
  const discussion = festival ? 'winter-festival' : board ? settings.noticeboard : ''
  if (!service || (board && !discussion)) {
    const message = !service
      ? 'To open comments, set the public comment service address in site.json and rebuild.'
      : 'To open this board, add the discussion ID from Use on website to site.json and rebuild.'
    return {
      style: '',
      section: `<aside class="conversation"><h2>Conversation</h2><p>${message}</p></aside>`
    }
  }

  // The standard embed selects the discussion for every ordinary article.
  // Only the two festival pages and the prepared noticeboard override it.
  const select = discussion ? `
    <script type="module">
      window.setSimpleCommentDiscussion?.("${discussion}")
    </script>` : ''

  return {
    style: `<link rel="stylesheet" href="${service}/css/simple-comment-style.css">`,
    section: `<section class="conversation" aria-label="Conversation">
    <h2>Conversation</h2>
    <div id="simple-comment"></div>
    <p class="unavailable">Comments haven’t loaded. You can still read this page.</p>
    <script type="module" src="${service}/js/simple-comment.js"></script>${select}
  </section>`
  }
}
