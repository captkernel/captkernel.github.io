# tshirt-orders (draft, not deployed)

Paid orders from captkernel.com/shop go straight to Qikink, who print, pack (no Qikink branding) and ship.

    shop/index.html --POST /create-order--> worker --Razorpay order--> Checkout
    Razorpay --payment.captured webhook--> worker --create order--> Qikink API

## Before deploying
1. Qikink account, API access enabled; copy ClientId + client_secret. Test in sandbox first.
2. Confirm the token and create-order paths/fields in Qikink's Postman docs; replace the PLACEHOLDER parts in `qikink*` functions.
3. Add your design in Qikink; put each product's SKU and design code into `PRODUCTS` (worker.js) and keep prices in sync with `shop/products.json`.
4. Razorpay account (KYC done); create API keys and a webhook for `payment.captured` pointing to `/razorpay-webhook`.
5. `wrangler kv namespace create ORDERS`, put the id in wrangler.jsonc.
6. `wrangler secret put` for RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET, QIKINK_CLIENT_ID, QIKINK_CLIENT_SECRET; set QIKINK_BASE.
7. `wrangler deploy`, set WORKER_URL in shop/index.html, place one real order to yourself, then link /shop from the home page.
