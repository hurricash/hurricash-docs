# Run a relayer

The operator wallet controls registration and the worker wallet signs heartbeats, pays network fees and receives withdrawal fees. Keep the operator key off the VPS. The directory reads the admission rules and worker balance from finalized Solana accounts. [Become a relayer](https://hurri.cash/relayers)

Build the Rust worker and follow the [operator setup](https://github.com/hurricash/hurricash-relayer#worker-setup). References to deployment scripts and service units in this article refer to the original development workspace.

## Before HURRI launches

At initialization, the program records one developer operator address and the required worker SOL reserve. Only that operator can register a relayer in this phase. It can assign a dedicated worker wallet. A worker needs enough SOL for the reserve and the next transaction fee. The Mainnet worker signs an availability check when the app requests it. A user can select this relayer and inspect its rate without holding HURRI.

## Classic withdrawals on Mainnet

The browser reads the worker address, endpoint, fee and balance from Solana. It sends a random challenge to the registered HTTPS endpoint. The worker signs its answer without sending a transaction. The browser checks the signature and the configured program release before quoting a fee and again before preparing the withdrawal.

The worker signs one transaction containing the registry heartbeat and the withdrawal. The pool checks the proof, the updated registry record and the agreed fee. It pays the recipient and worker from the vault. A failed withdrawal rolls back the heartbeat and the payout together. Solana can still charge a network fee for a failed transaction.

The Mainnet registry requires a **0.05 SOL** balance after the network fee. At 5,000 lamports per signature, a worker with one signature needs **0.050005 SOL** before submitting. The reserve stays in the worker wallet. Keep a margin for failed transactions. The worker checks the network fee for the exact message before signing.

For example, a 0.1 SOL withdrawal at 0.30% pays 0.0997 SOL to the recipient and 0.0003 SOL to the worker. With a 0.000005 SOL network fee, the worker keeps 0.000295 SOL before hosting and RPC expenses. Health checks spend zero SOL. [Solana fees](https://solana.com/developers/docs/core/fees/fee-structure) · [Worker API](API.md#classic-worker)

## Public Devnet

Read the finalized program authorities, all seven pools and vaults, and the developer registry with this command. An optional public operator address adds its current balance to the estimate for pending pool and registry transactions.

```sh
node --import tsx scripts/public-devnet-setup.ts status --operator "$DEVNET_OPERATOR"
```

Once both program binaries have been verified, the upgrade authority can initialize the pools and the developer registry. The command uses the public Devnet genesis and verifies the resulting accounts. A repeat run skips accounts that already match. The default worker reserve is 0.05 Devnet SOL.

```sh
node --env-file=.env --import tsx scripts/public-devnet-setup.ts initialize
node --env-file=.env --import tsx scripts/public-devnet-setup.ts register \
  --worker "$DEVNET_WORKER" --endpoint https://hurri.cash/devnet-worker --fee-bps 30
```

The worker proves control of its key at the HTTPS endpoint before registration. Its service runs under a dedicated system account and uses a separate Devnet keypair and job directory. The signed challenge endpoint answers before registration. The ordinary `/health` endpoint returns HTTP 200 after a finalized heartbeat. For worker-funded jobs, the Devnet service permits up to 0.04 SOL in nonrecoverable costs per withdrawal and requires the quoted relayer fee to cover them. Temporary account rent is a separate working-capital requirement.

## When staking opens

A token launch and registry activation are separate events. Check the mint address in [the directory](https://hurri.cash/relayers) against the official announcement before staking. The registry binds the mint once. Every relayer, including the launch operator, needs at least **2,000 HURRI** in escrow after activation.

1. Use an operator wallet that holds HURRI and enough SOL for registration and escrow rent. Keep the operator key off the server.
2. Provision a dedicated worker key and transfer enough SOL to cover the 0.05 SOL reserve and transaction fees. The minimum for one signature at 5,000 lamports is 0.050005 SOL. Allow for failed transactions.
3. Set up an always-on server, a Solana Mainnet RPC and a public HTTPS endpoint. Keep credentials out of the endpoint URL.
4. Open **Become a relayer**, connect the operator wallet and enter the worker address, HTTPS endpoint and fee. Select **Stake HURRI and register**. Review the token amount and account creation costs before approval.
5. Copy **Relayer record** from the directory to the worker configuration. Start the worker, run its readiness check and check a signed quote with the CLI. Directory entries marked **Check on selection** are contacted only when selected.

```sh
hurricash classic relayers --cluster mainnet
hurricash classic quote 0.1 --cluster mainnet --relayer "$RECORD"
```

The program supports the SPL Token and Token-2022 interfaces. Registry initialization accepts a mint with disabled freeze authority and allows only metadata or metadata-pointer extensions on Token-2022. This excludes transfers subject to fees, hooks or permanent delegates. Each stake transfer also checks the actual amount credited to escrow. Fees range from 25 through 35 basis points inclusive. Each fee is `floor(denominationLamports × basisPoints / 10000)`. A 50 SOL withdrawal at 0.35% pays a 0.175 SOL fee and sends 49.825 SOL to the recipient. Fee income depends on finalized withdrawals and transaction costs.

## VPS process

Build the native worker and RPC proxy on a host matching the server architecture.

```sh
cargo build --locked --release -p hurricash-server --bins
```

Install `target/release/hc-relayer` and, if hosting the web RPC, `target/release/hc-rpc`. Run each service under its own account. Use a private state directory with mode 0700 and a worker keypair file with mode 0600. Use `hc-relayer provision <path>` only when setting up a worker identity. Check the printed public address against the registered worker. Keep the operator and deployment keys off the worker host.

The following settings are for a dedicated Mainnet Classic worker. Replace the bracketed values with the registered details and the verified release JSON. The release pins the genesis, deployment slots, program hashes and upgrade authorities.

```sh
HC_GENESIS=5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d
HC_CLASSIC_MAINNET=1
HC_CLASSIC_ON_DEMAND=1
HC_CLASSIC_RELEASE='<verified release JSON>'
HC_CLASSIC_STATE_DIR=/var/lib/hurricash-mainnet/classic
HC_WITHDRAWAL_CAP_LAMPORTS=10000
HC_RELAYER_RECORD=<registered-record-address>
HC_WORKER_KEYPAIR=/var/lib/hurricash-mainnet/worker.json
HC_PUBLIC_ENDPOINT=https://<registered-host>/mainnet-worker
HC_WORKER_BIND=127.0.0.1
HC_WORKER_PORT=19461
HC_RPC_MODE=public
HC_WEB_ORIGIN=https://<app-host>
```

Use the same service account and environment for `hc-relayer check`. It checks the release, registration, balance and local state without broadcasting a transaction. A stale heartbeat can coexist with an available on-demand worker. Check the reserve and public signed response before advertising availability.

The systemd unit in `deploy/hurricash-mainnet-relayer.service` reads `/etc/hurricash-mainnet/worker.env`. Forward the registered HTTPS path to the loopback listener. For native TLS set `HC_TLS_CERT` and `HC_TLS_KEY`. Install the unit, verify its executable path, reload systemd and enable the service. Keep only one process signing for a given worker. [RPC selection](RPC.md#operator-endpoints)

## Health, downtime and rotation

The Mainnet worker checks its public endpoint and reads its registration and balance every 30 seconds. Idle checks create no Solana transactions. The registry accepts an observed slot at most 150 slots old. Classic checks the 120-second heartbeat window during settlement. Devnet workers serving earlier note formats still send periodic heartbeats using test SOL.

Monitor `GET /health`. HTTP 200 indicates readiness and 503 indicates that the worker cannot currently accept requests. A challenge response can carry a valid signature with `available: false`. Alert on a falling balance, lagging RPC, repeated submission failures or a failed readiness check. The [Mainnet endpoint](https://hurri.cash/mainnet-worker/health) reports `on-demand` and an empty standalone heartbeat signature.

Use **Update** to change the fee, endpoint or worker. A change of key or endpoint clears the last heartbeat. Fund the new worker and verify its signed response. **Stake** adds tokens to escrow. **Unstake** transfers them to the owner's HURRI account. After activation an escrow below 2,000 HURRI removes the operator from withdrawal selection.

## Legacy Devnet withdrawal jobs

The user chooses a worker and fee before proving. The worker checks the network, available root, unspent nullifier, fee and payout intent. For full proof submissions it runs a local, time-limited verifier. Heartbeats, checkpoints, terms and spent receipts use finalized Solana RPC. A stateless worker returns a deterministic receipt ID for proof checks. Operators who set `HC_WORKER_DB` to a private SQLite file expose `GET /v1/jobs/<id>` for 30 days. A `proof_verified` receipt reports a proof check. A payment receipt requires finalized settlement on Solana.

For a **prepared withdrawal**, the preparer funds the upload and verification accounts. Once Solana finalizes acceptance, send the 240-byte public statement to the selected worker with the sealed buffer address and verification session address. The worker checks the upload owner, seal, session pin and statement against the same finalized bank. It submits one payout transaction. The preparer closes the temporary accounts to recover the rent. Preparation transactions publicly identify the funding wallet.

The final payout can have a separate **receipt rent payer**. That wallet authorizes the pool instruction that creates the permanent spent record. The worker checks the authorization and covers the network fee for the two-signature transaction. The registered operating reserve must still be available after fees. Both signing addresses appear on-chain. If the request omits the rent payer, the worker covers both the network fee and the spent record. [Prepared submission and signing](API.md#worker-endpoint)

For a **worker-funded withdrawal**, send the full packet and omit both account addresses. The worker creates its own proof buffer, signs the upload and verification transactions, submits the payout, then closes its temporary accounts. Its operating wallet receives the recovered rent.

After an interrupted request, query the finalized receipt by pool and nullifier before retrying. The optional job archive contains preflight decisions. The permanent pool account records settlement. [Worker API](API.md#worker-endpoint)

For prepared submissions, the worker records the signed transaction’s signature, request digest and last valid block height before broadcasting. Workers with `HC_SPONSOR_STATE_DIR` use that directory. A prepared-only operator can enable the same recovery by setting `HC_PREPARED_STATE_DIR` to a private, persistent directory. After a restart the worker checks the saved signature and waits for finality or blockhash expiry before accepting another payout. If the process stopped before broadcast, the authorization can be renewed after expiry. A stateless worker keeps its pending attempt in memory. After its restart, check the original signature and wait for its blockhash to expire before funding a new attempt to avoid a second network fee.

## Worker-funded verification

Set `HC_SPONSOR_STATE_DIR` to a private writable directory such as `/var/lib/hurricash/sponsored`, and configure `HC_WITHDRAWAL_CAP_LAMPORTS`. The cap limits the worker's authorized transaction expenses and permanent account rent. `HC_WITHDRAWAL_SUBSIDY_LAMPORTS` explicitly permits an operator subsidy. The wallet must also hold its registered operating reserve and enough SOL to advance temporary rent. The worker quotes network fees and rent through its configured RPC before committing funds.

The public Devnet worker reserves 0.05 Devnet SOL for operations. Its allowance per withdrawal is 0.04 Devnet SOL, including up to 0.034 Devnet SOL of operator subsidy. The subsidy can cover legacy proof uploads for the smallest pools. The pool deducts the registered relayer fee from the note amount at payout. The two budget settings in `deploy/devnet-sponsorship.env` belong in `/etc/hurricash-devnet/worker.env` on the Devnet host.

Query `GET /v1/withdrawals/estimate` with `pool`, `packetBytes` and the proof's `expiry` slot. Compare the operating wallet balance with `minimumBalanceLamports`, which includes refundable rent, the irreversible allowance and the reserve. `irreversibleAllowanceLamports` covers network fees and permanent account funding. The worker accepts one sponsored withdrawal at a time. An eligible quote can change before submission. An ineligible quote returns `busy`, `fee-budget`, `insufficient-balance` or `expiry-too-soon` in `reason`. For an accepted job, use its status URL until the payout finalizes and the worker recovers its rent.

Set `HC_SPONSOR_V1_UPLOAD=1` to probe the selected RPC with a full-size version-1 transaction during admission. A supported network carries up to 3,739 proof bytes per upload transaction. A network that explicitly rejects the format receives a legacy quote with 900-byte writes. Once a job is accepted, the signed fee allowance continues to apply across retries and changes of transport. A network interruption pauses the job at its last saved signature. Admission reserves three slots per authorized transaction and another 128 slots for finality. The estimate endpoint returns the resulting minimum for the packet size and transport.

The worker records the public proof, request, fee allowance and pending signed transaction in its private operating directory. After restart it reconciles the signature and reads the upload offset and verification cursors from Solana. The worker keeps a compact outcome for each previously charged authorization. Reposting the same authorization cannot start another paid attempt. Keep this directory mounted across service restarts and assign one running worker to each operating key. The pool, commitments, verifier decisions and spent-nullifier receipt are held on-chain. A separate SQLite receipt archive is optional.

During verification, the operator checks the 64-deposit root window, payout expiry, relayer terms and available reserve. An expired attempt stops and closes the temporary accounts. A completed attempt releases rent after the finalized spent account matches the recipient, fee and expiry. The verification sequence remains available for later withdrawals.

A 25 SOL withdrawal on the private Agave qualification network paid 24.925 SOL to the recipient and 0.075 SOL to the operator. Its 2,788 worker transactions cost 0.013955 SOL in network fees, including the 639 version-1 uploads. The worker recovered 16.849004640 SOL in temporary rent across nine accounts. The worker's estimate endpoint reads the configured network's fees and rent for each new job. [Finalized withdrawal record](../verification/results/staged-worker-agave.json) · [Fees by instruction](../verification/results/staged-worker-agave-fees.json)

## Launching HURRI on pump.fun

Hurricash can use a pump.fun Token-2022 mint with six decimals. After launch, inspect the finalized creation transaction and verify the mint address, token owner, decimals and transfer behavior. The pool program's upgrade authority activates that exact mint in the network registry. The registry does not need the token mint authority. [Pump coin creation instructions](https://github.com/pump-fun/pump-public-docs/blob/main/docs/instructions/COIN_CREATION.md)

## Finishing a pinned withdrawal for another operator

After `begin_verification` pins the sealed proof upload, another payer can finish the same withdrawal using its own signing key. The proof fixes the recipient, fee recipient, amount and expiry. The payer can recover the session and its progress from Solana accounts. The original operator can return later to close the accounts and collect the rent.

Sponsorship is an explicit grant. The sponsor pays the remaining transaction fees and funds any missing verification accounts. The original session owner receives the rent when those accounts close. The normal worker signs and funds its own sessions. Use the sponsorship instructions only after approving the grant for a specific session and reviewing the current fees, rent and expiry.

| Missing checkpoint | Instruction signed by the sponsor |
| --- | --- |
| Out-of-domain openings | `sponsor_bound_ood` |
| PCS transcript | `sponsor_bound_pcs` |
| Merkle openings | `begin_mmcs` |
| AIR constraints | `sponsor_air` |
| DEEP opening reduction | `sponsor_reduction` |
| FRI folds | `sponsor_fri` |

Each `sponsor_` instruction uses the same account order and arguments as the corresponding `begin_` instruction. Continue existing checkpoints from their recorded cursors. `sponsor_fri` needs a newly created, verifier-owned, 17,033-byte account whose keypair also signs initialization. Submit `accept_verification` after all seven Merkle roots and all 88 FRI folds pass, then submit the ordinary pool withdrawal with the accepted session as its public-input account. The permanent nullifier prevents a second payout.
