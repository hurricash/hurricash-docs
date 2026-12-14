# Tests and benchmarks

> This article records work in the original development workspace. Commands that use its validator, deployment scripts or qualification fixtures require that workspace. For the public repositories, see the [interface](https://github.com/hurricash/hurricash-interface), [SDK](https://github.com/hurricash/hurricash-sdk) and [relayer](https://github.com/hurricash/hurricash-relayer) build instructions.

## Hurricash v1

The fresh native run generated a 2,384,189-byte Postcard proof in 170 ms and verified it in 11 ms on this workstation. The fixed-width encoding used 2,385,381 bytes. Damaging the proof, truncating it or changing any of the five public digests independently failed verification. Fresh hiding randomness causes proof sizes and timings to vary.

The sBPF tests use a retained proof so encoder comparisons use identical commitments and openings. Agave ran the current verifier ELF with a 256 KiB heap and a 1,400,000 CU transaction budget. Each signed verification transaction reached finality with an instruction error. The record includes the signatures, logs and compute consumed. [Verification record](../verification/results/release.json)

| Retained withdrawal fixture | Proof size | Observed outcome |
| --- | ---: | --- |
| Postcard | 2,382,618 bytes | Heap exhaustion at 925,765 transaction CU |
| Fixed-width | 2,383,989 bytes | Compute exhaustion at 1,400,000 transaction CU |

The Postcard fixture and its 240-byte statement require 2,648 transactions when each transaction carries one 900-byte write. At 5,000 lamports per signature this costs 0.01324 SOL before account creation, sealing or verification. The signed verifier tests started with proof data already in accounts. [Solana fees](https://solana.com/docs/core/fees)

The worker SDK can pack up to five contiguous writes, carrying 3,739 data bytes, into one 4,096-byte Solana v1 transaction. On the custom devnet the full packet took 638 transactions to write and 0.003190 SOL in write fees. Setup, writes, sealing and closure together cost 0.003210 SOL, with the buffer rent returned on closure. The test read the entire sealed packet back and checked the payer's balance against the transaction receipts. [Solana transaction-size upgrade](https://solana.com/upgrades/larger-transaction-sizes) · [Verification record](../verification/results/release.json)

### Staged v1 verification

The first checkpoint reads the original Postcard proof in place. It pins the trace height, reads the trace, quotient and randomization commitments, and derives the two Plonky3 out-of-domain challenges from the 240-byte statement. The account retains the commitments, statement, eight quotient claims and the challenges. Permissionless transactions process each quotient claim in order. Only the account authority can reclaim the checkpoint rent.

On Agave 4.4.2 a 2,389,086-byte proof yielded a 212,629-byte opening header. Parsing the header required zero additional native heap. Initializing the account cost 414,624 CU and each of the eight quotient transactions used 184,224–184,278 CU. Both challenges and the recomposed quotient matched the native Plonky3 verifier byte for byte. A ninth advance was rejected and left the completed account intact. The authority then closed it. The full AIR identity was also checked natively. Checkpoint accounts confer no spending authority. [Finalized transaction records](../verification/results/ood-checkpoint.json)

To generate an independent fixture and compare all intermediate values on a disposable validator, run the following commands from the repository root.

```sh
cargo run --locked --release -p hurricash-withdrawal --features parallel --bin measure -- .local/ood-qualification
python3 scripts/build-verifier.py --features checkpoint-instructions --sbf-out-dir target/ood-qualification
python3 verification/ood_agave.py
node --import tsx verification/ood-checkpoint.ts
```

### Out-of-domain AIR identity

The bounded verifier runs all 3,442 constraints from the pinned Plonky3 Keccak and Hurricash withdrawal AIRs. The compiler preserves assertion order and checks every decoded instruction against its symbolic source. The deployed table occupies 23,772 bytes. The verifier reads trace values from the sealed upload, interpolates the six public schedule columns at the transcript challenge, and compares the completed constraint fold divided by the vanishing polynomial with the eight-chunk quotient.

On a private Agave 4.4.2 validator the AIR initialization and 104 cursor advances finalized. The highest transaction used 964,974 CU. The isolated test preloaded the immutable proof and OOD checkpoint from a native proof fixture. The report records the ELF digest, statement digest, proof digest and all 105 signatures. [AIR receipts](../verification/results/air-checkpoint.json)

Run the compiler consistency check and the native-to-Agave comparison against an existing v1 fixture from the repository root.

```sh
cargo run --locked -p hurricash-withdrawal --bin compile-air -- --check
HC_AIR_FIXTURE="$PWD/.local/pcs-qualification" cargo test --locked -p hurricash-withdrawal --lib staged_fold_matches_native_fixture -- --ignored
python3 scripts/build-verifier.py --features air-instructions --sbf-out-dir target/air-qualification
python3 verification/air_agave.py --fixture .local/pcs-qualification --elf target/air-qualification/hurricash_verifier_probe.so --output .local/air-agave.json
```

### PCS and FRI transcript

The second checkpoint reads the original SHA3 proof and the verifier-owned out-of-domain checkpoint. It absorbs each claimed evaluation followed by its hiding codewords in Plonky3 transcript order. It authenticates the input prefix against the SHA-256 digest recorded at initialization before advancing the 201-byte SHA3-384 state. The account stores the original FRI commitments and final polynomial. Replaying the transcript from these inputs derives the PCS batching challenge, four FRI folding challenges and 88 query indices.

Agave finalized 84 absorption transactions for 214,640 bytes of claims, with a maximum of 2,560 bytes per transaction. The batching challenge, four folding challenges and 88 indices matched a separate run of the upstream transcript drivers. The native run also checked each of the three input Merkle multiproofs against those indices. LiteSVM rejected an out-of-order offset and a changed input prefix without advancing the checkpoint. [Finalized transaction records](../verification/results/pcs-checkpoint.json)

The original transcript checkpoint build records the sampled queries and quotient. The staged settlement candidate also checks the AIR, authenticates the seven Merkle commitments, reduces the openings and verifies each FRI fold against the final polynomial. Its session binds those checks to one sealed proof and statement. [Signed settlement results](STAGED.md)

```sh
cargo run --locked --release -p hurricash-withdrawal --features parallel,staged-transcript --bin measure -- .local/pcs-qualification
python3 scripts/build-verifier.py --features pcs-instructions --sbf-out-dir target/pcs-qualification
python3 verification/ood_agave.py --pcs --fixture .local/pcs-qualification --elf target/pcs-qualification/hurricash_verifier_probe.so
node --import tsx verification/ood-checkpoint.ts .local/pcs-qualification target/pcs-qualification/hurricash_verifier_probe.so --pcs
```

#### Network fees for the measured checkpoints

The two opt-in checkpoints required **0.000495 SOL in base fees** at 5,000 lamports per signature for the successful transaction sequence below. This is a fee floor for the measured transaction layout, using zero priority fee. The 2,382,902-byte proof was already in an account on the disposable validator. The production release exposes neither checkpoint instruction set. [Finalized checkpoint receipts](../verification/results/pcs-checkpoint.json) · Signer construction in `verification/ood_agave.py` · [Solana fee calculation](https://solana.com/developers/docs/core/fees/fee-structure)

| Successful operation | Transactions | Signatures | Base fee (lamports) |
| --- | ---: | ---: | ---: |
| Initialize both checkpoints | 2 | 4 | 20,000 |
| Reconstruct eight quotient chunks | 8 | 8 | 40,000 |
| Absorb 214,640 bytes of transcript claims | 84 | 84 | 420,000 |
| Derive the FRI challenges and query indices | 1 | 1 | 5,000 |
| Close both checkpoints | 2 | 2 | 10,000 |
| **Total** | **97** | **99** | **495,000** |

Absorption alone accounts for **0.000420 SOL**, or 4.20% of a 0.01 SOL pool. The successful sequence represents 4.95% of 0.01 SOL and 0.495% of 0.1 SOL. Two deliberate rejection tests each added one chargeable signature, taking the equivalent base fees for the full 99-transaction test run to **0.000505 SOL**. The harness recorded transaction counts, signatures and compute use locally. The SOL amounts above apply the documented base rate to those signatures. [Finalized checkpoint receipts](../verification/results/pcs-checkpoint.json) · [Solana fee calculation](https://solana.com/developers/docs/core/fees/fee-structure)

A complete withdrawal would also require proof upload, the remaining verification stages, nullifier recording and payout. The fixture selected 88 distinct trace leaves. With 2,633 trace columns, five hiding values and six salts per leaf, those leaves alone contain 1,861,376 bytes before Merkle path nodes. The complete staged implementation now measures their authentication as part of a signed payout. [Seven-root execution](../verification/results/staged-settlement-litesvm.json) Priority fees, retries and operator fees are additional costs. Checkpoint account creation locked rent-exempt balances on the local validator, and account closure returned those balances. Mainnet rent funding depends on account size and the network rent rate at deployment. [Benchmark harness](BENCHMARK.md#network-fees-for-the-measured-checkpoints) · [Solana account rent](https://solana.com/docs/core/accounts/account-structure)

## Compact Hurricash candidate

A separate candidate constrains the complete depth-20 withdrawal with Poseidon2 over Goldilocks. The 166-column AIR constrains the note key across leaf, nullifier and authorization rows and binds the network, root, recipient, fee destination, exact fee and expiry. Its 256 rows satisfy the hiding budget for the 88-query FRI profile. Each parent must contain the entire previous digest as one child. The note format and roots differ from v1.

One local run produced a 479,448-byte proof in 45 ms. Its proof payload alone would need 533 writes at 900 bytes per write. Native verification took 7 ms and rejected the five mutated public digests and a damaged proof. The actual compact verifier still exhausted 1,400,000 transaction CU on Agave. The candidate uses separate roots and note commitments. To reproduce it run the following commands after building the verifier.

```sh
cargo run --locked --release -p hurricash-withdrawal --features parallel,narrow-probe --bin measure-compact -- .local/baseline
python3 verification/svm_probe.py --codec compact
```

The compact packet takes 129 batched write transactions. At the quoted fee its writes cost 0.000645 SOL, or 0.000665 SOL including buffer creation, sealing and closure. The candidate has a different note format and has yet to settle a private Hurricash withdrawal.

To measure transport on the custom devnet, run `node --import tsx verification/upload-cost.ts`. The test submits signed batches directly to the loopback validator, reads their finalized receipts and closes the temporary accounts. The browser and public relayer keep payout submission gated. [Network fee estimates](NOTES.md#solana-network-fees)

### Classical soundness estimate

On the compact withdrawal circuit, Plonky3 0.8.0 returned a 72-bit classical round-by-round soundness bound under unique decoding and a 131-bit bound under list decoding. The two bounds describe the same circuit under different decoding analyses. Estimating resistance to a quantum adversary also requires analyzing the non-interactive transcript, binding of the note commitments and privacy of the witness. [Plonky3 estimator](https://github.com/Plonky3/Plonky3/blob/a21e3ed42905040ad49c519e402f018381c12d0c/uni-stark/src/security.rs) · [Succinct arguments in the quantum random oracle model](https://eprint.iacr.org/2019/834)

The calculation used the candidate's 88 queries, eightfold blowup and zero grinding. We derived the inputs with `StarkSecurityParams::from_air` on the original 256-row trace, with two row rotations and five random codewords. We used 319 whole bits for the degree-five Goldilocks extension and assumed 192-bit classical collision resistance for the SHA3-384 proof commitments. The estimator counted 228 constraints, 16 quotient chunks and 512 batched functions. We passed `degree_bits = 9` to `ProvenSecurity::compute_from_proof`, corresponding to 512 rows after padding.

## Circle STARK comparison

We ran an independent Aspis reference deployment on a separate local validator. It shielded 1 SOL, settled its own 0.2 SOL private payment in 7.2 seconds, let a second wallet scan it, and paid 0.1 SOL to a fresh public address in 7.0 seconds. A subsequent two-browser synchronization case timed out. These timings apply to the pinned Aspis setup and the reference payment flow. The browser build uses an experimental check, the reference pool's units are 0.001 SOL, and its displayed fee is 0.002 SOL. Hurricash's smallest quoted fees are below a single reference unit. Its vaults and notes require a distinct versioned integration and exact lamport settlement. [Pinned reference implementation](https://github.com/DJBarker87/aspisZK/tree/96c9bc2b07137dfde5174ac2ced55af974089d27) · [Reference profile description](https://github.com/DJBarker87/aspisZK/blob/96c9bc2b07137dfde5174ac2ced55af974089d27/demo-solflare-browser/README.md)

## Reproduce the tests

Run `python3 verification/qualify.py --stateless` for the database-free workflow. It creates an isolated qualification validator, checks a signed deposit in each pool and points the browser's gateway proxy to an unused port. The browser connects directly to Solana RPC, exports and restores an encrypted note, generates a proof and gets the selected worker's verification receipt. A second stateless gateway recovers a finalized deposit and the same Merkle path. The qualifier accepts a single disposable test depositor. The released program retains its deposit gate.

A separate custom validator stored a complete 25-file static build in an immutable loader account. A fresh reader recovered all files byte for byte. The restored pool, directory and docs opened on a new HTTP origin with the original host blocked. Recovery rejected a mutable program, a different network and a mismatched bundle digest. These runs exercise client availability and on-chain data recovery. Private settlement still requires a finalized payout. [Recovery procedure](LOCAL.md#recover-the-web-client-from-solana)

```sh
python3 verification/model.py
npm run test:sdk
cargo test --locked --workspace
cargo run --locked --release -p hurricash-withdrawal --features parallel --bin measure -- .local/baseline
cargo run --locked --release -p hurricash-withdrawal --features parallel,narrow-probe --bin measure-narrow -- .local/baseline/proof-narrow.bin
```

The `measure` binary checks the Python vector and AIR constraints. It also checks rejection after changing each public digest, truncating the proof, or modifying proof bytes. The two main fixtures in `.local/baseline` are `public.bin` (240 bytes) and `proof.bin`.

The release verifier accepts the pool's withdrawal format. Build the optional benchmark instructions into a separate directory to measure the alternative formats. Each run starts a temporary validator, prints its logs and exits with code 1 if verification fails. [Local setup](LOCAL.md)

```sh
python3 scripts/build-verifier.py --features benchmark-instructions --sbf-out-dir target/benchmarks
python3 verification/svm_probe.py --codec postcard
python3 verification/svm_probe.py --codec fixed
python3 verification/svm_probe.py --codec narrow
```

For browser tests, install Google Chrome, run `npm run build`, then `npm run test:browser`. Playwright starts the production preview on port 4174 and a separate Vite development server on port 4175. Start the local validator, initialize both programs, and keep the HTTPS worker running. The tests exercise fresh direct entry on all four routes, wallet signing, backup import in a new browser session, fee selection, operator settings, responsive navigation and documentation accessibility.

## Browser, gateway, and indexer integration

```sh
cargo build --locked --release -p hurricash-gateway
python3 verification/gateway_integration.py --pg-bin "$(pg_config --bindir)"
```

The integration script uses Python's `cryptography` package, the local ELF, Agave, and PostgreSQL. It creates a temporary database and validator, signs a `profile_status` transaction with a fresh test key, and waits for finalization. After restarting the gateway, it checks that the signature still has exactly one row. Pass `--packet /path/to/hurricash-withdrawal.bin` to verify a browser-generated proof with the native verifier.

## Runtime and property tests

LiteSVM runs the Codama client against the ELF. Mollusk checks that rejected inputs leave account state unchanged. Rust property tests compare path reconstruction with a reference tree and check separation between pools.

```sh
node --import tsx verification/litesvm.ts
cargo run --locked --release --manifest-path verification/mollusk/Cargo.toml
```

The `membership` libFuzzer target builds a tree from generated input, checks the path at the selected index, and exercises the capacity bound. To repeat the short run, install the pinned nightly toolchain and cargo-fuzz.

```sh
rustup toolchain install nightly-2026-12-01 --profile minimal
cargo install --locked cargo-fuzz --version 0.13.2
cargo +nightly-2026-12-01 fuzz run --fuzz-dir verification/fuzz membership -- -runs=1500 -max_len=129
```


## Signed pool and registry checks

On a disposable validator started with `--qualification-deposits`, the funded test signer can exercise all seven deposits. This separate binary permits just that signer. The default release build closes general deposits while private withdrawals are awaiting on-chain verification. The tests compare vault balances, reconstruct each root, exercise staking and restore the local 2,000 HURRI stake.

```sh
node --import tsx verification/chain.ts .local/validator .local/release-check/chain.json
```

For one isolated run, build the release, install Chrome and the tools in the local setup guide, then run the qualification command below. It creates a new validator, initializes the seven pools and HURRI registry, exercises custody and concurrent transactions, restores a PostgreSQL backup, interrupts a broadcast, and runs the browser tests. It restarts the operator and checks the same proof receipt in SQLite. Set `HC_PG_CLIENT_BIN` to the PostgreSQL client tools directory when they are outside PATH. The output directory also holds private test wallets and notes. Share only the public verification record. [Local setup](LOCAL.md)

```sh
python3 verification/qualify.py --output .local/qualification
```

On the persistent custom devnet, `node --import tsx verification/release-gates.ts` checks the release guard directly with signed transactions. It also checks that the program rejects the retired payout instruction and that the vault balance stays unchanged. `python3 verification/clean-build.py` rebuilds from an isolated source copy after excluding credentials, generated clients, WebAssembly and prior build output. [Verification record](../verification/results/release.json)
