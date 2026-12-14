# SOL pool implementation plan

> This article records work in the original development workspace. Commands that use its validator, deployment scripts or qualification fixtures require that workspace. For the public repositories, see the [interface](https://github.com/hurricash/hurricash-interface), [SDK](https://github.com/hurricash/hurricash-sdk) and [relayer](https://github.com/hurricash/hurricash-relayer) build instructions.

## Invariants before signing

The pool address commits to the genesis hash and fixed amount. The note binds the program and pool. The private withdrawal statement binds its recipient, fee destination, exact amount and expiry. The program spends a nullifier once. Each successful payout transfers exactly one denomination from its vault. Every failed instruction rolls back its account writes.

The relayer escrow checks mint, token program, token-account owner, credited amount, worker identity, fee bounds and operating reserve. Fees are integer basis points of the gross amount.

## Independent operation

Solana program accounts hold the vaults, commitment pages, roots, spent nullifiers, HURRI escrow, quoted rates and worker heartbeats. A user can run the static client against their own node and submit wallet-signed transactions directly through Solana RPC. The note secret, password and private membership path stay on the user's device. The browser generates the proof locally. The Solana verifier and pool have sole responsibility for accepting the proof and moving funds. [Run against your own RPC](LOCAL.md#use-an-existing-solana-node)

The pool release candidate writes the proof-bound payout terms and execution slot to the permanent nullifier account. The SDK reads both layouts. Older accounts contain the pool address and nullifier. The staged v1 candidate pays a full proof on a private validator. [Reproduce staged verification](STAGED.md) Any payer must be able to advance a sealed verification session under the same terms. A note holder must also be able to choose another operator or submit directly if a worker disappears. Test interruption after each verification stage and finish the payout through an independently operated node.

Publish the single-page application as static files over HTTPS. Caddy serves the public site on the VPS through Cloudflare Tunnel. An independent operator can serve the same files or build from source. For public release qualification, open the client on a second origin with the original domain, RPC, gateway and databases offline. Restore a note locally, read the public state from a separate Solana node and settle a withdrawal. Frontend releases require zero onchain SOL. [Host the web client](LOCAL.md#public-frontend)

## Build sequence

1. Compare typed wire encoders with the Python reference vector. Verify root reconstruction from every direction bit. Test malformed values, duplicate notes and competing spends.
2. Generate the complete native withdrawal proof, change each public digest independently, verify rejection, then repeat generation and verification in WebAssembly.
3. Build the actual sBPF verifier and record its heap, compute, proof size and transaction outcome. A faster native verifier alone cannot authorize an on-chain transfer.
4. Initialize the seven pool/vault pairs, generate SDKs from the actual instruction definitions, add a signature-checking durable relay and rebuild commitment snapshots from finalized program accounts.
5. Connect Wallet Standard, encrypted recovery, quotes and operator registration. Use chain receipts for changes to balances. Require a fully accepted on-chain proof before exposing a private payout.
6. Test staking with both fee endpoints, wallet refusal and network changes, concurrent deposits, after-restart recovery and browser accessibility.
7. Record the operator, governance addresses, binaries and security profile for each release. Record the official mint when governance activates public staking. The first public test denomination is 0.01 SOL. Public funds and token issuance require the owner's deployment authority.

## Quantum security and recovery decisions

The proposed security target is at least 128 bits of estimated work against a quantum attacker for the exact withdrawal statement. Account for proof soundness and knowledge extraction after Fiat–Shamir, hiding of the witness, the note and Merkle commitments, the nullifier and binding of every public payout field. The compact circuit currently has two classical soundness bounds. Neither supplies a quantum estimate. [Measured profile](BENCHMARK.md#classical-soundness-estimate) · [Fiat–Shamir in the quantum random oracle model](https://eprint.iacr.org/2019/834)

For upgrade, treasury and recovery authority, qualify a program-controlled threshold with independent post-quantum keys. One candidate for infrequent approvals is SLH-DSA-SHA2-256s. Each signature is 29,792 bytes, so benchmark uploading and verifying a full approval across transactions. Cover the upgrade authority of the governance program itself and the wallet or vault that receives a payout. Wallet-signed transfers and consensus also depend on the Solana network. The Foundation targets March 31, 2027 for asset protection and the end of 2027 for post-quantum consensus. Verify actual activation and wallet support before claiming end-to-end protection. [NIST FIPS 205](https://csrc.nist.gov/pubs/fips/205/final) · [Solana Foundation roadmap](https://solana.com/news/solana-is-going-post-quantum)

For the original ledger, retain the known finalized deployment signatures and identify the gaps. Only a matching archive from the same genesis can extend the verified historical interval. For new pools, keep a durable spend and payout record on Solana so a newly synchronized client can recover the amount, recipient, relayer fee and settlement slot without a transaction archive. Keep the depositor's identity and the private membership path out of this record. Measure the permanent rent for each payout. [Solana ledger retention](https://solana.com/docs/rpc/http/getfirstavailableblock)

## Work that determines private settlement

The v1 statement and 64-root window are fixed. The single-transaction verifier exceeds the chain's compute or heap allowance. A candidate must verify the whole statement under the target Solana budget, preserve the fee in lamports and reject a reused nullifier. A replacement verifier must publish its note-format compatibility and a migration plan for affected notes. Record proof bytes, uploaded bytes, rent, fee payer, computational cost at each stage and recipient balance changes for a fresh transaction. Compare each candidate under the same withdrawal statement. [Benchmarks](BENCHMARK.md) · [Delivery checklist](TODO.md)

The next verifier design splits one verification across bounded Solana instructions. Its session must bind the genesis, verifying profile, pool, immutable proof buffer and full public statement. Each transition advances the same Fiat–Shamir transcript. A retried transition must return the same state or be rejected. Check the out-of-domain identity and every authenticated FRI query and fold, including the final polynomial and grinding checks defined by the profile. A completion record can authorize a single payout only after all checks pass. The pool must recheck the current root window, expiry, nullifier and fee terms at payout. Test interrupted and competing sessions, cross-session substitutions and rent recovery before measuring the first successful payment.

For lower network fees, compare a smaller hash-based proof with an aggregate proof shared across several withdrawals. Bind every recipient, amount, fee and nullifier into the aggregate statement. Verify atomic payouts and duplicate rejection, including duplicates within a batch. Measure fees per successful withdrawal and the wait to fill a batch. At 5,000 lamports per signature, a network-fee target of 0.0001 SOL allows at most 20 signatures per withdrawal on average before any priority fees. [Measured network fees](NOTES.md#solana-network-fees)
