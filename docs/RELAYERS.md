# Run a relayer

A relayer signs and submits a user's public proof and payout terms. The worker pays the Solana network fee and receives the fee set in its registry record on a successful withdrawal.

## Check who can register

Open [Relayers](https://hurri.cash/relayers) and read the live registry. During bootstrap, only the designated launch operator can register. Once the registry activates staking for the official mint, public operators must stake at least **2,000 HURRI**. A token listing alone does not change the registry.

Use a separate operator wallet for registration and stake management. The worker needs a dedicated, funded signer. Keep the operator key off the worker host.

## Prepare the host

Run a supervised service on an always-on host with a public HTTPS endpoint and reliable Solana Mainnet RPC access. Protect the signer file and state directory. Run one signing process per worker key. Preserve the transaction journal across restarts.

Build from the [Rust repository](https://github.com/hurricash/hurricash-relayer) with stable Rust, Cargo and a C compiler.

```sh
git clone https://github.com/hurricash/hurricash-relayer.git
cd hurricash-relayer
cargo test --workspace --locked
cargo build --release --locked -p hurricash-server --bins
umask 077
mkdir -p "$HOME/.config/hurricash" "$HOME/.local/state/hurricash/classic"
export HC_WORKER_KEYPAIR="$HOME/.config/hurricash/worker.json"
target/release/hc-relayer provision "$HC_WORKER_KEYPAIR"
```

## Register and fund the worker

Use the worker's public address, endpoint and a rate from 25 to 35 basis points (0.25% to 0.35%). With staking enabled, confirm the registry mint, stake and fee in the operator wallet. Save the resulting **relayer record** address. It differs from the worker and operator addresses.

Keep at least the 0.05 SOL registry reserve plus network fees available. At 5,000 lamports for the next signature, the threshold is 0.050005 SOL. Keep a margin for more transactions and fees on failures. The depositor funds the spend record's rent.

## Start and monitor

Set the environment variables from the [Mainnet worker setup](https://github.com/hurricash/hurricash-relayer#classic-mainnet). Run `target/release/hc-relayer check` under the service account before starting the service. It checks release and registration without sending a transaction.

Monitor the [signed health response](API.md#classic-worker), RPC latency, reserve and pending submissions. The worker signs challenges on request without spending SOL. It includes a heartbeat in the withdrawal transaction. During an idle period the last on-chain heartbeat can be older than 120 seconds. Use a fresh challenge to verify availability.

Before reducing a stake, check pending payouts. Falling below the minimum makes the operator ineligible.
