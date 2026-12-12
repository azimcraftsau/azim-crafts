// Cloudflare Pages Function: /api/settings (Cloudflare D1 SQL Handler)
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
    const url = new URL(request.url);
    const cacheControl = url.searchParams.has('_t') || url.searchParams.has('fresh')
      ? 'no-store'
      : 'public, max-age=30, s-maxage=60, stale-while-revalidate=300';

    if (!env.DB) {
      return new Response(JSON.stringify({
        announcementText: 'Free Worldwide Shipping Over $100 USD • Express Courier Available',
        freeShippingThreshold: 100,
        standardShippingFee: 15,
        expressShippingFee: 25,
        storeEmail: 'contact@azimcrafts.com',
        whatsappNumber: '+61 483 172 489',
        storeAddress: 'Store 1: Shrin Malik, 42a chestnut road, Auburn 2144, NSW, Australia | Store 2: 01 Oswald Street, Bolton BL3 4BA, UK'
      }), {
        headers: { 'Content-Type': 'application/json', 'Cache-Control': cacheControl }
      });
    }

    const result = await env.DB.prepare(
      'SELECT * FROM store_settings WHERE id = "main"'
    ).first();

    if (!result) {
      return new Response(JSON.stringify({
        announcementText: 'Free Worldwide Shipping Over $100 USD • Express Courier Available',
        freeShippingThreshold: 100,
        standardShippingFee: 15,
        expressShippingFee: 25,
        storeEmail: 'contact@azimcrafts.com',
        whatsappNumber: '+61 483 172 489',
        storeAddress: 'Store 1: Shrin Malik, 42a chestnut road, Auburn 2144, NSW, Australia | Store 2: 01 Oswald Street, Bolton BL3 4BA, UK'
      }), {
        headers: { 'Content-Type': 'application/json', 'Cache-Control': cacheControl }
      });
    }

    return new Response(JSON.stringify({
      announcementText: result.announcement_text || 'Free Worldwide Shipping Over $100 USD • Express Courier Available',
      freeShippingThreshold: result.free_shipping_threshold != null ? Number(result.free_shipping_threshold) : 100,
      standardShippingFee: result.standard_shipping_fee != null ? Number(result.standard_shipping_fee) : 15,
      expressShippingFee: result.express_shipping_fee != null ? Number(result.express_shipping_fee) : 25,
      storeEmail: result.store_email || 'contact@azimcrafts.com',
      whatsappNumber: result.whatsapp_number || '+61 483 172 489',
      storeAddress: result.store_address || 'Store 1: Shrin Malik, 42a chestnut road, Auburn 2144, NSW, Australia | Store 2: 01 Oswald Street, Bolton BL3 4BA, UK'
    }), {
      headers: { 'Content-Type': 'application/json', 'Cache-Control': cacheControl }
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
    if (!(await isAdminAuthorized(request, env))) {
      return unauthorizedResponse();
    }
    const s = await request.json();

    if (env.DB) {
      // Ensure row exists
      await env.DB.prepare(`
        INSERT OR IGNORE INTO store_settings (
          id, announcement_text, free_shipping_threshold, standard_shipping_fee, store_email, whatsapp_number, store_address
        ) VALUES (
          "main",
          "Free Worldwide Shipping Over $100 USD • Express Courier Available",
          100,
          15,
          "contact@azimcrafts.com",
          "+61 483 172 489",
          "Store 1: Shrin Malik, 42a chestnut road, Auburn 2144, NSW, Australia | Store 2: 01 Oswald Street, Bolton BL3 4BA, UK"
        )
      `).run();

      const updates = [];
      const values = [];

      if (s.announcementText !== undefined && s.announcementText !== null) {
        updates.push('announcement_text = ?');
        values.push(String(s.announcementText));
      }
      if (s.freeShippingThreshold !== undefined && s.freeShippingThreshold !== null && s.freeShippingThreshold !== '') {
        const num = Number(s.freeShippingThreshold);
        if (!isNaN(num)) {
          updates.push('free_shipping_threshold = ?');
          values.push(num);
        }
      }
      if (s.standardShippingFee !== undefined && s.standardShippingFee !== null && s.standardShippingFee !== '') {
        const fee = Number(s.standardShippingFee);
        if (!isNaN(fee)) {
          updates.push('standard_shipping_fee = ?');
          values.push(fee);
        }
      }
      if (s.storeEmail !== undefined && s.storeEmail !== null) {
        updates.push('store_email = ?');
        values.push(String(s.storeEmail));
      }
      if (s.whatsappNumber !== undefined && s.whatsappNumber !== null) {
        updates.push('whatsapp_number = ?');
        values.push(String(s.whatsappNumber));
      }
      if (s.storeAddress !== undefined && s.storeAddress !== null) {
        updates.push('store_address = ?');
        values.push(String(s.storeAddress));
      }

      if (updates.length > 0) {
        updates.push('updated_at = CURRENT_TIMESTAMP');
        const sql = `UPDATE store_settings SET ${updates.join(', ')} WHERE id = "main"`;
        await env.DB.prepare(sql).bind(...values).run();
      }

      const result = await env.DB.prepare(
        'SELECT * FROM store_settings WHERE id = "main"'
      ).first();

      return new Response(JSON.stringify({
        success: true,
        settings: {
          announcementText: result.announcement_text,
          freeShippingThreshold: Number(result.free_shipping_threshold),
          standardShippingFee: Number(result.standard_shipping_fee != null ? result.standard_shipping_fee : 20),
          storeEmail: result.store_email,
          whatsappNumber: result.whatsapp_number,
          storeAddress: result.store_address
        }
      }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }

    return new Response(JSON.stringify({ success: true, settings: s }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
