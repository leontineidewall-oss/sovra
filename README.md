# SOVRA · every coin is a nation

The busiest memecoins on Solana share one hex map. A nation's army is its last-hour trading volume (Jupiter).
Every hour neighbours fight; odds = army ÷ both armies; the first Solana block of the next hour rolls the dice
(`sha256(blockhash:hour:mintA:mintB)`); the winner takes 20% of the loser's land.

## Pages
`/` home (live globe, strip, minimap, this hour's wars, last roll) · `/map` the full world, nation files, the record ·
`/launch` found a nation (pad adapter, honest until open) · `/docs` the rules and the API · press `/` for the terminal.

## API
`/api/sovra?a=world|nation&m=|verify&h=&x=&y=|config`. Read-only.

## Env (you add these)
- `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` (or Vercel KV's `KV_REST_API_URL` + `KV_REST_API_TOKEN`):
  the store for land, frozen pairs and the war record. **Without it the record only lives in one server's memory and resets.**
- `RPC_URL` optional Solana RPC (default publicnode, then api.mainnet-beta).
- `SOVRA_PAD` set when the launchpad is configured.

## The pad
`assets/js/pad.js` is the only file that launches. It waits for `window.SovraPadSDK` (a LaunchLab launch builder).
Until then it says "the pad opens soon. nothing was signed and nothing was sent."

## Tests
`cd test && node api.test.js && node site.js`
