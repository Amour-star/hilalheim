// A tiny stand-in for the Stripe API, used only by the Playwright tests (no Stripe key needed).
//
// - POST /v1/checkout/sessions, GET/POST /v1/tax_rates: what the shop calls.
// - GET  /pay/:id   a fake hosted checkout page with a "Testzahlung abschließen" button.
// - POST /pay/:id   sends a signed `checkout.session.completed` webhook to the shop, then
//                   redirects to the session's success_url, like Stripe does after payment.
// - GET  /__sessions/:id  the parameters the shop sent, for assertions.
//
// Start: node tests/e2e/fake-stripe.mjs   (FAKE_STRIPE_PORT, FAKE_STRIPE_WEBHOOK_URL, STRIPE_WEBHOOK_SECRET)
import { randomBytes } from "node:crypto";
import { createServer } from "node:http";
import Stripe from "stripe";

const port = Number(process.env.FAKE_STRIPE_PORT ?? 12111);
const webhookUrl = process.env.FAKE_STRIPE_WEBHOOK_URL ?? "http://localhost:3000/api/stripe/webhook";
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET ?? "whsec_test_e2e";
const stripe = new Stripe("sk_test_fake");

const sessions = new Map();
const taxRates = [];

const id = (prefix) => `${prefix}_${randomBytes(18).toString("base64url").replace(/[-_]/g, "x")}`;

/** Turns Stripe's form encoding (`a[b][0][c]=1`) into nested objects and arrays. */
function decodeForm(body) {
  const root = {};
  for (const [key, value] of new URLSearchParams(body)) {
    const path = key.replace(/\]/g, "").split("[");
    let node = root;
    path.forEach((part, i) => {
      const last = i === path.length - 1;
      const nextIsIndex = !last && /^\d+$/.test(path[i + 1]);
      if (last) node[part] = value;
      else node = node[part] ??= nextIsIndex ? [] : {};
    });
  }
  return root;
}

const readBody = (req) =>
  new Promise((resolve) => {
    let data = "";
    req.on("data", (chunk) => (data += chunk));
    req.on("end", () => resolve(data));
  });

function json(res, status, body) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

function completedSession(stored) {
  const { params } = stored;
  const subtotal = params.line_items.reduce(
    (sum, line) => sum + Number(line.price_data.unit_amount) * Number(line.quantity),
    0,
  );
  const shipping = Number(params.shipping_options?.[0]?.shipping_rate_data?.fixed_amount?.amount ?? 0);
  const total = subtotal + shipping;
  const regular = params.metadata?.vat_mode === "regular";
  return {
    id: stored.id,
    object: "checkout.session",
    mode: "payment",
    created: stored.created,
    currency: params.currency ?? "eur",
    amount_subtotal: subtotal,
    amount_total: total,
    total_details: {
      amount_discount: 0,
      amount_shipping: shipping,
      amount_tax: regular ? Math.round((total * 19) / 119) : 0,
    },
    payment_status: "paid",
    status: "complete",
    payment_intent: id("pi_test"),
    invoice: id("in_test"),
    client_reference_id: params.client_reference_id ?? null,
    metadata: params.metadata ?? {},
    consent: { promotions: null, terms_of_service: "accepted" },
    customer_email: null,
    customer_details: {
      email: "e2e-kunde@example.com",
      name: "Amira Test",
      phone: null,
      address: { line1: "Teststraße 1", line2: null, postal_code: "10115", city: "Berlin", state: null, country: "DE" },
    },
    collected_information: {
      business_name: null,
      individual_name: null,
      shipping_details: {
        name: "Amira Test",
        address: {
          line1: "Teststraße 1",
          line2: null,
          postal_code: "10115",
          city: "Berlin",
          state: null,
          country: "DE",
        },
      },
    },
  };
}

async function sendWebhook(type, object) {
  const payload = JSON.stringify({
    id: id("evt_test"),
    object: "event",
    api_version: "2026-11-18.endive",
    created: Math.floor(Date.now() / 1000),
    livemode: false,
    type,
    data: { object },
  });
  const signature = stripe.webhooks.generateTestHeaderString({ payload, secret: webhookSecret });
  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: { "content-type": "application/json", "stripe-signature": signature },
    body: payload,
  });
  return { status: response.status, body: await response.text() };
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://${req.headers.host}`);
  const body = req.method === "POST" ? await readBody(req) : "";

  if (url.pathname === "/v1/checkout/sessions" && req.method === "POST") {
    const params = decodeForm(body);
    const sessionId = id("cs_test");
    const stored = { id: sessionId, params, created: Math.floor(Date.now() / 1000) };
    sessions.set(sessionId, stored);
    return json(res, 200, {
      id: sessionId,
      object: "checkout.session",
      url: `http://127.0.0.1:${port}/pay/${sessionId}`,
      metadata: params.metadata ?? {},
      expires_at: Number(params.expires_at),
    });
  }

  if (url.pathname === "/v1/tax_rates" && req.method === "GET") {
    return json(res, 200, { object: "list", data: taxRates, has_more: false, url: "/v1/tax_rates" });
  }

  if (url.pathname === "/v1/tax_rates" && req.method === "POST") {
    const params = decodeForm(body);
    const rate = {
      id: id("txr_test"),
      object: "tax_rate",
      active: true,
      ...params,
      percentage: Number(params.percentage),
      inclusive: params.inclusive === "true",
    };
    taxRates.push(rate);
    return json(res, 200, rate);
  }

  const pay = url.pathname.match(/^\/pay\/([\w]+)$/);
  if (pay) {
    const stored = sessions.get(pay[1]);
    if (!stored) return json(res, 404, { error: { message: "No such session" } });
    if (req.method === "GET") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      return res.end(
        `<!doctype html><html lang="de"><title>Fake Stripe Checkout</title><h1>Fake Stripe Checkout</h1>` +
          `<form method="post"><button>Testzahlung abschließen</button></form></html>`,
      );
    }
    const result = await sendWebhook("checkout.session.completed", completedSession(stored));
    stored.webhook = result;
    if (result.status !== 200) return json(res, 502, result);
    res.writeHead(303, { location: stored.params.success_url.replace("{CHECKOUT_SESSION_ID}", stored.id) });
    return res.end();
  }

  const inspect = url.pathname.match(/^\/__sessions\/([\w]+)$/);
  if (inspect) {
    const stored = sessions.get(inspect[1]);
    return stored ? json(res, 200, stored) : json(res, 404, {});
  }

  if (url.pathname === "/__health") return json(res, 200, { ok: true });

  json(res, 404, { error: { message: `Fake Stripe: ${req.method} ${url.pathname} is not implemented` } });
});

server.listen(port, "127.0.0.1", () => console.log(`fake Stripe listening on http://127.0.0.1:${port}`));
