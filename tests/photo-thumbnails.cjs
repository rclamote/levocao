const assert = require('node:assert/strict');
const fs = require('node:fs');
const { thumbnailUrl, attributes } = require('../photo-thumbnails');
const origin = 'https://mezeuxfoblyodjfaooan.supabase.co/storage/v1/object/public/';
const dog = origin + 'dog-explorer-photos/abc/test.jpg';
const place = origin + 'place-photos/test.jpeg';
const avatar = new URL(thumbnailUrl(dog,'avatar'), 'https://levocao.pt');
assert.equal(avatar.pathname,'/_vercel/image');
assert.equal(avatar.searchParams.get('url'),dog);
assert.equal(avatar.searchParams.get('w'),'256');
assert.equal(avatar.searchParams.get('q'),'65');
const card = new URL(thumbnailUrl(place,'card'), 'https://levocao.pt');
assert.equal(card.searchParams.get('w'),'640');
assert.equal(card.searchParams.get('q'),'70');
for (const unsafe of ['/mac.jpg','data:image/png;base64,abc', 'https://example.com/photo.jpg',
 origin+'other-bucket/test.jpeg',place+'?token=private',place+'#fragment',origin+'place-photos/test.svg',
 'https://mezeuxfoblyodjfaooan.supabase.co.evil.example/storage/v1/object/public/place-photos/test.jpg',
 origin+'place-photos/%2e%2e%2fprivate.jpg', dog]) {
 assert.equal(thumbnailUrl(unsafe,'card'),unsafe);
}
assert(attributes(dog,'avatar').includes('data-original-src="'+dog+'"'));
assert(attributes(dog,'avatar').includes('onerror="this.onerror=null;this.src=this.dataset.originalSrc"'));
assert(!attributes('/mac.jpg','avatar').includes('onerror'));
assert(!attributes('https://example.com/" onerror="evil','card').includes('" onerror="evil'));
const cfg = JSON.parse(fs.readFileSync(require.resolve('../vercel.json'), 'utf8')).images;
assert.deepEqual(cfg.sizes,[256,640]);
assert.equal(cfg.dangerouslyAllowSVG,false);
let pathRegex=new RegExp(cfg.remotePatterns[0].pathname);
assert(pathRegex.test(new URL(dog).pathname)); assert(pathRegex.test(new URL(place).pathname));
assert(!pathRegex.test('/storage/v1/object/sign/dog-explorer-photos/test.jpg'));
assert(!pathRegex.test('/storage/v1/object/public/private/test.jpg'));
const html=fs.readFileSync(require.resolve('../index.html'),'utf8');
assert(html.includes('LevocaoPhotos.attributes(photo, \'avatar\')'));
assert(html.includes('LevocaoPhotos.attributes(photoUrl, \'card\')'));
assert(html.includes('<img src="${photoUrl}" alt="${loc.name}" class="absolute inset-0 w-full h-full object-cover" />')); // full fiche, unchanged
assert(fs.readFileSync(require.resolve('../lib/homepage-cards.js'),'utf8').includes("imageAttributes(rawPhoto, 'card')"));
assert(fs.readFileSync(require.resolve('../api/guide.js'),'utf8').includes("imageAttributes(image, 'card')"));
console.log('Thumbnail URL, privacy allowlist, fallback, page integrations and original detail photo: PASS');
