# OR Global LLC — PT30 ELD storefront

A one-page store that sells PT30 ELD devices at **$150 each (device + one cable)**, with payment through **Stripe Checkout**.

## What's in this folder

| File | What it does |
|---|---|
| `index.html` | The store page: hero, order builder, cable guide, features, apps, fleet form, FAQ |
| `styles.css` | All styling |
| `app.js` | Order builder, cart, checkout button. **Contact email/phone are at the top in `CONFIG`.** |
| `success.html` | The "Order confirmed" page customers see after paying |
| `api/checkout.js` | Small server function that creates the Stripe payment page. **The real price ($150) is set here.** |
| `package.json` | Tells the host to install the Stripe library |

## How payment works

1. The customer picks a cable and quantity, then clicks **Secure checkout**.
2. `api/checkout.js` creates a Stripe Checkout session, with the price set on the server.
3. The customer pays on Stripe's secure page. Stripe collects the shipping address (USA only), phone and an optional company name.
4. The customer lands on `success.html`. You see the order in **Stripe Dashboard → Payments**, including which cable they chose.

## Step 1: put the site online now (no Stripe needed yet)

No installs needed. Everything happens in the browser.

1. Create a free account at **github.com**, then click **New repository**. Name it `orglobal-eld`, set it to **Private** and click **Create**.
2. On the new repository page, click **uploading an existing file**. Unzip `orglobal-eld-site.zip` and drag **everything inside it** (including the `api` and `assets` folders) into the page. Then click **Commit changes**.
3. Create a free account at **vercel.com** and choose **Continue with GitHub**.
4. Click **Add New → Project**, pick `orglobal-eld` and click **Deploy**. Leave all settings as they are.
5. A minute later your site is live at something like `orglobal-eld.vercel.app`. Until Stripe is connected, the checkout button tells customers to call or email you to order.
6. Optional: buy a domain (for example `orglobaleld.com`) in Vercel → Project → *Settings → Domains*.

## Step 2: turn on card payments (when your Stripe account is ready)

1. **Stripe:** create an account at stripe.com and copy your **Secret key** (Developers → API keys). Start with the `sk_test_...` key.
2. In Vercel → Project → *Settings → Environment Variables*, add:
   - `STRIPE_SECRET_KEY` = your key
   - `SITE_URL` = your site address, for example `https://www.yourdomain.com` (optional)
   - `STRIPE_AUTOMATIC_TAX` = `true` only if you turn on Stripe Tax
3. Redeploy. Place a test order with card `4242 4242 4242 4242`, any future date and any CVC.
4. When the test order works, swap in your `sk_live_...` key and redeploy.

### Recommended Stripe settings
- **Settings → Customer emails:** turn on "Successful payments" so customers get a receipt.
- **Settings → Payment methods:** turn on Apple Pay, Google Pay, Klarna/Affirm (buy now, pay later) if you want them. No code changes are needed.
- **Product catalog → Coupons → Promotion codes:** promo codes (e.g. a Black Friday code) already work at checkout.

## Common edits
- **Price:** change `UNIT_PRICE_CENTS` in `api/checkout.js` *and* `unitPrice` in `app.js`.
- **Contact info:** `CONFIG` at the top of `app.js`.
- **Brand name:** search and replace "OR Global" in `index.html` and `success.html`.
- **Preview locally:** `python3 -m http.server 5173` and open http://localhost:5173. Checkout only works once the site is deployed.
