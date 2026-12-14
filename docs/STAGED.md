# Staged SHA3-384 withdrawals

> This article records work in the original development workspace. Commands that use its validator, deployment scripts or qualification fixtures require that workspace. For the public repositories, see the [interface](https://github.com/hurricash/hurricash-interface), [SDK](https://github.com/hurricash/hurricash-sdk) and [relayer](https://github.com/hurricash/hurricash-relayer) build instructions.

A withdrawal starts with a fixed-denomination note and a proof that commits to the payout chosen by the note holder. The holder chooses the recipient, fee recipient, exact fee and last valid slot before proving. The settlement program checks those terms again at payment. A completed verification session can pay only while the pool accepts the committed root and the withdrawal remains unspent and unexpired.

## Verification on Solana

1. The uploader writes the statement and proof to a pool-owned buffer and seals it. Starting a verification session moves the upload's close authority to a verifier PDA. A permanent sequence counter gives each attempt a distinct session address.
2. The verifier derives the out-of-domain challenges, recomposes the eight quotient chunks, absorbs the claimed openings, and samples 88 query indices from the proof transcript.
3. The AIR interpreter evaluates 3,442 constraints in the upstream order. Its last step compares the result with the recomposed quotient.
4. The verifier authenticates three input Merkle multiproofs, reduces the openings for each sampled query, checks four FRI folds per query and evaluates the final polynomial. Four additional Merkle multiproofs authenticate the reconstructed FRI rows.
5. The verifier marks the session accepted when the matching stage accounts have completed their checks. The pool calls the pinned verifier, checks the root, expiry, nullifier and relayer terms, and transfers exactly one pool denomination. The permanent spent account and the SOL transfers commit in the same transaction.
6. The upload authority can close temporary accounts and recover rent. The funded verifier sequence is reused across that authority's later attempts. The spent record stays with the pool.

The v1 note, statement and proof wire format stay compatible with the native Plonky3 verifier. The stage account state is on Solana. Node operators can rebuild the witness from the pool's commitment pages. [Signed SDK execution](../verification/results/staged-sdk.json) · [Native and SVM checkpoints](../verification/results/air-checkpoint.json)

## Finalized private-validator payouts

| Pool | Operator fee | Recipient received | Worker received |
| --- | --- | --- | --- |
| 0.01 SOL, direct | 0 | 0.01 SOL | 0 |
| 0.01 SOL, developer relayer | 0.30% | 0.00997 SOL | 0.00003 SOL |
| 10 SOL, developer relayer | 0.25% | 9.975 SOL | 0.025 SOL |
| 25 SOL, worker-funded | 0.30% | 24.925 SOL | 0.075 SOL |
| 25 SOL, developer relayer | 0.35% | 24.9125 SOL | 0.0875 SOL |

Each proof commits to the actual genesis of its Agave ledger. The registry admitted the designated developer before any HURRI mint existed. The program checked the worker's reserve, heartbeat and fee at withdrawal. Receipt checks decoded the finalized vault debit, recipient and worker credits, and the permanent nullifier account. Repeating the withdrawal left the vault and recipient balances intact. [Direct payout](../verification/results/staged-v1-direct-agave.json) · [Developer payout](../verification/results/staged-relayer-agave.json) · [25-bps payout](../verification/results/staged-relay-10-sol-25bps.json) · [35-bps payout](../verification/results/staged-relay-25-sol-35bps.json)

After an upload is pinned, a different payer can fund the remaining verification stages. Explicit sponsorship grants the corresponding temporary account rent to the original owner on closure. The proof fixes the destination and fee throughout recovery. [2,186 transactions signed while the original owner was offline](../verification/results/staged-owner-offline-v1-agave.json) · [Sponsorship and rent checks](../verification/results/staged-owner-offline-litesvm.json)

## Costs

Agave finalized a direct 0.01 SOL withdrawal with **0.014195 SOL in network fees** from proof upload through payout and cleanup. The SDK packed 639 upload transactions using version 1. The deposit cost 0.000005 SOL in network fees. Peak temporary account rent in that run was 16.85688336 SOL, all recovered on closure. The spent record stays on-chain. Each cluster sets its own rent, so the worker queries its RPC before accepting the job. [Agave fee and balance evidence](../verification/results/staged-v1-direct-agave.json)

Across seven direct-payout fixtures, batched upload runs cost 0.014070–0.014195 SOL in network fees with zero priority fee. The fallback transport sent one upload instruction per transaction. Its measured network fees ranged from 0.02410 to 0.02428 SOL across seven direct-payout proofs. At 0.1 SOL the maximum relayer fee pays 0.00035 SOL. At 1 SOL it pays 0.0035 SOL. Both fall short of the observed network costs even with batched uploads. The 0.01 SOL pool is reserved for testing. A worker checks protocol fees, persistent account rent, time to expiry and its own reserve before it commits funds. [Per-denomination estimates](../verification/results/staged-economics.json) · [Operator fee settings](RELAYERS.md)

A funded worker processed a separate 25 SOL withdrawal from upload to closure in 2,788 transactions. The worker charged its quoted 0.075 SOL, spent 0.013955 SOL on network fees and recovered 16.849004640 SOL in temporary rent on its Agave ledger. Production estimates must use the target cluster’s rent and account sizes. [Finalized worker payout and account closure](../verification/results/staged-worker-agave.json) · [Fee ledger](../verification/results/staged-worker-agave-fees.json) · [HTTP admission checks](../verification/results/sponsored-http.json)

## Reproduction

From the workspace root, build the verifier and a pool that accepts deposits from the deterministic qualification signer. Use a dedicated output directory for these fixtures.

```sh
out=.local/staged-qualification
python3 scripts/build-verifier.py --sbf-out-dir "$out" --features staged-settlement
HC_FIXTURE_DEPOSITOR=GhXcKzadg8EvYoKobqWCCePU7CFJBvQTwVD2VBrghWvX \
  python3 scripts/build-pool.py --sbf-out-dir "$out" --features staged-settlement,qualification-deposits
python3 verification/staged_fixture.py "$out/fixture" --amount 0.01
cargo run --locked --release -q -p hurricash-withdrawal --features staged-transcript \
  --bin measure -- "$out/fixture" "$out/fixture/vector.json"
node --import tsx verification/staged-settlement.ts "$out/fixture" \
  "$out/hurricash_verifier_probe.so" "$out/hurricash_pool.so" "$out/litesvm.json" --full
```

The fixture generator accepts a validator genesis hash and derives the matching pool using the SDK. It uses a public, deterministic note for reproducibility. Each proof uses fresh prover randomness, so its hash, upload size and transaction count can vary between runs. The production build omits the qualification depositor and keeps the public deposit gate closed.


To reproduce an actual-genesis, 25-basis-point withdrawal on Agave, use the same two binaries and a fresh fixture and output path.

```sh
python3 verification/staged_settlement_agave.py --ledger-fixture relay --amount 10 --bps 25 --v1-upload \
  --fixture "$out/agave-fixture" --verifier "$out/hurricash_verifier_probe.so" \
  --pool "$out/hurricash_pool.so" --output "$out/agave.json"
```

## Release decision

The candidate's public-deposit build refused a signed deposit and preserved the vault balance. The pool used for positive tests admitted only the named local qualification signer. The public Devnet RPC returned no account at either pinned program address at finalized slot 531652563. The signed receipts above belong to disposable Agave ledgers. [Public-deposit gate](../verification/results/staged-production-gate.json) · [Public Devnet RPC](https://solana.com/docs/references/clusters)

The verifier checks a hash-based proof. The tested transactions still use Solana wallet signatures, and the project has no end-to-end post-quantum security determination. The dependency scan still lists RUSTSEC-2026-0620 for the AVX-512 backend of curve25519-dalek 4.1.3 in the Solana/SPL dependency tree. Its affected backend is architecture-specific. The JavaScript dependency scan returned zero known advisories at qualification time. [RustSec advisory](https://rustsec.org/advisories/RUSTSEC-2026-0620.html)

Public rollout also requires a designated governance authority, a funded developer worker, independent RPC failover and a public Devnet rehearsal of the exact proposed binaries. The HURRI mint can be configured later through the one-time activation. [Security target](BUILD.md) · [Release checklist](TODO.md)
