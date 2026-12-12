async function isAdminAuthorized(request, env) {
  const authHeader = request.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice(7).trim();
  if (!token || token.length < 15) return false;
  if (env.DB) {
    try {
      const sess = await env.DB.prepare('SELECT user_id FROM admin_active_sessions WHERE token = ?')
        .bind(token)
        .first();
      return Boolean(sess);
    } catch {
      return false;
    }
  }
  return true;
}

function unauthorizedResponse(errorMsg = 'Unauthorized. Admin authentication required.') {
  return new Response(JSON.stringify({ success: false, error: errorMsg }), {
    status: 401,
    headers: { 'Content-Type': 'application/json' }
  });
}

function getPosterForVideo(videoPath) {
  if (!videoPath || typeof videoPath !== 'string') return '';
  const match = videoPath.match(/^\/(desktop banner|mobile banner)\/video(\d+)\.mp4/i);
  if (!match) return '';
  return `/${match[1]}/poster${match[2]}.webp`;
}

// Cloudflare Pages Function: /api/banners (Cloudflare D1 SQL Handler)
export async function onRequestGet(context) {
  try {
    const { request, env } = context;
    const url = new URL(request.url);
    const cacheControl = url.searchParams.has('_t') || url.searchParams.has('fresh')
      ? 'no-store'
      : 'public, max-age=30, s-maxage=60, stale-while-revalidate=300';

    if (!env.DB) {
      return new Response(JSON.stringify({ success: true, data: [] }), {
        headers: { 'Content-Type': 'application/json', 'Cache-Control': cacheControl }
      });
    }

    const { results } = await env.DB.prepare(
      'SELECT * FROM banner_slides ORDER BY slide_order ASC'
    ).all();

    const mapped = (results || []).map(b => ({
      id: b.id,
      title: b.title,
      subtitle: b.subtitle,
      badgeText: b.badge_text,
      btnText: b.btn_text,
      targetProductId: b.target_product_id,
      desktopVideo: b.desktop_video,
      desktopPoster: b.desktop_poster || getPosterForVideo(b.desktop_video),
      mobileVideo: b.mobile_video,
      mobilePoster: b.mobile_poster || getPosterForVideo(b.mobile_video) || getPosterForVideo(b.desktop_video),
      active: b.active !== undefined ? (b.active === 1 || b.active === true || b.active === '1') : true,
      slide_order: b.slide_order
    }));

    return new Response(JSON.stringify({ success: true, data: mapped }), {
      headers: { 'Content-Type': 'application/json', 'Cache-Control': cacheControl }
    });
  } catch (err) {
    return new Response(JSON.stringify({ success: false, error: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

export async function onRequestPost(context) {
  try {
    const { request, env } = context;
    if (!(await isAdminAuthorized(request, env))) {
      return unauthorizedResponse();
    }
    const body = await request.json();

    if (!env.DB) {
      return new Response(JSON.stringify({ success: true, data: body }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const slides = Array.isArray(body) ? body : (body.slides || [body]);

    if (Array.isArray(body)) {
      await env.DB.prepare('DELETE FROM banner_slides').run();
    }

    for (let i = 0; i < slides.length; i++) {
      const b = slides[i];
      if (!b || !b.id) continue;
      await env.DB.prepare(`
        INSERT OR REPLACE INTO banner_slides (
          id, title, subtitle, badge_text, btn_text, target_product_id,
          desktop_video, mobile_video, active, slide_order
        ) VALUES (
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        )
      `).bind(
        String(b.id),
        b.title || '',
        b.subtitle || '',
        b.badgeText || b.badge_text || '',
        b.btnText || b.btn_text || 'Shop Now',
        b.targetProductId || b.target_product_id || '',
        b.desktopVideo || b.desktop_video || '',
        b.mobileVideo || b.mobile_video || '',
        b.active !== undefined ? (b.active ? 1 : 0) : 1,
        b.slide_order !== undefined ? b.slide_order : i
      ).run();
    }

    return new Response(JSON.stringify({ success: true, data: slides }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err) {
    return new Response(JSON.stringify({ success: false, error: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

export async function onRequestPut(context) {
  return onRequestPost(context);
}

export async function onRequestDelete(context) {
  try {
    const { request, env } = context;
    if (!(await isAdminAuthorized(request, env))) {
      return unauthorizedResponse();
    }
    const url = new URL(request.url);
    const id = url.searchParams.get('id');

    if (env.DB && id) {
      await env.DB.prepare('DELETE FROM banner_slides WHERE id = ?').bind(String(id)).run();
    }

    return new Response(JSON.stringify({ success: true, deletedId: id }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err) {
    return new Response(JSON.stringify({ success: false, error: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
