# ScholarFlow Cloud Gateway (Cloudflare Workers)

Zero-server-cost edge proxy for ScholarFlow beta testers and invite-code access.
All upstream LLM & ASR API keys remain encrypted in Cloudflare Secrets — never bundled in desktop binaries.

## 3-Minute Free Deployment

```bash
cd gateway
npm install

# 1. Login to Cloudflare (free account includes 100,000 requests/day)
npx wrangler login

# 2. Set your encrypted upstream API Key & beta invite codes
npx wrangler secret put UPSTREAM_LLM_KEY
# (Optional: if ASR uses a different provider than LLM, also set UPSTREAM_ASR_KEY)
# npx wrangler secret put UPSTREAM_ASR_KEY

npx wrangler secret put INVITE_CODES
# Example input: SCHOLAR-FR01,SCHOLAR-FR02,LUNE-BETA

# 3. Deploy globally
npm run deploy
```

After deployment, Cloudflare outputs your gateway URL, e.g.:
`https://scholarflow-gateway.<your-subdomain>.workers.dev`

## Bake Gateway URL into Desktop Releases (Optional)

Set `VITE_GATEWAY_URL=https://scholarflow-gateway.<your-subdomain>.workers.dev` before running `npm run pack:mac` or `npm run pack:win` (or add it as a GitHub Actions Repository Variable `VITE_GATEWAY_URL`) so friends only enter their Invite Code without typing a URL.
