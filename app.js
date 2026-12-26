'use strict';

// Lapisan cadangan anti-clickjacking (GitHub Pages tidak bisa mengirim header).
if (window.top !== window.self) {
  document.documentElement.textContent = 'Buka Zaviera Information langsung di tab peramban.';
  throw new Error('Halaman dibingkai');
}

const KANAL = ['Terbaru', 'AI Indonesia', 'Global', 'Kebijakan', 'Riset', 'Bisnis', 'Opini'];
const $ = (id) => document.getElementById(id);
let artikel = [];

// Semua teks dipasang lewat textContent, tidak pernah diurai sebagai HTML.
function el(tag, teks, kelas) {
  const node = document.createElement(tag);
  if (teks) node.textContent = teks;
  if (kelas) node.className = kelas;
  return node;
}

function tautan(teks, hash) {
  const a = el('a', teks);
  a.href = hash;
  return a;
}

const format = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric', month: 'long', year: 'numeric',
  hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta'
});

function waktu(iso) {
  const t = el('time', format.format(new Date(iso)) + ' WIB');
  t.dateTime = iso;
  return t;
}

// Hanya gambar lokal di assets/img/ yang diterima.
function gambar(a) {
  if (!/^assets\/img\/[\w-]+\.(jpg|png|webp)$/.test(a.gambar || '')) {
    const kosong = el('span', '', 'gambar');
    kosong.setAttribute('aria-hidden', 'true');
    return kosong;
  }
  const img = el('img', '', 'gambar');
  img.src = a.gambar;
  img.alt = a.alt || '';
  img.loading = 'lazy';
  return img;
}

function kartu(a, { foto = true, ringkas = false, kelas = '' } = {}) {
  const box = el('article', '', 'kartu ' + kelas);
  if (foto) box.append(gambar(a));
  const h = el('h3');
  h.append(tautan(a.judul, '#a=' + a.id));
  box.append(el('span', a.kanal, 'label'), h);
  if (ringkas) box.append(el('p', a.ringkasan));
  const kecil = el('small');
  kecil.append(waktu(a.terbit));
  box.append(kecil);
  return box;
}

function daftarSumber(sumber) {
  const ul = el('ul');
  for (const s of sumber) {
    const li = el('li');
    // Hanya tautan http(s) yang dijadikan tautan.
    if (/^https?:\/\//i.test(s.url || '')) {
      const x = tautan(s.nama || s.url, s.url);
      x.target = '_blank';
      x.rel = 'noopener noreferrer';
      li.append(x);
    } else li.textContent = s.nama || '';
    ul.append(li);
  }
  const box = el('aside', '', 'sumber');
  box.append(el('h2', 'Sumber'), ul);
  return box;
}

function tampilkanArtikel(a) {
  const kembali = el('p');
  kembali.append(tautan('Kembali ke beranda', '#'));
  const info = el('p');
  info.append(waktu(a.terbit));
  const teks = el('div');
  teks.append(kembali, el('span', a.kanal, 'label'), el('h1', a.judul), info, gambar(a),
    ...a.isi.map((p) => el('p', p)));
  const sumber = Array.isArray(a.sumber) ? a.sumber : [];
  $('baca').classList.toggle('ada-sumber', sumber.length > 0);
  $('baca').replaceChildren(teks, ...(sumber.length ? [daftarSumber(sumber)] : []));
}

function render() {
  const p = new URLSearchParams(location.hash.slice(1));
  const dibaca = artikel.find((a) => a.id === p.get('a'));
  const kanal = KANAL.includes(p.get('kanal')) ? p.get('kanal') : 'Terbaru';
  const q = $('q').value.trim().toLowerCase();

  $('baca').hidden = !dibaca;
  $('beranda').hidden = Boolean(dibaca);
  $('status').textContent = '';
  document.title = dibaca ? dibaca.judul + ' | Zaviera Information' : 'Zaviera Information';
  for (const a of $('nav').children) {
    if (!dibaca && a.textContent === kanal) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  if (dibaca) return tampilkanArtikel(dibaca);

  const hasil = artikel.filter((a) =>
    (kanal === 'Terbaru' || a.kanal === kanal) &&
    (a.judul + ' ' + a.ringkasan).toLowerCase().includes(q));
  if (!hasil.length) {
    $('beranda').hidden = true;
    $('status').textContent = artikel.length
      ? 'Tidak ada berita yang cocok. Coba kata kunci atau kanal lain.'
      : 'Belum ada berita.';
    return;
  }

  const [utama, ...sisa] = hasil;
  const opini = sisa.filter((a) => a.kanal === 'Opini');
  const berita = sisa.filter((a) => a.kanal !== 'Opini');

  $('utama').replaceChildren(kartu(utama, { ringkas: true, kelas: 'utama' }));
  $('terkini').replaceChildren(...sisa.slice(0, 5).map((a) => {
    const li = el('li');
    li.append(kartu(a, { foto: false }));
    return li;
  }));
  $('grid-a').replaceChildren(...berita.slice(0, 4).map((a) => kartu(a)));
  $('grid-b').replaceChildren(...berita.slice(4).map((a) => kartu(a)));
  $('opini').replaceChildren(...opini.map((a) => kartu(a, { foto: false, ringkas: true })));

  $('terkini').parentElement.hidden = !sisa.length;
  document.querySelector('.hero').classList.toggle('sendiri', !sisa.length);
  $('grid-a').parentElement.hidden = !berita.length;
  $('grid-b').parentElement.hidden = berita.length <= 4;
  $('opini-box').hidden = !opini.length;
  $('fokus').hidden = kanal !== 'Terbaru' || Boolean(q);
}

const sah = (a) =>
  a && /^[a-z0-9-]+$/.test(a.id) && KANAL.includes(a.kanal) &&
  typeof a.judul === 'string' && typeof a.ringkasan === 'string' &&
  !Number.isNaN(Date.parse(a.terbit)) && Array.isArray(a.isi);

async function mulai() {
  $('tanggal').textContent = new Intl.DateTimeFormat('id-ID', { dateStyle: 'full', timeZone: 'Asia/Jakarta' }).format(new Date());
  for (const id of ['nav', 'nav-kaki']) {
    $(id).append(...KANAL.map((k) => tautan(k, '#kanal=' + encodeURIComponent(k))));
  }
  try {
    const res = await fetch('articles.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    artikel = (await res.json()).filter(sah).sort((a, b) => Date.parse(b.terbit) - Date.parse(a.terbit));
  } catch {
    $('status').textContent = 'Berita gagal dimuat. Periksa koneksi lalu muat ulang halaman.';
    return;
  }
  if (artikel[0]) {
    $('ticker').replaceChildren(el('strong', 'Berita utama'), tautan(artikel[0].judul, '#a=' + artikel[0].id));
  }
  window.addEventListener('hashchange', () => {
    if (location.hash === '#konten') return;
    render();
    window.scrollTo(0, 0);
  });
  $('q').addEventListener('input', () => {
    if (location.hash.startsWith('#a=')) history.replaceState(null, '', '#');
    render();
  });
  $('cari').addEventListener('submit', (e) => e.preventDefault());
  render();
}

mulai();
