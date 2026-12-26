/* Public catalogue thumbnails: Vercel caches small, resized images.
 * Original URLs and stored files are unchanged. Only the public storage paths
 * from this project's exact host are eligible; no signed URLs or other hosts.
 */
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LevocaoPhotos = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  const HOST = 'mezeuxfoblyodjfaooan.supabase.co';
  const CONFIG = Object.freeze({ avatar: { width: 256, quality: 65, bucket: 'dog-explorer-photos' },
    card: { width: 640, quality: 70, bucket: 'place-photos' } });
  const escape = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);

  function thumbnailUrl(source, kind) {
    const cfg = CONFIG[kind];
    if (!cfg || typeof source !== 'string' || !source) return source || '';
    let url;
    try { url = new URL(source); } catch { return source; }
    const prefix = '/storage/v1/object/public/' + cfg.bucket + '/';
    if (url.protocol !== 'https:' || url.hostname !== HOST || url.port || url.username || url.password ||
        url.search || url.hash || !url.pathname.startsWith(prefix) ||
        !/\.(?:jpe?g|png|webp)$/i.test(url.pathname) ||
        /%2f|%5c|%2e/i.test(url.pathname)) return source;
    return '/_vercel/image?url=' + encodeURIComponent(url.href) + '&w=' + cfg.width + '&q=' + cfg.quality;
  }

  function attributes(source, kind) {
    const opt = thumbnailUrl(source, kind);
    if (!opt || opt === source) return 'src="' + escape(source) + '"';
    return 'src="' + escape(opt) + '" data-original-src="' + escape(source) +
      '" onerror="this.onerror=null;this.src=this.dataset.originalSrc"';
  }
  return Object.freeze({ thumbnailUrl, attributes });
});
