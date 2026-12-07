// Vercel serverless function: POST /api/checkout
// Creates a Stripe Checkout Session from the customer's order and returns its URL.
// Prices are set HERE on the server, so nobody can change the price from the browser.

const Stripe = require('stripe');

const UNIT_PRICE_CENTS = 15000; // $150.00 — ELD device + one cable
const MAX_DEVICES_ONLINE = 19;  // 20+ goes to the fleet / wholesale form

const MODELS = {
  pt30: 'PT30 ELD Device',
};

const CABLES = {
  j1939: '9-pin J1939 cable',
  obd2: '16-pin OBD2 cable',
  rp1226: '14-pin RP1226 cable',
  j1708: '6-pin J1708 cable',
};

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!process.env.STRIPE_SECRET_KEY) {
    // Site is live but Stripe isn't connected yet: the page shows "call / email us to order".
    return res.status(503).json({ code: 'not_configured', error: 'Online payment is not available yet.' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }

  const rawItems = Array.isArray(body && body.items) ? body.items : [];
  if (rawItems.length === 0 || rawItems.length > 20) {
    return res.status(400).json({ error: 'Your order is empty.' });
  }

  // Validate and merge identical lines
  const merged = new Map();
  for (const item of rawItems) {
    const model = String(item.model || '');
    const cable = String(item.cable || '');
    const qty = Number.parseInt(item.qty, 10);
    if (!MODELS[model] || !CABLES[cable] || !Number.isInteger(qty) || qty < 1) {
      return res.status(400).json({ error: 'Invalid item in order.' });
    }
    const key = `${model}:${cable}`;
    merged.set(key, { model, cable, qty: (merged.get(key)?.qty || 0) + qty });
  }

  const items = [...merged.values()];
  const totalQty = items.reduce((n, i) => n + i.qty, 0);
  if (totalQty > MAX_DEVICES_ONLINE) {
    return res.status(400).json({
      error: `Online orders are limited to ${MAX_DEVICES_ONLINE} devices. For 20+ devices, request fleet pricing.`,
    });
  }

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const origin = (process.env.SITE_URL || `https://${req.headers.host}`).replace(/\/$/, '');

  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: items.map((i) => ({
        quantity: i.qty,
        price_data: {
          currency: 'usd',
          unit_amount: UNIT_PRICE_CENTS,
          product_data: {
            name: `${MODELS[i.model]} + ${CABLES[i.cable]}`,
            description: 'Brand-new ELD device with one included cable.',
            metadata: { model: i.model, cable: i.cable },
          },
        },
      })),
      shipping_address_collection: { allowed_countries: ['US'] },
      shipping_options: [
        {
          shipping_rate_data: {
            type: 'fixed_amount',
            fixed_amount: { amount: 0, currency: 'usd' },
            display_name: 'Free 2-day shipping',
            delivery_estimate: {
              minimum: { unit: 'business_day', value: 2 },
              maximum: { unit: 'business_day', value: 3 },
            },
          },
        },
      ],
      phone_number_collection: { enabled: true },
      billing_address_collection: 'auto',
      allow_promotion_codes: true,
      automatic_tax: { enabled: process.env.STRIPE_AUTOMATIC_TAX === 'true' },
      custom_fields: [
        {
          key: 'company',
          label: { type: 'custom', custom: 'Company / carrier name (optional)' },
          type: 'text',
          optional: true,
        },
      ],
      metadata: {
        order: items.map((i) => `${i.qty}x ${i.model}/${i.cable}`).join(', ').slice(0, 490),
      },
      success_url: `${origin}/success.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/#order`,
    });

    return res.status(200).json({ url: session.url });
  } catch (err) {
    console.error('Stripe error:', err.message);
    return res.status(500).json({ error: 'Could not start checkout. Please try again.' });
  }
};
