// Reads the preview image and description from an event's own website
async function getMeta(pageUrl) {
  const out = { image: '', description: '' };
  try {
    const res = await fetch(pageUrl, {
      signal: AbortSignal.timeout(6000),
      headers: { 'User-Agent': 'Mozilla/5.0 (Scoodle student project)' },
    });
    const html = (await res.text()).slice(0, 200000);

    const pick = (prop) => {
      const a = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]+content=["']([^"']*)["']`, 'i'));
      const b = html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+(?:property|name)=["']${prop}["']`, 'i'));
      return (a || b || [])[1] || '';
    };

    const img = pick('og:image') || pick('twitter:image');
    if (img) {
      const full = new URL(img, pageUrl).href;
      if (/^https?:\/\//i.test(full)) out.image = full;
    }

    out.description = (pick('og:description') || pick('description'))
      .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'")
      .replace(/[<>]/g, '').trim().slice(0, 400);
  } catch (err) {
    // site blocked us or timed out: caller uses a fallback
  }
  return out;
}

module.exports = getMeta;