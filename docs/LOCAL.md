# Run the local stack

> This article records work in the original development workspace. Commands that use its validator, deployment scripts or qualification fixtures require that workspace. For the public repositories, see the [interface](https://github.com/hurricash/hurricash-interface), [SDK](https://github.com/hurricash/hurricash-sdk) and [relayer](https://github.com/hurricash/hurricash-relayer) build instructions.

Use Node.js 26, npm, Rust with the WebAssembly target, wasm-bindgen CLI 0.2.130, Agave 4.4.2, Solana platform-tools v1.58 and Python 3 with `cryptography`. Add Agave's `bin` directory to PATH or set `HC_VALIDATOR`. The optional archival index uses PostgreSQL. Set `HC_PG_BIN` to its binary directory when enabling it. Run commands from the workspace root.

## Build

```sh
npm ci
rustup target add wasm32-unknown-unknown
cargo install --locked wasm-bindgen-cli --version 0.2.130
npm run generate:client
npm run build
npm run build:worker
cargo build --locked --release -p hurricash-gateway
python3 scripts/build-pool.py
python3 scripts/build-verifier.py
```

The generated SDK includes clients for both programs. The static site lands in `apps/web/dist`. The WebAssembly module loads when someone prepares a proof. Set `WASM_BINDGEN` to use an existing matching binary.

`npm run build:release` runs the client generator, web and WebAssembly builds, worker type check and bundle, gateway build and both staged-settlement program builds in sequence. The release pool keeps public deposits closed. The staged interfaces are recorded in `packages/sdk/idl/pool-staged.json` and `packages/sdk/idl/verifier-staged.json`.

## Start the validator and gateway

```sh
python3 scripts/local-stack.py --fast-slots --stateless
```

The supervisor binds the validator RPC to loopback port 8899 and the gateway to port 8791. The wallet pays its own transaction fee. The gateway reads finalized accounts and sends signed transactions to the validator. The startup file in `.local/validator/ready.json` contains public addresses. Keypair files in the same directory are private. Restarting with the same state directory resumes its ledger. Omitting `--stateless` starts the optional archival stack with PostgreSQL on port 55432.

In another terminal initialize the fixed pools and the local token. The initializer uses the SPL Token CLI. Set `HC_SPL_TOKEN` to its absolute path if needed.

```sh
node --import tsx scripts/initialize-pools.ts
node --import tsx scripts/initialize-registry.ts
python3 scripts/local-worker.py --stateless
```

For a fresh loader deployment on the private devnet, `scripts/deploy-devnet.py --initialize-bootstrap-registry` initializes the registry using the same verified upgrade authority. Fresh registries start with the local operator as the designated developer. The worker can register and heartbeat before a mint exists. To exercise the separate mint-backed fixture on a fresh ledger, run `node --import tsx scripts/initialize-registry.ts .local/validator --test-mint`. Production activation uses the governance instruction. [Relayer admission](RELAYERS.md#when-staking-opens)

The initializer creates a six-decimal Token-2022 mint on this validator and issues 10,000 local HURRI to the operator. The worker registers 2,000 HURRI, starts HTTPS on port 8792 and submits heartbeats. Its certificate is in `.local/validator/worker-tls.pem`. Trust it only in the browser profile used with the isolated deployment. A public deployment uses a publicly trusted certificate.

## Open the interface

```sh
npm run dev
```

Open `http://127.0.0.1:5173`. The React single-page application handles navigation, browser history and section links in the current tab. The wallet connection stays active across the pools, relayers and documentation. Changing the RPC refreshes the active transaction view. The development server proxies `/v1` to the gateway. Set `HC_WEB_GATEWAY` to use another gateway. Expose a Wallet Standard account on the same cluster to sign deposits. A production static server must serve `index.html` at application routes, including direct visits to documentation articles, and proxy `/v1/` to Axum. Keep the validator, database and signing keys off the public web root.

### Connect a wallet

The wallet picker discovers Solana extensions through Wallet Standard. For mobile pairing on Mainnet or Devnet, create a project in the [Reown Dashboard](https://dashboard.reown.com), allow your site's HTTPS origin and set `VITE_HC_WALLETCONNECT_PROJECT_ID` to its public Project ID before building. The production value is in `apps/web/.env.production`. An empty value hides the QR option. The web server must allow `wss://relay.walletconnect.org` in `connect-src` and `https://verify.walletconnect.org` in `frame-src`.

## Use an existing Solana node

Open **RPC connection** on the pool or relayer page and enter your node's HTTPS URL. A node on loopback can use HTTP. The browser checks the genesis against the build, saves your selection on this device and reloads. The node must permit browser requests from your origin. Pool state, public commitment pages, operator eligibility, fee quotes, submission and receipt lookup then use standard Solana RPC. The proof worker downloads public pages and builds the private membership path on the device.

Leaving both fields blank restores the deployment default. The Mainnet site at hurri.cash uses [Helius with public fallbacks](RPC.md). Mirrors and Devnet use the public provider catalog unless a build specifies its own endpoint. A single URL pins the connection to that provider. For a group of providers, enter the first URL and list the others on separate lines. The browser stores custom endpoints on this device.

The default build pins the genesis from the public deployment record. To build a static mirror for another deployment, use `VITE_HC_GENESIS="$EXPECTED_GENESIS" VITE_HC_RPC_URL="$RPC_URL" VITE_HC_WALLET_CHAIN=solana:localnet npm run build -w @hurricash/web`. Supply the genesis from a trusted release record and choose the matching Wallet Standard chain. Serve the resulting directory over HTTPS or loopback, with a fallback to `index.html` for application routes. All browser build variables are public.

Operators who also want to serve the gateway API can start it against their own RPC and the expected genesis.

```sh
env -u DATABASE_URL -u HC_SPONSOR_KEYPAIR HC_RPC="$RPC_URL" HC_GENESIS="$EXPECTED_GENESIS" HC_BIND=127.0.0.1:8791 HC_WALLET_CHAIN=solana:localnet target/release/hurricash-gateway
```

In another terminal, run `HC_WEB_GATEWAY=http://127.0.0.1:8791 npm run dev` to open the interface locally. The worker verifies public proofs with the local native executable and reads the chain through its configured RPC. Leave `HC_WORKER_DB` unset for a stateless worker. A fresh public devnet deployment needs its own genesis, program addresses and wallet chain designation.

`node --import tsx verification/onchain-state.ts "$RPC_URL" "$EXPECTED_GENESIS"` connects straight to Solana RPC. It reconstructs the finalized commitment roots, checks the vaults against outstanding deposits and reconciles permanent nullifier records with each pool's spend counter. It reports the counts of versioned payout receipts and legacy spends separately. It also checks registration, stake and fee settings. All reads use public program accounts.

## Database recovery

Use PostgreSQL's `pg_dump -Fc` to capture a consistent snapshot while serving traffic. Restore with `pg_restore` into an empty database. Reapply the same genesis and program configuration. The gateway resumes from finalized cursors, validates tree roots against program-owned commitment pages and retries pending transactions by their original signed bytes. Check the latest pool counts, roots, active worker balances and relay job states before directing traffic to the replacement. Protect backups of both the gateway and the worker.

## Custom devnet deployment

The custom devnet uses standard Solana transaction and heap limits. Its SOL and test staking mint exist only on that ledger. The release pool and verifier are installed with the upgradeable loader. The deployer signs deployment and registry initialization. A separate local wallet operates the worker and owns the test stake.

Keep deployment keys outside the source tree. Use a dedicated test wallet for this ledger and back it up privately.

```sh
python3 scripts/local-stack.py --state-dir .local/hurricash-devnet \
  --rpc-port 19341 --api-port 19441 --pg-port 19442 --fast-slots \
  --deployer-account <public-address>
```

In another terminal deploy the release binaries. The optional registry step creates and binds a development-only staking mint. The command records finalized signatures, program-data addresses, the upgrade authority and ELF hashes in `.local/hurricash-devnet/deployment.json`. Rerunning verifies the installed bytes. The pool user operations are Deposit and Withdraw. General deposits open after a full private withdrawal meets the network budget.

```sh
python3 scripts/deploy-devnet.py --initialize-test-registry
python3 scripts/local-worker.py --state-dir .local/hurricash-devnet --port 19443
```

The development server reads the chosen gateway from `.local/web-gateway.json`. Run `npm run dev` and open the pool page. Set `HC_WEB_GATEWAY` to select a different deployment explicitly.

`python3 scripts/quote-deployment.py --profile release-candidate` checks the hashes of the built programs against the isolated deployment receipt and queries finalized mainnet storage balances and signature fees. The budget includes the two programs, six pool/vault pairs and the relayer registry. The HTTPS-hosted SPA uses zero onchain SOL. The `deployed` profile prices the binaries on the custom devnet and `size-candidate` reproduces the earlier comparison. Pass `--include-test-pool` to include the 0.01 SOL test pool. The output also lists temporary buffer rent. Refresh the quote when the final verifier is available. [Solana program deployment](https://solana.com/docs/programs/deploying) · [Rent query](https://solana.com/docs/rpc/http/getminimumbalanceforrentexemption)

## Public Solana Devnet

Open the Devnet pools at [hurri.cash/devnet/pool](https://hurri.cash/devnet/pool). The app reads Solana Devnet directly. The network genesis is `EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG`. The qualification pool accepts deposits signed by `2taNi3PrjVkfymRhBk6WgnqAQBqBknjyWTLgfobeVo4v`. Anyone can inspect its vaults, commitments and operator registry.

To inspect the finalized program accounts, all seven pool and vault pairs, the bootstrap registry and the remaining setup cost, run the read-only command from the project root.

```sh
node --import tsx scripts/public-devnet-setup.ts status
```

Operators build the qualification pool with its public depositor address. Keep both release binaries in the same directory. The deployment command checks the Devnet genesis, resumes partial uploads and compares the finalized executable bytes and upgrade authority with the local release.

```sh
out=.local/public-devnet-release
HC_DEVNET_DEPOSITOR=2taNi3PrjVkfymRhBk6WgnqAQBqBknjyWTLgfobeVo4v \
  python3 scripts/build-pool.py --features devnet-qualification --sbf-out-dir "$out"
python3 scripts/build-verifier.py --features staged-settlement --sbf-out-dir "$out"
python3 scripts/deploy-devnet.py --public-devnet --artifact-dir "$out" --preflight-only
python3 scripts/deploy-devnet.py --public-devnet --artifact-dir "$out"
node --env-file=.env --import tsx scripts/public-devnet-setup.ts initialize
```

The developer worker publishes its signed network identity at [hurri.cash/devnet-worker/health](https://hurri.cash/devnet-worker/health). The registry accepts only the developer operator until governance activates the official HURRI mint. Its onchain reserve is the minimum balance for a heartbeat. Each proof also needs a separate quote for transaction fees and temporary account rent.

The direct qualification pays one 0.01 SOL note back to the developer wallet. `deposit` persists its encrypted note before signing. Keep the private `.local/public-devnet-qualification` directory through settlement. Reusing the same directory resumes the deposit, proof or verification session.

```sh
node --env-file=.env --import tsx scripts/public-devnet-note.ts deposit
node --import tsx scripts/public-devnet-note.ts prove
node --import tsx scripts/public-devnet-note.ts verify
node --env-file=.env --import tsx scripts/public-devnet-withdraw.ts quote
node --env-file=.env --import tsx scripts/public-devnet-withdraw.ts settle
```

### Public Devnet pool upgrade

The `devnet-public-deposits` build admits signed deposits at the existing Devnet pool addresses. It uses the same seven denominations, vaults, note commitments, nullifier records and staged verifier as the developer qualification build. Pool accounts carry the Devnet genesis. The upgrade tool checks the host cluster's genesis independently.

```sh
python3 scripts/build-pool.py --sbf-out-dir .local/devnet-public-pool-candidate/a --features devnet-public-deposits
node --import tsx verification/public-devnet-admission.ts \
  .local/devnet-public-pool-candidate/a/hurricash_pool.so \
  2taNi3PrjVkfymRhBk6WgnqAQBqBknjyWTLgfobeVo4v public --live-pool-snapshot
python3 scripts/upgrade-devnet-pool.py .local/devnet-public-pool-candidate/a/hurricash_pool.so \
  --from-sha256 3e3bd28ac763d1834b7ce1b637aa098e3459e8767bcefafdfb73549de125b5bc
```

The last command reads the finalized loader accounts and quotes temporary buffer rent. Add `--execute` after the qualification withdrawal and rent recovery finalize. The command verifies both program authorities, the candidate SHA-256 and the verifier image. It resumes the same buffer after an interruption, verifies the installed image including its zero padding, and records the finalized loader transaction in `.local/public-devnet-pool-upgrade/receipt.json`. Keep this directory through the upgrade.

## Recover the web client from Solana

An earlier custom-devnet build is available as an optional onchain archive. It includes fonts, artwork, JavaScript, documentation and the WebAssembly prover. Pin the genesis and program address from the archive record. With Python and a node on that network, restore that version into a new directory. [Custom devnet archive](https://hurri.cash/research/web-client.json)

```sh
python3 scripts/web-release.py recover --rpc "$RPC_URL" --genesis "$EXPECTED_GENESIS" \
  --program "$WEB_PROGRAM" ./recovered-site
```

The reader checks Solana's native loader, the finalized program's data account, its revoked upgrade authority and the complete bundle digest before extracting any file. Add `--sha3-384 "$BUNDLE_HASH"` to require a separately recorded digest. For the custom devnet, the public read-only mirror at `https://hurri.cash/v1/web-release/rpc` also serves these two accounts. Serve the recovered directory with an HTML fallback on application routes. Choose a full node under **RPC connection** on either transaction page. Anyone with the release address and access to the network can repeat the recovery.

To qualify a new version on an isolated validator with initialized pools, run `python3 verification/web_release.py .local/validator .local/web-qualification`. The test builds the site with that genesis, packs the files in deterministic order, embeds the bundle in a separate sBPF artifact and deploys it using the local operator. It rejects the mutable artifact, removes the upgrade authority, restores the files and compares them with the originals. A new publication uses a fresh program address. Each immutable release permanently reserves its own rent. [Solana deployment and immutability](https://solana.com/docs/programs/deploying)

## Public frontend

The VPS serves the site through Caddy and Cloudflare Tunnel. The Mainnet RPC proxy and all three workers run as native Rust services. The legacy gateway and custom validator communicate over loopback on the same server. The Mac can stay offline. [Open Hurricash](https://hurri.cash) · [Mainnet worker health](https://hurri.cash/mainnet-worker/health) · [Service setup](RELAYERS.md#vps-process)

Build the SPA and its browser prover from source with `npm run build`. For a web-only update, reuse the qualified prover and run `npm run build -w @hurricash/web`. Set the expected genesis and Wallet Standard chain for the target network at build time. Copy the contents of `apps/web/dist` to a new directory under `/var/www/hurricash/releases` and compare their checksums. Keep the previous version’s hashed assets under `/var/www/hurricash/retained/assets` for open browser tabs. Switch `/var/www/hurricash/current` to the new directory with an atomic rename. The previous directory is available for rollback. Publishing the static files costs zero onchain SOL. The `hurricash-web`, `hurricash-web-tunnel`, `hurricash-gateway` and `hurricash-relayer` systemd services start on boot.

After switching releases, open `/pool` and `/docs/status` directly over public HTTPS. Check the served HTML and assets against the build checksums. Serve the same files on a second origin and select an independent RPC to verify the genesis, pool state and directory. Operators who advertise an archival or sponsorship service maintain backups of that service. [Verification record](../verification/results/release.json)

For the public Devnet release, run `node scripts/package-cli.mjs "$DEVNET_SITE/downloads"` after building the SPA and before creating the site manifest. This builds the standalone CLI and stages its versioned npm archive and SHA-256 file. Verify the downloaded archive and install it into a clean Node environment before announcing the release. [Public CLI](WITHDRAWALS.md)

## Qualify the launch operator and mint activation

Build the release pool and native gateway, then run the browser qualification on a fresh loopback ledger.

```sh
python3 verification/qualify.py --bootstrap --port 32550 --output .local/bootstrap-check
npm run test:relayer
```

The browser connects separate temporary developer and governance wallets. It registers the developer worker, verifies that another wallet can select it, activates a test mint and checks that the developer immediately needs 2,000 HURRI. The public accounts and finalized transaction signatures are saved in `bootstrap.json`. The relayer unit tests separately check its spending boundaries, signed transaction identity, signature recovery and on-chain receipt matching against controlled RPC responses.
