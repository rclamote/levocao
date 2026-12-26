const { attributes: imageAttributes } = require('../photo-thumbnails');
const HOME_LIMIT = 6;

function escapeHtml(value) {
  return String(value || '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
}

function slugify(name) {
  return String(name || 'local').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'local';
}

function safePhoto(value) {
  try {
    const url = new URL(value, 'https://levocao.pt');
    return url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

const englishTypes = {
  'Comer & Beber': 'Food & Drink', Praias: 'Beaches', Alojamentos: 'Accommodation',
  'Espaços comerciais': 'Shops', 'Soltar o cão': 'Off-leash areas',
  'Passear com o cão': 'Dog walks', Experiências: 'Experiences'
};

function card(place, lang, confirmations) {
  const name = escapeHtml(place.name);
  const city = escapeHtml(place.locality || place.municipality || place.city);
  const type = escapeHtml(lang === 'en' ? (englishTypes[place.type] || '') : place.type);
  const rawPhoto = place.photo_url && safePhoto(place.photo_url);
  const photo = rawPhoto ? '<img ' + imageAttributes(rawPhoto, 'card') + ' alt="" loading="lazy" decoding="async" class="h-full w-full object-cover">' : '';
  const count = confirmations > 0
    ? ' · ' + confirmations + (lang === 'en' ? (confirmations === 1 ? ' confirmation' : ' confirmations') : (confirmations === 1 ? ' confirmação' : ' confirmações'))
    : '';
  const href = (lang === 'en' ? '/en' : '') + '/local/' + encodeURIComponent(slugify(place.name) + '-' + place.id);

  return '<article class="bg-white rounded-2xl border border-sand shadow-sm overflow-hidden">'
    + '<a href="' + href + '" class="block text-inherit no-underline">'
    + '<div class="aspect-[7/3] bg-sand/50 flex items-center justify-center" aria-hidden="true">'
    + (photo || '<span class="text-3xl">📍</span>') + '</div>'
    + '<div class="p-4"><p class="text-xs text-sage font-semibold mb-1">' + type + escapeHtml(count) + '</p>'
    + '<h3 class="font-display font-bold text-xl leading-tight">' + name + '</h3>'
    + '<p class="text-bark/55 text-sm mt-1">' + city + '</p></div></a></article>';
}

function injectHomeCards(html, places, voteCounts, lang) {
  const eligible = places.filter((place) => place.name && Number.isSafeInteger(Number(place.id)));
  const recent = eligible.slice(0, HOME_LIMIT);
  const recentIds = new Set(recent.map((place) => String(place.id)));
  const mostConfirmed = eligible.filter((place) => !recentIds.has(String(place.id)) && voteCounts.get(String(place.id)) > 0)
    .sort((a, b) => voteCounts.get(String(b.id)) - voteCounts.get(String(a.id)) || Number(b.id) - Number(a.id))
    .slice(0, HOME_LIMIT);
  for (const [id, items] of [['cards-recent', recent], ['cards-top', mostConfirmed]]) {
    const start = '<div id="' + id + '" class="home-place-grid grid gap-4">';
    html = html.replace(start + '</div>', () => start + items.map((place) => card(place, lang, voteCounts.get(String(place.id)))).join('') + '</div>');
  }
  return html;
}

async function renderHomeCards(html, lang) {
  const url = process.env.SUPABASE_URL || html.match(/const\s+SUPABASE_URL\s*=\s*['"]([^'"]+)['"]/)?.[1];
  const apikey = process.env.SUPABASE_ANON_KEY || html.match(/const\s+SUPABASE_ANON_KEY\s*=\s*['"]([^'"]+)['"]/)?.[1];
  if (!url || !apikey) throw new Error('Public catalog config unavailable');
  const signal = AbortSignal.timeout(4500);

  const get = async (table, query) => {
    const endpoint = new URL('/rest/v1/' + table, url);
    endpoint.search = new URLSearchParams(query);
    const response = await fetch(endpoint, { headers: { apikey, Authorization: 'Bearer ' + apikey }, signal });
    if (!response.ok) throw new Error('Public catalog returned ' + response.status);
    return response.json();
  };

  const confirmations = async () => {
    const counts = new Map();
    const pageSize = 500;
    for (let offset = 0; offset < 10000; offset += pageSize) {
      const rows = await get('place_confirmations', {
        select: 'place_id', vote_type: 'eq.yes', order: 'place_id.asc', offset, limit: pageSize
      });
      for (const row of rows) {
        const id = String(row.place_id);
        counts.set(id, (counts.get(id) || 0) + 1);
      }
      if (rows.length < pageSize) return counts;
    }
    throw new Error('Confirmation listing exceeded the rendering limit');
  };

  const [places, votes] = await Promise.all([
    get('places', {
      select: 'id,name,locality,municipality,city,type,photo_url,created_at',
      is_active: 'eq.true', order: 'created_at.desc.nullslast,id.desc'
    }),
    confirmations().catch((error) => {
      console.warn('Homepage confirmation ranking unavailable:', error.message);
      return null;
    })
  ]);
  if (!Array.isArray(places) || !places.length) throw new Error('No public places returned');
  return { html: injectHomeCards(html, places, votes || new Map(), lang), complete: votes !== null };
}

module.exports = { renderHomeCards, injectHomeCards };
