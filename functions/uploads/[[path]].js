// Cloudflare Pages Function: /uploads/* (Serves uploaded assets from R2 bucket)
export async function onRequestGet(context) {
  const { params, env, next } = context;
  const path = Array.isArray(params.path) ? params.path.join('/') : (params.path || '');

  if (!env.BUCKET || !path) {
    return next();
  }

  try {
    // 1. Try direct path (e.g. products/filename.jpg)
    let object = await env.BUCKET.get(path);
    
    // 2. Try with uploads/ prefix if not found
    if (!object) {
      object = await env.BUCKET.get(`uploads/${path}`);
    }

    if (!object) {
      return next();
    }

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set('etag', object.httpEtag);
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    headers.set('Access-Control-Allow-Origin', '*');

    return new Response(object.body, { headers });
  } catch (err) {
    return next();
  }
}
