# SDK and API

The SDK exports wire primitives at `@hurricash/sdk`, transaction builders at `/chain`, relayer helpers at `/relayers`, and the generated clients at `/pool` and `/probe`. Money is encoded as unsigned integer lamports or token base units. Address strings are base58. Hash strings returned by HTTP are lowercase hex.

## Classic worker

Use the HTTPS endpoint in the finalized registry. The developer worker on Mainnet uses `https://hurri.cash/mainnet-worker`. Check the configured network, program and registry deployment pins before sending a withdrawal.

| Request | Result |
| --- | --- |
| `GET /health` | HTTP 200 when ready or 503 when unavailable. The response includes the worker address, record, genesis, release and availability. |
| `GET /health?challenge=<nonce>` | A signed reply to 16 fresh random bytes encoded as 32 lowercase hex characters. HTTP 200 alone does not indicate readiness. |
| `POST /v2/withdrawals` | A single public proof and its payout terms, encoded as JSON. The worker checks the quote, proof and network fee before signing. |

For an on-demand worker, match the nonce, record, genesis, worker and release to the request and registry. Decode `availabilitySignature` from base64 and verify the Ed25519 signature with the registered worker key over these UTF-8 bytes, with no trailing newline.

```text
HURRI/availability/2/<genesis>/<record>/<worker>/<nonce>/on-demand/<ready>
```

Use `1` for ready and `0` for unavailable. Require `liveness` to equal `on-demand` and `available` to be true. The older `signature` field proves key ownership only. A signed availability reply can replace the timestamp check in the client. The worker still has to satisfy the on-chain heartbeat, stake, balance and fee checks in the payout transaction.

Send exactly eight fields in the withdrawal request. Use the denomination string for `pool`, base58 addresses for `recipient` and `feeRecipient`, a decimal string for `feeLamports`, a positive integer for `expirySlot` and lowercase hex for `root`, `nullifier` and `proof` (32, 32 and 256 bytes respectively). Keep the note and secret on the user's device.

HTTP 202 reports `submitted` or `submission_unknown` with a signature and last valid block height. Check the finalized spend record on Solana before trying again. An existing matching payout returns HTTP 200 with `state` set to `finalized`. [Withdrawal choices](WITHDRAWALS.md)

## Legacy v1 API

The following sections cover earlier notes and the Devnet gateway.

## Derive a pool and commitment

```ts
import { bytesToHex, noteIdentifiers } from '@hurricash/sdk';
import { chainPool } from '@hurricash/sdk/chain';

const config = await fetch('/v1/relay/config').then(r => r.json());
const pool = await chainPool(config.genesis, '25');
const secret = crypto.getRandomValues(new Uint8Array(64));
const commitment = bytesToHex(noteIdentifiers(secret, pool.context).commitment);
```

For a portable backup, use `makeBearerNote(genesis, poolId)` from `@hurricash/sdk/bearer-note` on the holder's device. Its `text` field holds the spending credential. Save the text privately. Pass the returned object to `encodeDepositInvoice` to produce an invoice for the payer. Use `readDepositInvoice` on the paying device to recover the public commitment. Keep secret bytes out of logs. [Wire format](PROTOCOL.md#note-and-invoice-formats)

The SDK's `depositInstruction` takes the next finalized leaf index so it can select the right commitment page. Before signing, `node.depositEntry(poolId, commitment)` reports whether the same commitment already has a finalized entry. If a competing deposit advances the pool across a page boundary, fetch the new index and rebuild. The pool program checks the page at execution.

## Gateway

The browser and independent clients can use `createPoolRpc(url, expectedGenesis)` from `@hurricash/sdk/rpc`. Its `pools`, `leaves`, `directory`, `quote`, `submit` and `receipt` methods use standard Solana RPC. They check the network identity, derive program addresses and request finalized account data. Each wallet-paid transaction is identified by its original fee-payer signature. [Direct RPC access](LOCAL.md#use-an-existing-solana-node)

| Request | Response |
| --- | --- |
| `POST /v1/web-release/rpc` | Read-only Solana JSON-RPC mirror for the web release. Supports `getGenesisHash` and finalized `getAccountInfo` for the published program and its loader data account |
| `GET /v1/relay/config` | Genesis hash, wallet chain, pool program, sponsor, finalized slot, blockhash, last valid block height and private settlement capability |
| `POST /v1/transactions` | Validate a fully signed wallet-paid transaction and send its exact bytes to Solana RPC |
| `GET /v1/transactions/{signature}` | Read transaction finality directly from Solana RPC, including signatures submitted by a different operator |
| `POST /v1/relay` | Submit a signed binary transaction, at most 1,232 bytes. Returns a signature and queue state |
| `GET /v1/relay/{signature}` | State, attempt count, sponsorship and error information |
| `GET /v1/status` | Proof profile, program addresses, network, private settlement capability and index health |
| `GET /v1/activity` | Up to 100 finalized signature records for the pool and verifier programs |
| `GET /v1/pools` | Pool PDA, vault, amount in lamports, count, root and observed slot for each denomination |
| `GET /v1/pools/{id}/entries/{commitment}?minContextSlot=123` | Finalized deposit entry, depositor, leaf index and observed slot. Returns JSON `null` if the address is unallocated. The optional slot sets a lower bound on the RPC snapshot. |
| `GET /v1/pools/{id}/leaves?from=0&limit=128` | Consecutive commitment hex strings. Maximum page size is 512 |
| `GET /v1/pools/{id}/witness/{index}` | Snapshot root, count, 20 siblings in bottom-up order and observed slot |
| `GET /v1/relayers` | Registry, stakingMode, bootstrapOperator, staking mint, decimals, SOL reserve and operator eligibility and rates |
| `GET /v1/pools/{id}/quotes/{record}` | Worker's address, HTTPS endpoint, fee in basis points, fee lamports and recipient lamports |
| `POST /v1/preflight` | Verify a binary public statement and Postcard proof. Returns the public digests and `verified` |

With no `DATABASE_URL`, the relay validates the signed bytes, submits them to Solana RPC and reads the signature's finality from the validator. A missing signature has state `unknown`. Another instance on the same network can look up the signature within the RPC's retained history. Pool roots and commitment pages come from finalized program accounts. Full public pages can be cached and used to reconstruct the root.

Configuring PostgreSQL enables the optional historical index, sponsored deposits and durable outbox. The outbox retains the signed bytes for retries and adds the states `queued` and `expired`. Resolve the original signature before requesting a fresh signature after expiry. [Independent gateway setup](LOCAL.md#use-an-existing-solana-node)

The gateway may sponsor an eligible deposit when the wallet has signed its part. The sponsor has a configurable rolling 24-hour limit. Other supported pool instructions require the submitting wallet to cover fees. Proof verification uses two bounded child processes. HTTP 422 means the proof or its encoding failed verification, 429 means both workers are busy and 503 indicates unavailable data or services.

## Durable payout receipts

Call `createPoolRpc(url, expectedGenesis).payoutReceipt(poolId, nullifier)` from `@hurricash/sdk/rpc` with a denomination such as `'25'` and a 48-byte nullifier. The SDK derives the permanent spent address and reads its finalized account. An absent account returns `null`. An original 88-byte record returns `kind: 'legacy-spend'` with the pool address and hex nullifier. A version 1 receipt returns `kind: 'payout'` with the same identity plus `root`, `recipient`, `feeRecipient`, `denominationLamports`, `feeLamports`, `expirySlot` and `settlementSlot`. Lamports and slots are decimal strings. Subtract the fee from the denomination to recover the recipient's share.

## Batched proof uploads

On a qualification ledger, use the standalone CLI to quote the public packet, resume an upload and reclaim its rent. The browser can export the packet. The CLI returns the sealed buffer address used for submission. Each batch publicly identifies its signer. Funding or signing an upload with the depositor's wallet can link the deposit wallet to the withdrawal proof. [CLI instructions](https://github.com/hurricash/hurricash-cli#upload-a-public-proof-on-a-qualification-ledger)

The `proofUploadBatch` builder in `@hurricash/sdk/chain` takes the chain configuration, authority, buffer, full public packet and starting byte offset. It returns an unsigned Solana v1 transaction and the next offset. Sign with the upload authority and submit the encoded transaction to the operator's Solana RPC with `encoding: "base64"`. Wait for confirmation before advancing. After an interruption, read the upload account's recorded byte count and resume there. Repeating previously written bytes is safe when they match exactly. The public wallet relay accepts legacy messages.

A full SHA3-384 packet can require more than 600 sequential batch confirmations. The sealed-buffer form uses an editable 4,500-slot validity. The CLI accepts `--valid-for-slots 4500` when proving. Each packet also depends on a checkpoint that expires after 64 newer deposits. Extending the slot deadline leaves that separate deposit limit in force. The buffer must be initialized before the first write. After the last write, seal the buffer and check its contents. Its authority recovers the temporary rent at closure. [Measured upload costs](NOTES.md#solana-network-fees)

## Worker endpoint

The registry publishes a different base URL for each operator. Send `application/octet-stream` to `POST /v1/jobs?pool=25&recipient=<address>&expiry=<slot>`. The body is the public packet including its 240-byte statement. `GET /v1/jobs/{id}` returns the worker's recorded decision and any settlement signature. A v1 proof-verification receipt has `settlementSignature: null`. A stale quote, root or spent nullifier is rejected. [Operator guide](RELAYERS.md)

For a prepared withdrawal, send `application/octet-stream` to `POST /v1/withdrawals?pool=<id>&recipient=<address>&expiry=<slot>&buffer=<address>&session=<address>`. The body is the 240-byte public statement from the accepted verification session. The full public packet is also accepted for worker-funded receipt rent. The worker checks the finalized seal and verifier-owned session, confirms both carry the same statement, checks the payout terms and checkpoint, then runs validator preflight before signing. The preparer funds and later closes the temporary accounts. By default the worker pays the final transaction fee and funds the permanent spent record. Disabled deployments return HTTP 503.

To pay the spent record's rent from a separate wallet, add `rentPayer=<address>` to the prepared request and send the 240-byte statement. HTTP 200 returns `state: "awaiting_rent_signature"`, `blockhash`, `lastValidBlockHeight`, `checkpointCommitment` (96 hex digits), `receiptRentLamports`, `networkFeeLamports` and an opaque `ticket`. Rebuild the withdrawal locally using that lifetime and checkpoint, the proof's payout terms and the finalized operator record. The rent payer is the pool instruction's payer. The worker is the transaction fee payer and fee recipient. Check the on-chain terms and costs before signing the message with the rent payer.

Repeat the same POST with the ticket and base58 rent-payer signature in the `ticket` and `rentSignature` query parameters. The worker checks the signature against the transaction it constructs, checks the quoted costs and expiry again, then adds its signature and broadcasts the single payout transaction. The network charges the worker for two signatures. The rent payer funds the spent record in the same transaction. A worker restart invalidates outstanding tickets. Query the payout receipt after an interrupted submission before requesting a fresh ticket.

An operator offering worker-funded verification accepts the full public packet without either query parameter. Request `GET /v1/withdrawals/estimate?pool=25&packetBytes=<size>&expiry=<slot>` to retrieve the selected transport, registered fee, temporary rent, network-fee allowance, minimum remaining slots and current eligibility. A worker rejects an unaffordable fee, inadequate reserve or short authorization before uploading. The operator response uses decimal strings for lamports.

A newly accepted worker-funded job returns HTTP 202 with `state: "verifying"`, `job` and `phase`. Poll `GET /v1/withdrawals/<job>` at the same operator. A submitted payout includes its signature. The on-chain spent record remains available by pool and nullifier after the worker has reclaimed rent.

A prepared payout submitted to Solana returns HTTP 202 with `state`, `signature` and `lastValidBlockHeight`. The state is `submitted` on RPC acknowledgement or `submission_unknown` when the signed transaction's broadcast outcome is uncertain. For recovery use `GET /v1/withdrawals?pool=<id>&nullifier=<96-lowercase-hex>`. Append `&signature=<signature>` to check a particular submission. The finalized spend account can be read through any matching RPC. When transaction history is available the worker also checks the successful finalized transaction, slot, program, pool, spent address and withdrawal terms before returning `settlementSignature`.

| Receipt state | Meaning |
| --- | --- |
| `unspent` | No spend at the observed finalized commitment. A recent submission may still land. |
| `legacy_spend` | A record from the earlier nullifier-only layout exists. |
| `payout_recorded` | The finalized account contains the payout terms. A matching transaction signature was unavailable. |
| `finalized` | The finalized account and matching successful transaction both identify the payout. |

## Integer fee arithmetic

```ts
import { rateFee, formatUnits } from '@hurricash/sdk/relayers';

const gross = 25_000_000_000n;
const fee = rateFee(gross, 30);
formatUnits(fee, 9);         // '0.075'
formatUnits(gross - fee, 9); // '24.925'
```
