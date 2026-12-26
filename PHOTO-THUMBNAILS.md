# Public photo thumbnails (preview)
- Home public dog avatars use 256 px and place cards/guide thumbnails use 640 px, Vercel native image optimization.
- Original Supabase files, links, admin forms, detail photos, and private explorer profiles are unchanged. Existing public object paths only (no signed URLs). The browser falls back once to the original if optimization is unavailable. External and local images stay unchanged.
- The optimizer on a cache miss retrieves an original and caches a smaller rendition. Because these are existing public images, the CDN may retain a public rendition according to the source cache policy; no private paths/signed URLs are sent. Profile removal must remove the source; cache invalidation may be necessary if a public photo is erased.
- Small, stable set of dimensions/quality, no cache-busting parameters. No database or storage migration; no paid plan change.
- Check Supabase Usage / Cached Egress and Vercel Image Optimization / Fast Data Transfer after release. Existing quota overages do not disappear when traffic slows.
- Verify optimized endpoint returns actual images in preview and signed-out homepage/list/guide cards and detail image remain visible before merging.
