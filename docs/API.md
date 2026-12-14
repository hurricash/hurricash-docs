# SDK and API

The [TypeScript SDK](https://github.com/hurricash/hurricash-sdk) reads the registry and pool accounts through Solana RPC. A relayer has a separate HTTPS interface. The signer and private note remain on the user's side.

## Verify the deployment

Run the checks from a clean SDK checkout using Node.js 24 or later.

```sh
git clone https://github.com/hurricash/hurricash-sdk.git
cd hurricash-sdk
npm ci --ignore-scripts
npm run typecheck
npm run check:artifacts
npm test
npm run check:mainnet
```

The last command reads both program deployments, the six pools and the registry without a wallet. To also request a signed availability response and calculate payouts for one selected operator, pass its public record address as `npm run check:mainnet -- "$RECORD"`.

Use `classicContext` for the pool, `parseClassicPin` for the manifest and `assertClassicRelease` to compare the programs with the pinned release. Read the commitment pages in order. Use `proveWithdrawal` locally. [Classic v2](PROTOCOL.md) describes the proof inputs.

## Relayer stake

The directory returns exact strings for token amounts. During bootstrap, `activationSupplyBaseUnits` is null and `requiredStakeBaseUnits` is zero. After activation, the proposed registry format keeps the existing 113-byte prefix and appends the mint's activation supply as a little-endian u64. The SDK computes `requiredStakeBaseUnits` as the ceiling of that value divided by 200. Compare it to `stakedUnits` using integers. Use `requiredStake` for display in HURRI.

## Classic worker

Append paths to the registered endpoint, preserving its path prefix. Only contact a selected operator or a trusted first-party endpoint. Do not follow redirects.

**GET `/health`** returns the worker, registry record, genesis, availability and deployment information. For a signed check, append `?challenge=` followed by 16 random bytes encoded as 32 lowercase hexadecimal characters. Use a fresh challenge every time. Verify the response with the worker public key in the registry.

The signed UTF-8 message joins these fields with a slash.

```text
HURRI/availability/2/{genesis}/{record}/{worker}/{challenge}/on-demand/1
```

Use `checkedClassicQuote` in [the availability module](https://github.com/hurricash/hurricash-sdk/blob/main/packages/classic/src/availability.ts). It checks the response and derives the fee and payout from registry data. The signature attests to worker availability. The registry supplies the fee.

**POST `/v2/withdrawals`** accepts JSON with the following public fields.

| Field | Encoding |
| --- | --- |
| `pool` | Denomination string such as `"1"` |
| `recipient`, `feeRecipient` | Solana addresses. The fee recipient is the selected worker |
| `feeLamports` | Decimal integer string |
| `expirySlot` | JSON integer |
| `root`, `nullifier` | 32 bytes each, lowercase hexadecimal |
| `proof` | 256 bytes, lowercase hexadecimal |

HTTP 202 with `submitted` or `submission_unknown` includes the signature and last valid block height. HTTP 200 with `finalized` reports an existing payout. Verify the finalized spend record on Solana and compare the recipient, fee recipient and amount before reporting success. If the connection drops, reconcile that same nullifier before retrying.
