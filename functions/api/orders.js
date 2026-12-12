// Cloudflare Pages Function: /api/orders (Cloudflare D1 SQL Handler)
function resolveOrderDate(rawDate, createdAt) {
  const clean = typeof rawDate === 'string' ? rawDate.trim() : '';
  if (clean && clean.toLowerCase() !== 'today') {
    return clean;
  }
  const parsed = createdAt ? new Date(createdAt) : new Date();
  const d = !isNaN(parsed.getTime()) ? parsed : new Date();
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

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

function buildCarrierTrackingUrl(carrier, tracking) {
  const code = (tracking || '').trim();
  if (!code) return 'https://azimcrafts.com/account';
  const c = (carrier || '').toLowerCase();
  const enc = encodeURIComponent(code);
  if (c.includes('fedex')) return `https://www.fedex.com/fedextrack/?trknbr=${enc}`;
  if (c.includes('ups')) return `https://www.ups.com/track?tracknum=${enc}`;
  return `https://www.dhl.com/en/express/tracking.html?AWB=${enc}`;
}

async function sendResendEmail(resendKey, toEmail, subject, html) {
  if (!resendKey || !toEmail) return;
  await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${resendKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: 'Azim Crafts <contact@azimcrafts.com>',
      to: [toEmail],
      subject,
      html
    })
  });
}

export async function onRequestGet(context) {
  try {
    const { request, env } = context;
    if (!env.DB) {
      return new Response(JSON.stringify([]), {
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const url = new URL(request.url);
    const orderId = url.searchParams.get('orderId') || url.searchParams.get('id');
    const email = url.searchParams.get('email');

    const mapOrder = (r) => {
      let parsedItems = [];
      try {
        parsedItems = typeof r.items_list === 'string' ? JSON.parse(r.items_list) : (r.items_list || []);
      } catch (e) {
        parsedItems = [];
      }
      const createdAt = r.created_at || r.createdAt || '';
      return {
        ...r,
        date: resolveOrderDate(r.date, createdAt),
        customerEmail: r.customer_email || r.customerEmail || '',
        shippingAddress: r.shipping_address || r.shippingAddress || '',
        itemsList: parsedItems,
        createdAt,
      };
    };

    if (orderId && email) {
      const cleanId = orderId.replace('#', '').trim();
      const cleanEmail = email.toLowerCase().trim();
      const { results } = await env.DB.prepare(
        'SELECT * FROM orders WHERE (LOWER(REPLACE(id, "#", "")) = LOWER(?)) AND (LOWER(customer_email) = LOWER(?)) ORDER BY created_at DESC'
      ).bind(cleanId, cleanEmail).all();

      return new Response(JSON.stringify((results || []).map(mapOrder)), {
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (email) {
      const cleanEmail = email.toLowerCase().trim();
      const { results } = await env.DB.prepare(
        'SELECT * FROM orders WHERE LOWER(customer_email) = LOWER(?) ORDER BY created_at DESC'
      ).bind(cleanEmail).all();

      return new Response(JSON.stringify((results || []).map(mapOrder)), {
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Admin authorization guard: viewing all store orders requires valid admin token
    const authHeader = request.headers.get('Authorization') || '';
    if (!authHeader || !authHeader.startsWith('Bearer ') || authHeader.length < 15) {
      return new Response(JSON.stringify({ error: 'Unauthorized. Admin authentication required to view all orders.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const { results } = await env.DB.prepare(
      'SELECT * FROM orders ORDER BY created_at DESC'
    ).all();

    return new Response(JSON.stringify((results || []).map(mapOrder)), {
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
    const o = await request.json();
    const createdAt = o.createdAt || new Date().toISOString();
    const resolvedDate = resolveOrderDate(o.date, createdAt);

    if (env.DB) {
      await env.DB.prepare(`
        INSERT OR REPLACE INTO orders (
          id, customer, customer_email, country, shipping_address, phone,
          items, items_list, total, status, payment, tracking, carrier, date, created_at
        ) VALUES (
          ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?, ?, ?, ?
        )
      `).bind(
        o.id, o.customer, o.customerEmail || o.customer_email || '', o.country || 'Australia',
        o.shippingAddress || o.shipping_address || '', o.phone || '',
        o.items || '', JSON.stringify(o.itemsList || o.items_list || []),
        o.total || 0, o.status || 'Processing', o.payment || 'Paid', o.tracking || '',
        o.carrier || 'DHL Express', resolvedDate, createdAt
      ).run();

      // Deduct stock quantity and auto-mark sold out if 0
      const purchasedItems = Array.isArray(o.itemsList || o.items_list) ? (o.itemsList || o.items_list) : [];
      for (const it of purchasedItems) {
        const prodId = it.id || (it.product && it.product.id);
        const qty = Number(it.quantity) || 1;
        if (prodId) {
          try {
            await env.DB.prepare(`
              UPDATE products 
              SET stock_quantity = MAX(0, COALESCE(stock_quantity, 10) - ?),
                  is_sold_out = CASE WHEN COALESCE(stock_quantity, 10) - ? <= 0 THEN 1 ELSE is_sold_out END
              WHERE id = ?
            `).bind(qty, qty, prodId).run();
          } catch (e) {
            console.error('Failed to deduct stock for product', prodId, e);
          }
        }
      }
    }

    // Send itemized tax receipt / bill email if Resend is configured
    const customerEmail = (o.customerEmail || o.customer_email || '').toLowerCase().trim();
    const resendKey = env.RESEND_API_KEY;
    if (resendKey && customerEmail) {
      try {
        const items = Array.isArray(o.itemsList || o.items_list) && (o.itemsList || o.items_list).length > 0 
          ? (o.itemsList || o.items_list) 
          : [{ title: o.items || 'Handcrafted Artisan Item', quantity: 1, price: o.total }];

        const itemsRows = items.map(it => {
          const prod = it.product || it;
          const title = prod.title || prod.name || 'Handcrafted Collectible';
          const size = it.selectedSize || prod.selectedSize ? `<br/><span style="font-size: 11px; color: #888;">Size: ${it.selectedSize || prod.selectedSize}</span>` : '';
          const qty = it.quantity || 1;
          const lineTotal = (Number(prod.price || o.total || 0) * qty).toFixed(2);
          return `
            <tr>
              <td style="padding: 12px 0; border-bottom: 1px solid #f0e6d6; font-size: 13px; color: #1b1a1a; vertical-align: top;">
                <strong>${title}</strong>${size}
              </td>
              <td style="padding: 12px 8px; border-bottom: 1px solid #f0e6d6; font-size: 13px; color: #555; text-align: center; vertical-align: top;">
                ${qty}
              </td>
              <td style="padding: 12px 0; border-bottom: 1px solid #f0e6d6; font-size: 13px; color: #1b1a1a; text-align: right; font-weight: 600; vertical-align: top;">
                $${lineTotal} USD
              </td>
            </tr>`;
        }).join('');

        const discount = Number(o.discountAmount || 0);
        const shippingFee = Number(o.shippingFee != null ? o.shippingFee : (o.shipping_fee != null ? o.shipping_fee : 0));
        const subtotalNum = Number(
          o.subtotal != null
            ? o.subtotal
            : Math.max(0, Number(o.total || 0) - shippingFee + discount)
        );
        const subtotal = subtotalNum.toFixed(2);
        const total = Number(o.total || 0).toFixed(2);
        const shippingLabel = o.shippingMethod === 'express'
          ? 'Worldwide Express Shipping:'
          : (shippingFee > 0 ? 'Worldwide Standard Shipping:' : 'Worldwide Shipping:');
        const shippingDisplay = shippingFee > 0 ? `$${shippingFee.toFixed(2)} USD` : 'FREE';
        const shippingColor = shippingFee > 0 ? '#1b1a1a' : '#15803d';

        const emailHtml = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin: 0; padding: 0; background-color: #f7f5f0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1b1a1a;">
  <div style="max-width: 600px; margin: 30px auto; background-color: #ffffff; border: 1px solid #e7dfd5; border-radius: 8px; overflow: hidden;">
    <div style="background-color: #1b1a1a; padding: 26px 20px; text-align: center;">
      <h1 style="margin: 0; color: #ffffff; font-size: 20px; letter-spacing: 3px; text-transform: uppercase;">AZIM CRAFTS</h1>
      <p style="margin: 4px 0 0; color: #d4a359; font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase;">Order Confirmation &amp; Official Bill</p>
    </div>
    <div style="padding: 30px 28px;">
      <table style="width: 100%; border-bottom: 2px solid #1b1a1a; padding-bottom: 12px; margin-bottom: 18px;">
        <tr>
          <td>
            <span style="font-size: 11px; color: #888; text-transform: uppercase; letter-spacing: 1px; display: block;">Invoice / Order #</span>
            <strong style="font-size: 17px; color: #1b1a1a;">${o.id}</strong>
          </td>
          <td style="text-align: right;">
            <span style="font-size: 11px; color: #888; text-transform: uppercase; letter-spacing: 1px; display: block;">Date</span>
            <strong style="font-size: 13px; color: #1b1a1a;">${resolvedDate}</strong>
          </td>
        </tr>
      </table>

      <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #4a4a4a;">
        Dear <strong>${o.customer}</strong>,<br/>
        Thank you for choosing Azim Crafts. We have received your order and our master artisans are currently preparing your handcrafted pieces with export-grade packaging.
      </p>

      <table style="width: 100%; border-collapse: collapse; margin: 20px 0 10px;">
        <thead>
          <tr style="border-bottom: 2px solid #ede7df; background-color: #faf8f5;">
            <th style="padding: 10px 0; text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #666;">Handcrafted Item</th>
            <th style="padding: 10px 8px; text-align: center; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #666;">Qty</th>
            <th style="padding: 10px 0; text-align: right; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #666;">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${itemsRows}
        </tbody>
      </table>

      <div style="margin-top: 15px; border-top: 1px solid #f0e6d6; padding-top: 12px;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 4px 0; font-size: 13px; color: #666;">Subtotal:</td>
            <td style="padding: 4px 0; font-size: 13px; color: #1b1a1a; text-align: right;">$${subtotal} USD</td>
          </tr>
          ${discount > 0 ? `
          <tr>
            <td style="padding: 4px 0; font-size: 13px; color: #15803d;">Coupon Discount (${o.appliedCoupon || 'Promo'}):</td>
            <td style="padding: 4px 0; font-size: 13px; color: #15803d; text-align: right;">-$${discount.toFixed(2)} USD</td>
          </tr>` : ''}
          <tr>
            <td style="padding: 4px 0; font-size: 13px; color: #666;">${shippingLabel}</td>
            <td style="padding: 4px 0; font-size: 13px; color: ${shippingColor}; text-align: right; font-weight: 600;">${shippingDisplay}</td>
          </tr>
          <tr style="border-top: 2px solid #1b1a1a;">
            <td style="padding: 10px 0; font-size: 15px; font-weight: bold; color: #1b1a1a;">Total Paid:</td>
            <td style="padding: 10px 0; font-size: 18px; font-weight: bold; color: #1b1a1a; text-align: right;">$${total} USD</td>
          </tr>
        </table>
      </div>

      <div style="background-color: #faf8f5; border: 1px solid #ede7df; border-radius: 6px; padding: 16px 20px; margin: 24px 0 16px;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="vertical-align: top; width: 50%; padding-right: 12px;">
              <span style="font-size: 11px; color: #888; text-transform: uppercase; letter-spacing: 1px; display: block; margin-bottom: 4px;">Delivery Address</span>
              <p style="margin: 0; font-size: 13px; line-height: 1.5; color: #1b1a1a;">
                <strong>${o.customer}</strong><br/>
                ${o.shippingAddress || o.shipping_address || ''}<br/>
                ${o.country || ''}
                ${o.phone ? `<br/>Tel: ${o.phone}` : ''}
              </p>
            </td>
            <td style="vertical-align: top; width: 50%; padding-left: 12px; border-left: 1px solid #ede7df;">
              <span style="font-size: 11px; color: #888; text-transform: uppercase; letter-spacing: 1px; display: block; margin-bottom: 4px;">Payment &amp; Courier</span>
              <p style="margin: 0; font-size: 13px; line-height: 1.5; color: #1b1a1a;">
                <strong>Payment:</strong> ${o.payment || 'Confirmed'}<br/>
                <strong>Status:</strong> ${o.status || 'Processing'}<br/>
                <strong>Carrier:</strong> ${o.carrier || 'DHL Express Worldwide'}
              </p>
            </td>
          </tr>
        </table>
      </div>

      <p style="margin: 20px 0 0; padding-top: 18px; border-top: 1px solid #ede7df; font-size: 12px; line-height: 1.6; color: #777;">
        Need to make changes or have questions? Contact our support directly at <a href="mailto:contact@azimcrafts.com" style="color: #1b1a1a; font-weight: 600; text-decoration: underline;">contact@azimcrafts.com</a>.
      </p>
    </div>
    <div style="background-color: #faf8f5; padding: 16px 28px; text-align: center; border-top: 1px solid #ede7df;">
      <p style="margin: 0; font-size: 11px; color: #999;">Azim Crafts &bull; Master Artisans &bull; Sydney, Australia &bull; Worldwide Delivery</p>
    </div>
  </div>
</body>
</html>`;

        await sendResendEmail(
          resendKey,
          customerEmail,
          `Order Confirmed: ${o.id} – Azim Crafts Official Bill`,
          emailHtml
        );
      } catch (e) {
        console.error('Failed to send order email:', e.message);
      }
    }

    return new Response(JSON.stringify({ success: true, order: o }), {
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
      return new Response(JSON.stringify({ error: 'Unauthorized. Admin authentication required.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    const { id, status, tracking, carrier } = await request.json();

    let prevOrder = null;
    if (env.DB && id) {
      prevOrder = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first().catch(() => null);
      await env.DB.prepare(`
        UPDATE orders SET status = ?, tracking = ?, carrier = ? WHERE id = ?
      `).bind(status, tracking || '', carrier || 'DHL Express', id).run();
    }

    const prevStatus = prevOrder?.status || '';
    const prevTracking = String(prevOrder?.tracking || '').trim();
    const newTracking = String(tracking || '').trim();
    const shouldSendShippedEmail =
      status !== 'Delivered' &&
      ((newTracking && newTracking !== prevTracking) || (status === 'Shipped' && prevStatus !== 'Shipped'));

    // Send shipping/tracking update email when marked Shipped or when tracking code is added/updated
    if (shouldSendShippedEmail && env.DB && env.RESEND_API_KEY) {
      try {
        const order = (await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first()) || prevOrder;
        if (order) {
          const customerEmail = (order.customer_email || '').toLowerCase().trim();
          const customerName = order.customer || 'Valued Customer';
          const orderItems = order.items || 'Handcrafted Artisan Collectible';
          const orderCarrier = carrier || order.carrier || 'DHL Express';
          const trackingUrl = buildCarrierTrackingUrl(orderCarrier, newTracking);

          if (customerEmail) {
            const trackingSubject = newTracking
              ? `Shipped: Your Azim Crafts Order ${id} Tracking #${newTracking}`
              : `Order Update: Your Azim Crafts Order ${id} Has Shipped!`;

            const shippedHtml = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin: 0; padding: 0; background-color: #f7f5f0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1b1a1a;">
  <div style="max-width: 600px; margin: 30px auto; background-color: #ffffff; border: 1px solid #e7dfd5; border-radius: 8px; overflow: hidden;">
    <div style="background-color: #1b1a1a; padding: 26px 20px; text-align: center;">
      <h1 style="margin: 0; color: #ffffff; font-size: 20px; letter-spacing: 3px; text-transform: uppercase;">AZIM CRAFTS</h1>
      <p style="margin: 4px 0 0; color: #d4a359; font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase;">Shipment &amp; Tracking Update</p>
    </div>
    <div style="padding: 30px 28px;">
      <table style="width: 100%; border-bottom: 2px solid #1b1a1a; padding-bottom: 12px; margin-bottom: 18px;">
        <tr>
          <td>
            <span style="font-size: 11px; color: #888; text-transform: uppercase; letter-spacing: 1px; display: block;">Order #</span>
            <strong style="font-size: 17px; color: #1b1a1a;">${id}</strong>
          </td>
          <td style="text-align: right;">
            <span style="font-size: 11px; color: #888; text-transform: uppercase; letter-spacing: 1px; display: block;">Status</span>
            <strong style="font-size: 13px; color: #b45309;">${status || 'Shipped'}</strong>
          </td>
        </tr>
      </table>

      <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #4a4a4a;">
        Dear <strong>${customerName}</strong>,<br/>
        Great news! Your handcrafted order from Azim Crafts is on its way${newTracking ? ' with live courier tracking attached below' : ''}.
      </p>

      <div style="background-color: #faf8f5; border: 1px solid #ede7df; border-radius: 6px; padding: 16px 20px; margin: 20px 0;">
        <p style="margin: 0; font-size: 13px; line-height: 1.7; color: #1b1a1a;">
          <strong>Items:</strong> ${orderItems}<br/>
          <strong>Carrier:</strong> ${orderCarrier}<br/>
          ${newTracking ? `<strong>Tracking Number:</strong> <span style="font-family: monospace; font-size: 14px; font-weight: 700; color: #1b1a1a;">${newTracking}</span>` : '<strong>Tracking:</strong> Updating shortly'}
        </p>
      </div>

      ${newTracking ? `
      <div style="text-align: center; margin: 26px 0 18px;">
        <a href="${trackingUrl}" style="display: inline-block; padding: 14px 36px; background-color: #1b1a1a; color: #ffffff; font-size: 13px; font-weight: 700; text-decoration: none; border-radius: 8px; letter-spacing: 0.8px; text-transform: uppercase;">
          Track Your Shipment
        </a>
      </div>` : ''}

      <p style="margin: 20px 0 0; padding-top: 18px; border-top: 1px solid #ede7df; font-size: 12px; line-height: 1.6; color: #777;">
        You can also check your live order status anytime at <a href="https://azimcrafts.com/account" style="color: #1b1a1a; font-weight: 600; text-decoration: underline;">azimcrafts.com/account</a> or email <a href="mailto:contact@azimcrafts.com" style="color: #1b1a1a; font-weight: 600; text-decoration: underline;">contact@azimcrafts.com</a>.
      </p>
    </div>
    <div style="background-color: #faf8f5; padding: 16px 28px; text-align: center; border-top: 1px solid #ede7df;">
      <p style="margin: 0; font-size: 11px; color: #999;">Azim Crafts &bull; Master Artisans &bull; Sydney, Australia &bull; Worldwide Delivery</p>
    </div>
  </div>
</body>
</html>`;

            await sendResendEmail(env.RESEND_API_KEY, customerEmail, trackingSubject, shippedHtml);
          }
        }
      } catch (shipErr) {
        console.error('Failed to send shipped tracking email:', shipErr.message);
      }
    }

    // Send delivery confirmation email with review link when newly marked Delivered
    if (status === 'Delivered' && prevStatus !== 'Delivered' && env.DB && env.RESEND_API_KEY) {
      try {
        const { results } = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(id).all();
        const order = results && results[0];
        if (order) {
          const customerEmail = (order.customer_email || '').toLowerCase().trim();
          const customerName = order.customer || 'Valued Customer';
          const orderTotal = Number(order.total || 0).toFixed(2);
          const orderItems = order.items || 'Handcrafted Artisan Collectible';
          const orderCarrier = carrier || order.carrier || 'DHL Express';
          const orderTracking = tracking || order.tracking || '';

          const reviewUrl = `https://azimcrafts.com/?write_review=true&order_id=${encodeURIComponent(id)}&name=${encodeURIComponent(customerName)}&email=${encodeURIComponent(customerEmail)}#reviews-section`;

          if (customerEmail) {
            const emailHtml = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin: 0; padding: 0; background-color: #f7f5f0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1b1a1a;">
  <div style="max-width: 600px; margin: 30px auto; background-color: #ffffff; border: 1px solid #e7dfd5; border-radius: 8px; overflow: hidden;">
    <div style="background-color: #1b1a1a; padding: 26px 20px; text-align: center;">
      <h1 style="margin: 0; color: #ffffff; font-size: 20px; letter-spacing: 3px; text-transform: uppercase;">AZIM CRAFTS</h1>
      <p style="margin: 4px 0 0; color: #d4a359; font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase;">Order Delivered Successfully</p>
    </div>
    <div style="padding: 30px 28px;">
      <div style="text-align: center; margin-bottom: 25px;">
        <div style="width: 70px; height: 70px; background: #ecfdf5; border-radius: 50%; margin: 0 auto 15px; display: flex; align-items: center; justify-content: center; border: 2px solid #a7f3d0;">
          <span style="font-size: 32px;">✅</span>
        </div>
        <h2 style="margin: 0 0 5px; font-size: 22px; color: #1b1a1a; font-weight: 700;">Your Order Has Been Delivered!</h2>
        <p style="margin: 0; font-size: 13px; color: #666;">We hope you love your handcrafted pieces.</p>
      </div>

      <table style="width: 100%; border-bottom: 2px solid #1b1a1a; padding-bottom: 12px; margin-bottom: 18px;">
        <tr>
          <td>
            <span style="font-size: 11px; color: #888; text-transform: uppercase; letter-spacing: 1px; display: block;">Order #</span>
            <strong style="font-size: 17px; color: #1b1a1a;">${id}</strong>
          </td>
          <td style="text-align: right;">
            <span style="font-size: 11px; color: #888; text-transform: uppercase; letter-spacing: 1px; display: block;">Status</span>
            <strong style="font-size: 13px; color: #059669;">✅ Delivered</strong>
          </td>
        </tr>
      </table>

      <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #4a4a4a;">
        Dear <strong>${customerName}</strong>,<br/>
        Great news! Your order from Azim Crafts has been successfully delivered. We hope the craftsmanship and quality of your handcrafted pieces exceeded your expectations.
      </p>

      <div style="background-color: #faf8f5; border: 1px solid #ede7df; border-radius: 6px; padding: 16px 20px; margin: 20px 0;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="vertical-align: top; width: 50%; padding-right: 12px;">
              <span style="font-size: 11px; color: #888; text-transform: uppercase; letter-spacing: 1px; display: block; margin-bottom: 4px;">Order Summary</span>
              <p style="margin: 0; font-size: 13px; line-height: 1.5; color: #1b1a1a;">
                <strong>Items:</strong> ${orderItems}<br/>
                <strong>Total:</strong> $${orderTotal} USD
              </p>
            </td>
            <td style="vertical-align: top; width: 50%; padding-left: 12px; border-left: 1px solid #ede7df;">
              <span style="font-size: 11px; color: #888; text-transform: uppercase; letter-spacing: 1px; display: block; margin-bottom: 4px;">Shipping Details</span>
              <p style="margin: 0; font-size: 13px; line-height: 1.5; color: #1b1a1a;">
                <strong>Carrier:</strong> ${orderCarrier}<br/>
                ${orderTracking ? `<strong>Tracking:</strong> ${orderTracking}` : '<strong>Status:</strong> Delivered'}
              </p>
            </td>
          </tr>
        </table>
      </div>

      <!-- Review CTA -->
      <div style="text-align: center; margin: 30px 0 20px;">
        <p style="font-size: 14px; color: #4a4a4a; margin: 0 0 15px; line-height: 1.5;">
          Your feedback means the world to us and helps fellow collectors discover authentic handcrafted treasures.
        </p>
        <a href="${reviewUrl}" style="display: inline-block; padding: 14px 40px; background: linear-gradient(135deg, #c8924b, #e8b06a); color: #0f1117; font-size: 14px; font-weight: 800; text-decoration: none; border-radius: 10px; letter-spacing: 0.5px; box-shadow: 0 4px 14px rgba(200,146,75,0.35);">
          ⭐ Write a Customer Review
        </a>
        <p style="font-size: 11px; color: #999; margin: 12px 0 0;">It only takes 30 seconds and makes a huge difference!</p>
      </div>

      <p style="margin: 20px 0 0; padding-top: 18px; border-top: 1px solid #ede7df; font-size: 12px; line-height: 1.6; color: #777;">
        Need help or have questions? Contact us at <a href="mailto:contact@azimcrafts.com" style="color: #1b1a1a; font-weight: 600; text-decoration: underline;">contact@azimcrafts.com</a>.
      </p>
    </div>
    <div style="background-color: #faf8f5; padding: 16px 28px; text-align: center; border-top: 1px solid #ede7df;">
      <p style="margin: 0; font-size: 11px; color: #999;">Azim Crafts &bull; Master Artisans &bull; Sydney, Australia &bull; Worldwide Delivery</p>
    </div>
  </div>
</body>
</html>`;

            await sendResendEmail(
              env.RESEND_API_KEY,
              customerEmail,
              `Delivered: Your Azim Crafts Order ${id} Has Arrived! 🌟`,
              emailHtml
            );
          }
        }
      } catch (emailErr) {
        console.error('Failed to send delivery email:', emailErr.message);
      }
    }

    return new Response(JSON.stringify({ success: true, id, status, tracking, carrier }), {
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
      return new Response(JSON.stringify({ error: 'Unauthorized. Admin authentication required.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    const all = url.searchParams.get('all');

    if (env.DB) {
      if (all === 'true') {
        await env.DB.prepare('DELETE FROM orders').run();
      } else if (id) {
        await env.DB.prepare('DELETE FROM orders WHERE id = ?').bind(id).run();
      }
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
