const source = 'https://github.com/HarshdipSaha/afterdark/releases/download/afterdark-media-v1/performance.mp4';
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'Range',
  'Access-Control-Expose-Headers': 'Accept-Ranges, Content-Length, Content-Range',
};

export default {
  async fetch(request) {
    if (new URL(request.url).pathname !== '/performance.mp4') return new Response(null, { status: 404 });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD, OPTIONS', ...cors } });
    }

    const headers = new Headers();
    for (const name of ['Range', 'If-Range']) {
      const value = request.headers.get(name);
      if (value) headers.set(name, value);
    }
    let upstream;
    try {
      upstream = await fetch(source, { method: request.method, headers, redirect: 'follow' });
    } catch {
      return new Response('The recording is temporarily unavailable.', { status: 502, headers: cors });
    }

    const outgoing = new Headers(cors);
    for (const name of ['Accept-Ranges', 'Content-Length', 'Content-Range', 'ETag', 'Last-Modified']) {
      const value = upstream.headers.get(name);
      if (value) outgoing.set(name, value);
    }
    if (upstream.status === 416) {
      upstream.body?.cancel().catch(() => {});
      outgoing.delete('Content-Length');
      return new Response(null, { status: 416, headers: outgoing });
    }
    if (upstream.status !== 200 && upstream.status !== 206) {
      upstream.body?.cancel().catch(() => {});
      return new Response('The recording is temporarily unavailable.', { status: 502, headers: cors });
    }

    outgoing.set('Content-Type', 'video/mp4');
    outgoing.set('Cache-Control', 'public, max-age=3600');
    return new Response(request.method === 'HEAD' ? null : upstream.body, { status: upstream.status, headers: outgoing });
  },
};
