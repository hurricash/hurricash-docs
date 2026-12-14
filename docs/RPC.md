# RPC endpoints

The hosted app prefers the same-origin Mainnet RPC at `/rpc/mainnet`. This keeps the Helius provider key on the server. If the route is unavailable, the client can contact PublicNode, Pocket or Tatum directly. A standalone build without a configured endpoint starts with the public list.

## Choose your own RPC

In [SOL pools](https://hurri.cash/pool), open the RPC settings. Enter a primary HTTPS URL and optionally list one backup per line. The app checks the network before saving the selection in this browser. Clear both fields and save to restore automatic routing.

A custom endpoint can see network metadata and the accounts your client requests. Anyone with access to your browser profile can read saved URLs. Avoid embedding secrets in a build or sharing screenshots of a credentialed endpoint.

The [CLI](CLI.md) accepts `HURRICASH_RPC_URL` or repeated `--rpc URL` flags. A self-hosted [relayer](RELAYERS.md) can use its own HTTPS provider or the public RPC list. The preset endpoints are listed in [the SDK](https://github.com/hurricash/hurricash-sdk/blob/main/packages/sdk/src/rpc-endpoints.ts).

## Resolve an RPC error

Confirm that the endpoint serves Solana Mainnet, supports finalized account reads and allows requests from your origin. If a provider is behind or rate limited, try another provider. A genesis or program mismatch should stop signing. If an error occurs after the wallet has signed, check the signature before sending any further transaction.
