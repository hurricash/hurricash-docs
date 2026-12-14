# Solana RPC endpoints

The Mainnet pool on hurri.cash tries Helius first. Browser requests go through `/rpc/mainnet` so the API key stays on the server. The site can see the RPC requests it forwards. To use your own provider directly, open **RPC connection**, enter its HTTPS URL and select **Apply connection**.

When the primary endpoint is unavailable, the browser rotates through PublicNode, Pocket and Tatum directly. The Mainnet relayer connects to Helius independently and has its own fallback connections. Devnet uses its separate public providers.

Hurricash uses HTTPS JSON-RPC to read the ledger and submit signed transactions. The SDK checks each provider's genesis hash. In the December 11 Jakarta release check, both Devnet providers served finalized slots. On mainnet, PublicNode and Pocket served the requests while Tatum returned HTTP 429 with a 60-second cooldown. [Endpoint checks](../verification/results/public-rpc-endpoints.json) · [Live rotation trace](../verification/results/public-rpc-round-robin.json)

| Cluster | Anonymous endpoint | Provider and published limits |
| --- | --- | --- |
| Devnet | `https://api.devnet.solana.com` | Solana lists 100 requests per 10 seconds per IP, including 40 for any one method. [Cluster limits](https://solana.com/developers/docs/references/clusters) |
| Devnet | `https://solana-devnet.gateway.tatum.io` | Tatum allows five anonymous requests per minute. Hurricash shares one pacing budget between Tatum's public URLs. [FREERPC](https://freerpc.com/solana) |
| Mainnet | `https://solana-rpc.publicnode.com` | Allnodes provides shared HTTPS access and applies rate limits. Its Solana page does not give a numerical anonymous quota. [PublicNode](https://solana.publicnode.com/) |
| Mainnet | `https://solana.api.pocket.network` | Pocket lists 2,000 requests per minute per IP and an aggregate limit of 10,000 requests per second per endpoint. [Pocket public portal](https://docs.pocket.network/developers/supported-chains/) |
| Mainnet | `https://solana-mainnet.gateway.tatum.io` | The same five-request public allowance applies. [FREERPC](https://freerpc.com/solana) |

The read-only qualification checks the genesis hash and finalized slot. It also samples account reads, blockhashes, signature confirmations and transaction history. The Devnet history sample uses the Hurricash pool deployment. The Mainnet sample uses a recent vote transaction. Each result records the method and slot or the error returned. The check sends no transactions. [Endpoint evidence](../verification/results/public-rpc-endpoints.json)

The probe finished on 10 December 2026 at 21:26:43 UTC. All five endpoints allowed a JSON POST from `https://hurri.cash` in the browser preflight. Each returned the System Program account, a fresh blockhash, a finalized signature status and the corresponding transaction. Both Devnet endpoints located the pool deployment at slot 531673898. [Probe results](../verification/results/public-rpc-endpoints.json)

PublicNode and Pocket also returned a Mainnet vote signature through `getSignaturesForAddress`. Tatum Mainnet returned provider code `-16401` for that method. It accepted `getTransaction` when given the known signature. [Method permissions](https://docs.tatum.io/docs/gateway-limits)

Run the qualification from the repository root. It paces both Tatum hosts together. The output option lets operators keep a timestamped copy before changing the catalog.

```sh
python3 verification/rpc_endpoints.py --output /tmp/hurricash-rpc-check.json
```

## Operator endpoints

Set `HC_RPC` on the worker to pin one URL. It takes precedence over the other settings. To supply a cluster-specific list, set `HC_PUBLIC_DEVNET_RPC_URLS` or `HC_PUBLIC_MAINNET_RPC_URLS` to a JSON array in the worker's environment. Set `HC_RPC_MODE=public` to select the anonymous catalog when no URL or list is configured. Supply the **full HTTPS endpoint issued to your project** for each authenticated provider. Treat project IDs embedded in paths or query strings as credentials. Keep those URLs in the server environment and out of browser bundles, public manifests and logs.

For example, a Devnet worker can read the following entry from its service environment file after its operator replaces each placeholder with their own key.

```dotenv
HC_PUBLIC_DEVNET_RPC_URLS='["https://devnet.helius-rpc.com/?api-key=YOUR_HELIUS_KEY","https://solana-devnet.g.alchemy.com/v2/YOUR_ALCHEMY_KEY"]'
```

| Provider | Endpoint issued to the operator |
| --- | --- |
| Helius | Mainnet uses `https://mainnet.helius-rpc.com/?api-key=YOUR_KEY`. Devnet uses `https://devnet.helius-rpc.com/?api-key=YOUR_KEY`. [RPC endpoint reference](https://www.helius.dev/docs/api-reference/endpoints) |
| Alchemy | Select the cluster and copy the HTTPS URL from the app dashboard. The URLs contain the app key after `/v2/`. [Mainnet](https://www.alchemy.com/rpc/solana) · [Devnet](https://www.alchemy.com/rpc/solana-devnet) |
| QuickNode | Create a Solana endpoint for the required network and copy its authenticated HTTPS URL. [Solana endpoints](https://www.quicknode.com/chains/solana) |
| Chainstack | Create a Solana node for the selected network. A Mainnet URL can take the form `https://solana-mainnet.core.chainstack.com/YOUR_ENDPOINT_ID`. [Solana endpoints](https://chainstack.com/build-better-with-solana/) |
| Ankr | Generate the project's API key and use the HTTPS endpoint from the dashboard. The anonymous Devnet check returned an authentication error. [Ankr authentication](https://www.ankr.com/docs/rpc-service/getting-started/basics-public/) |
| dRPC | The Solana chain pages designate their HTTPS and WebSocket URLs for paid plans. [Mainnet](https://drpc.org/chainlist/solana-mainnet-rpc) · [Devnet](https://drpc.org/chainlist/solana-devnet-rpc) |
| GetBlock | Generate a Solana endpoint in the dashboard. GetBlock supports shared and dedicated nodes. [Solana access](https://getblock.io/nodes/sol/) |

A public read does not establish a provider's archive retention, method permissions or transaction throughput. Check the required Hurricash workload against the limits on the account used by the worker. [Solana production RPC guidance](https://solana.com/developers/docs/payments/interacting-with-solana)

## Candidates outside the default catalog

The sample from the Hurricash web origin received HTTP 403 for both Solana Mainnet hostnames, HTTP 429 from OnFinality and HTTP 403 from Ankr Mainnet. The SubQuery hostname did not resolve. Both OMNIA URLs timed out. These observations describe that route and time. Operators can repeat the check from their deployment region. [Evidence](../verification/results/public-rpc-endpoints.json) · [OnFinality](https://www.onfinality.io/en/networks/solana) · [SubQuery](https://subquery.network/rpc/list) · [OMNIA](https://docs.omniatech.io/public-rpc-endpoints)

Alchemy publishes app-specific Solana URLs. Lava's supported-chain directory supplied no Solana URL at the time of review. The catalog includes neither guessed hostnames nor credentials taken from another project. [Alchemy Solana access](https://www.alchemy.com/rpc/solana-devnet) · [Lava supported chains](https://docs.lavanet.xyz/supported-chains/)
