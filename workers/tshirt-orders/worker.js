/* tshirt-orders: captkernel.com/shop checkout -> Razorpay -> Qikink (print + ship).
 *
 * DRAFT. Not deployed. Flow:
 *   1. /shop page POSTs cart + shipping address to /create-order.
 *      We price it from PRODUCTS below (never trust prices from the browser),
 *      create a Razorpay order, store the pending order in KV, return the order id.
 *   2. Customer pays in Razorpay Checkout on the page.
 *   3. Razorpay calls /razorpay-webhook (event payment.captured).
 *      We verify the HMAC signature, load the pending order, and send it to Qikink.
 *   4. Qikink prints, packs (white label) and ships. Tracking comes from Qikink.
 *
 * Qikink API: sandbox https://sandbox.qikink.com, live https://api.qikink.com,
 * ClientId + client_secret -> access token, 30 requests/minute.
 * The exact token and order paths/fields below are PLACEHOLDERS: confirm them in
 * Qikink's Postman docs (shown in the Qikink dashboard once the API is enabled).
 */

const ALLOWED_ORIGINS = new Set([
  "https://captkernel.com",
  "https://www.captkernel.com",
  "http://localhost:8000",
]);

/* Selling prices in paise. Keep in sync with shop/products.json.
 * qikink_sku / design_code come from the Qikink dashboard after you add the design. */
const PRODUCTS = {
  "ck-terminal-tee": {
    name: "captKernel >_ tee",
    price: 79900,
    sizes: ["S", "M", "L", "XL", "XXL"],
    qikink_sku: "FILL_IN",       // e.g. Classic Crew UC21, colour + size mapping
    design_code: "FILL_IN",
  },
};

function cors(origin) {
  const o = ALLOWED_ORIGINS.has(origin) ? origin : "https://captkernel.com";
  return {
    "Access-Control-Allow-Origin": o,
    "Access-Control-Allow-Methods": "POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}
const json = (obj, status = 200, hdrs = {}) =>
  new Response(JSON.stringify(obj), {
    status, headers: { "content-type": "application/json", ...hdrs },
  });

const PIN = /^[1-9][0-9]{5}$/;
const PHONE = /^[6-9][0-9]{9}$/;

function validAddress(a) {
  return a && a.name && a.line1 && a.city && a.state &&
    PIN.test(a.pincode || "") && PHONE.test(a.phone || "") &&
    /.+@.+\..+/.test(a.email || "");
}

async function createOrder(req, env, h) {
  const body = await req.json().catch(() => null);
  if (!body || !Array.isArray(body.items) || !body.items.length) return json({ error: "empty cart" }, 400, h);
  if (!validAddress(body.address)) return json({ error: "check the address, PIN and phone" }, 400, h);

  let amount = 0;
  const lines = [];
  for (const it of body.items.slice(0, 10)) {
    const p = PRODUCTS[it.id];
    const qty = Math.min(Math.max(parseInt(it.qty, 10) || 1, 1), 5);
    if (!p || !p.sizes.includes(it.size)) return json({ error: "unknown product or size" }, 400, h);
    amount += p.price * qty;
    lines.push({ id: it.id, size: it.size, qty });
  }

  const auth = "Basic " + btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`);
  const r = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { Authorization: auth, "content-type": "application/json" },
    body: JSON.stringify({ amount, currency: "INR", receipt: "ck-" + Date.now() }),
  });
  if (!r.ok) return json({ error: "payment setup failed" }, 502, h);
  const rzp = await r.json();

  await env.ORDERS.put("order:" + rzp.id, JSON.stringify({
    lines, address: body.address, amount, status: "pending", created: Date.now(),
  }), { expirationTtl: 60 * 60 * 24 * 30 });

  return json({ order_id: rzp.id, amount, key_id: env.RAZORPAY_KEY_ID }, 200, h);
}

async function hmacHex(secret, text) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(text));
  return [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, "0")).join("");
}

function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

async function qikinkToken(env) {
  // PLACEHOLDER path and field names: confirm in Qikink's API docs.
  const r = await fetch(`${env.QIKINK_BASE}/api/token`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ ClientId: env.QIKINK_CLIENT_ID, client_secret: env.QIKINK_CLIENT_SECRET }),
  });
  if (!r.ok) throw new Error("qikink auth " + r.status);
  const t = await r.json();
  return t.Accesstoken || t.access_token;
}

async function sendToQikink(env, rzpOrderId, order) {
  const token = await qikinkToken(env);
  const a = order.address;
  // PLACEHOLDER payload: map to Qikink's create-order schema once you have the docs.
  const payload = {
    order_number: rzpOrderId.replace("order_", "CK"),
    qikink_shipping: "1",          // Qikink ships
    gateway: "Prepaid",
    total_order_value: String(order.amount / 100),
    line_items: order.lines.map(l => ({
      sku: PRODUCTS[l.id].qikink_sku + "-" + l.size,
      design_code: PRODUCTS[l.id].design_code,
      quantity: String(l.qty),
    })),
    shipping_address: {
      first_name: a.name, address1: a.line1, address2: a.line2 || "",
      city: a.city, province: a.state, zip: a.pincode, country_code: "IN",
      phone: a.phone, email: a.email,
    },
  };
  const r = await fetch(`${env.QIKINK_BASE}/api/order/create`, {
    method: "POST",
    headers: { "content-type": "application/json", ClientId: env.QIKINK_CLIENT_ID, Accesstoken: token },
    body: JSON.stringify(payload),
  });
  const text = await r.text();
  if (!r.ok) throw new Error("qikink order " + r.status + " " + text.slice(0, 300));
  return text;
}

async function webhook(req, env, ctx) {
  const raw = await req.text();
  const sig = req.headers.get("x-razorpay-signature") || "";
  const expected = await hmacHex(env.RAZORPAY_WEBHOOK_SECRET, raw);
  if (!safeEqual(sig, expected)) return new Response("bad signature", { status: 401 });

  const evt = JSON.parse(raw);
  if (evt.event !== "payment.captured") return new Response("ignored");
  const pay = evt.payload.payment.entity;
  const key = "order:" + pay.order_id;
  const stored = await env.ORDERS.get(key, "json");
  if (!stored) return new Response("unknown order", { status: 404 });
  if (stored.status === "sent") return new Response("already sent");   // webhooks can repeat
  if (pay.amount !== stored.amount) return new Response("amount mismatch", { status: 409 });

  try {
    const res = await sendToQikink(env, pay.order_id, stored);
    await env.ORDERS.put(key, JSON.stringify({ ...stored, status: "sent", payment_id: pay.id, qikink: res }));
  } catch (e) {
    // Leave it pending and return 500 so Razorpay retries the webhook.
    await env.ORDERS.put(key, JSON.stringify({ ...stored, status: "error", error: String(e), payment_id: pay.id }));
    return new Response("qikink failed", { status: 500 });
  }
  return new Response("ok");
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const h = cors(req.headers.get("origin") || "");
    if (req.method === "OPTIONS") return new Response(null, { headers: h });
    if (req.method === "POST" && url.pathname === "/create-order") return createOrder(req, env, h);
    if (req.method === "POST" && url.pathname === "/razorpay-webhook") return webhook(req, env, ctx);
    return json({ error: "not found" }, 404, h);
  },
};
