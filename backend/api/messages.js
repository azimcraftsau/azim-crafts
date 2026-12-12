// Cloudflare Pages Function: /api/messages (Cloudflare D1 SQL Handler)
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

export async function onRequestGet(context) {
  try {
    const { request, env } = context;
    if (!(await isAdminAuthorized(request, env))) {
      return unauthorizedResponse('Unauthorized. Admin authentication required to view messages.');
    }
    if (!env.DB) {
      return new Response(JSON.stringify([]), {
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const { results } = await env.DB.prepare(
      'SELECT * FROM messages ORDER BY id DESC'
    ).all();

    const mapped = (results || []).map(m => ({
      ...m,
      read: Boolean(m.is_read),
      replied: Boolean(m.is_replied)
    }));

    return new Response(JSON.stringify(mapped), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

export async function onRequestPost(context) {
  try {
    const { request, env } = context;
    const m = await request.json();

    if (env.DB) {
      await env.DB.prepare(`
        INSERT OR REPLACE INTO messages (
          id, name, email, subject, message, date, is_read, is_replied, priority, reply_text
        ) VALUES (
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        )
      `).bind(
        m.id, m.name, m.email, m.subject, m.message, m.date || 'Today',
        m.read ? 1 : 0, m.replied ? 1 : 0, m.priority || 'medium', m.replyText || ''
      ).run();
    }

    return new Response(JSON.stringify({ success: true, message: m }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

export async function onRequestPut(context) {
  try {
    const { request, env } = context;
    if (!(await isAdminAuthorized(request, env))) {
      return unauthorizedResponse();
    }
    const { id, read, replied, replyText } = await request.json();

    if (env.DB && id) {
      await env.DB.prepare(`
        UPDATE messages SET is_read = ?, is_replied = ?, reply_text = ? WHERE id = ?
      `).bind(read ? 1 : 0, replied ? 1 : 0, replyText || '', id).run();
    }

    return new Response(JSON.stringify({ success: true, id }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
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
      await env.DB.prepare('DELETE FROM messages WHERE id = ?').bind(id).run();
    }

    return new Response(JSON.stringify({ success: true, deletedId: id }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
