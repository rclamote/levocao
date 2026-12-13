const fs = require('fs');
const path = require('path');
const { renderHomeCards } = require('../lib/homepage-cards');

module.exports = async function handler(_req, res) {
  let html;
  try {
    html = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
  } catch (error) {
    console.error('Homepage template unavailable:', error.message);
    return res.status(503).end('Temporariamente indisponível');
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  try {
    const result = await renderHomeCards(html, 'pt');
    res.setHeader('Cache-Control', result.complete ? 'public, s-maxage=300, stale-while-revalidate=900' : 'no-store');
    return res.status(200).end(result.html);
  } catch (error) {
    console.warn('Homepage places unavailable:', error.message);
    res.setHeader('Cache-Control', 'no-store');
    // Keep the public guides and interactive application available on a catalog outage.
    return res.status(200).end(html);
  }
};
