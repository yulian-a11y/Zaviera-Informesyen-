const fs = require('fs');
const SITUS = 'https://zaviera.netlify.app';
const data = JSON.parse(fs.readFileSync('articles.json', 'utf8').trim() || '[]');
const e = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const alamat = [SITUS + '/'];

for (const a of data) {
  if (!/^[a-z0-9-]+$/.test(a.id)) continue;
  const url = `${SITUS}/berita/${a.id}/`;
  const foto = /^assets\/img\/[\w-]+\.(jpg|png|webp)$/.test(a.gambar || '') ? '/' + a.gambar : '';
  const tanggal = new Date(a.terbit).toLocaleDateString('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' });
  const sumber = (a.sumber || []).map((s) => /^https?:\/\//i.test(s.url || '')
    ? `<li><a href="${e(s.url)}" rel="noopener noreferrer">${e(s.nama || s.url)}</a></li>`
    : `<li>${e(s.nama)}</li>`).join('');
  fs.mkdirSync(`berita/${a.id}`, { recursive: true });
  fs.writeFileSync(`berita/${a.id}/index.html`, `<!doctype html>
<html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(a.judul)} | Zaviera Information</title>
<meta name="description" content="${e(a.ringkasan)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article">
<meta property="og:title" content="${e(a.judul)}">
<meta property="og:description" content="${e(a.ringkasan)}">
<meta property="og:url" content="${url}">
${foto ? `<meta property="og:image" content="${SITUS}${foto}">` : ''}
<link rel="stylesheet" href="/styles.css"></head><body>
<header><div class="wrap atas"><a class="logo" href="/">Zaviera <b>Information</b></a></div></header>
<main class="wrap"><article id="baca">
<p><a href="/">Kembali ke beranda</a></p>
<span class="label">${e(a.kanal)}</span><h1>${e(a.judul)}</h1><p><small>${e(tanggal)}</small></p>
${foto ? `<img class="gambar" src="${foto}" alt="${e(a.alt)}">` : ''}
${(a.isi || []).map((p) => `<p>${e(p)}</p>`).join('\n')}
${a.tagar?.length ? `<p class="label">${a.tagar.map((t) => '#' + e(t)).join(' ')}</p>` : ''}
${sumber ? `<aside class="sumber"><h2>Sumber</h2><ul>${sumber}</ul></aside>` : ''}
</article></main></body></html>`);
  alamat.push(url);
}
fs.writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${alamat.map((u) => `<url><loc>${u}</loc></url>`).join('')}</urlset>`);
fs.writeFileSync('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITUS}/sitemap.xml\n`);
