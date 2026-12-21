// Lee la galería desde Firebase Firestore (REST API, sin dependencias externas)
// y devuelve etiquetas Open Graph reales para WhatsApp / redes sociales.

const PROJECT_ID = 'js-studio-3aef5';
const BASE_URL = 'https://voluble-starlight-71403b.netlify.app';

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Convierte URLs de Google Drive a formato directo compatible con WhatsApp
function normalizeOgImage(url) {
  if (!url) return '';
  const m = url.match(/(?:drive\.google\.com\/(?:thumbnail\?id=|uc\?.*id=|file\/d\/))([a-zA-Z0-9_-]+)/);
  if (m && m[1]) {
    return `https://lh3.googleusercontent.com/d/${m[1]}=w1200`;
  }
  return url;
}

export default async function handler(req) {
  const url = new URL(req.url);
  const slug = url.searchParams.get('slug') || url.pathname.split('/g/')[1]?.split('/')[0] || '';

  let title = 'JS Studio — Galería de Cliente';
  let description = 'Explora tu colección fotográfica en alta calidad, selecciona tus favoritas y descarga tus recuerdos.';
  let image = '';

  if (slug) {
    try {
      const firestoreUrl = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/galleries/${encodeURIComponent(slug)}`;
      const res = await fetch(firestoreUrl);
      if (res.ok) {
        const doc = await res.json();
        const f = doc.fields || {};
        if (f.title?.stringValue) title = f.title.stringValue;
        const cat = f.category?.stringValue || 'Colección';
        const date = f.date?.stringValue || '';
        description = date ? `${cat} · ${date} — JS Studio` : `${cat} — Colección de fotos de JS Studio`;
        if (f.coverUrl?.stringValue) image = normalizeOgImage(f.coverUrl.stringValue);
      }
    } catch (e) {
      // Si falla la lectura, usa los metadatos por defecto
    }
  }

  const targetUrl = `${BASE_URL}/?g=${encodeURIComponent(slug)}`;

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="JS Studio" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  ${image ? `
  <meta property="og:image" content="${escapeHtml(image)}" />
  <meta property="og:image:secure_url" content="${escapeHtml(image)}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:image" content="${escapeHtml(image)}" />` : ''}
  <meta property="og:url" content="${escapeHtml(BASE_URL + '/g/' + slug)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta http-equiv="refresh" content="0;url=${escapeHtml(targetUrl)}" />
  <script>window.location.replace(${JSON.stringify(targetUrl)});<\/script>
</head>
<body style="background:#0a0a0c;color:#f7f4ec;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;">
  <p>Abriendo galería...</p>
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: { 'content-type': 'text/html; charset=utf-8' }
  });
}