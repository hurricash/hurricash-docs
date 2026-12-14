# Protocol and wire format

Each pool represents one denomination in lamports. A note contains two random 32-byte values. The prover demonstrates knowledge of both values and a Merkle path to a public root. The proof binds the recipient and fee to the withdrawal.

## Hash domains

`H(t, x)` means SHA3-384 of `x || u16le(t)`. Digests are 48 bytes. Addresses and genesis hashes are 32 bytes. Integers are little-endian. Payload fields are concatenated in the order shown, without text separators.

| Tag | Result | Payload |
| ---: | --- | --- |
| 1 | Note key K | secret32, blind32 |
| 2 | Nullifier N | K, context |
| 3 | Authorization A | K, intent |
| 4 | Commitment C | K, context |
| 5 | Merkle node | Left child, right child |
| 6 | Empty leaf | Empty payload |
| 7 | Context | Version u16 = 1, genesis, program ID, pool PDA, denomination u64 |
| 8 | Intent | Context, root, N, recipient, fee recipient, fee u64, expiry slot u64 |

The pool PDA uses the seeds `pool`, the 32-byte genesis hash and the little-endian u64 denomination. The vault is derived from `vault` and the pool address. The public reference vector includes a leaf at index 5.

## Note and invoice formats

The v1 bearer encoding has five parts after `hurricash-sol`: version `v1`, base58 genesis, pool denomination as displayed in SOL, 128 lowercase hex characters encoding the secret and blind, and a 16-character checksum. The deposit invoice uses the prefix `hurricash-invoice-sol-v1-` and 96 lowercase hex characters encoding the public commitment in place of the secret. Fields are separated by hyphens.

For either format the checksum is the first eight bytes of SHA3-384 over the UTF-8 prefix including its trailing hyphen, the 32-byte pool program ID, the 32-byte genesis, the denomination as a little-endian u64 in lamports and the raw payload bytes, in that order. The prefix separates the two checksum domains. Anyone can create a new invoice with a valid checksum. Confirm the invoice's source and denomination before paying it.

Both encodings use the same on-chain context and commitment as the encrypted JSON format. Converting an unlocked JSON backup changes how the secret is stored. A payer can submit the public commitment using a different wallet.

## Merkle tree

The binary tree has 20 levels and holds 1,048,576 leaves per pool. The initial empty leaf is `H(6, [])`. Each subsequent empty node hashes two copies of the previous level's empty node. A deposit replaces one leaf and recomputes 20 parents to reach the root.

A path contains 20 siblings in bottom-up order. Bit *i* of the leaf index determines the child order at level *i*. The on-chain pool stores a frontier and appends commitments to program-owned pages of 32. The browser reads those pages in batches of 512 commitments through its gateway, builds its own path and checks the result against the finalized root. It keeps one partial subtree and one path sibling per level. A fresh stateless gateway can reconstruct a witness from the same accounts through RPC. An optional PostgreSQL index accelerates historical queries.

## Withdrawal sequence

1. Decrypt the note, compute K, C, and N, then look up the path for C.
2. Reconstruct the root. Compute the intent from the context, root, N, and payout details, then compute A.
3. Prove K, N, A, C, and the 20 Merkle hashes in the withdrawal AIR. The direction bits and path are private. Each in-circuit hash takes one Keccak-f permutation.
4. Verify the proof against the five public digests. Check the root, expiry, and nullifier again before making the on-chain payout.
5. The program accepts roots from the last 64 deposits and checks the actual slot against the expiry. The browser defaults to 24,000 slots for a staged payout and 450 slots for a proof-verification request. The expiry is included in the signed payout terms. A fee-paying withdrawal also checks the registered worker, developer authorization or current stake for the active phase, SOL reserve and heartbeat. The program creates the spent-nullifier PDA and pays only after the pinned verifier returns success. The verifier's runtime status is documented in [Benchmarks](BENCHMARK.md).

On successful settlement the release candidate stores the root, recipient, fee destination, denomination, exact fee, expiry and execution slot in the spent-nullifier PDA. Failed transactions roll back the account creation and both transfers. The original 88-byte prefix identifies the pool and nullifier. Receipt version 1 appends 145 bytes. A node can recover those public terms from finalized account data after transaction history is pruned. Legacy 88-byte records establish only that the nullifier was spent. [SDK receipt lookup](API.md#durable-payout-receipts)

Changing the pool context changes both the commitment and nullifier. Reusing one secret while changing the other also changes the nullifier. Reusing both in the same pool produces a duplicate commitment, which the program rejects.

## Public packet v1

| Byte offset | Length | Field |
| ---: | ---: | --- |
| 0 | 48 | Context |
| 48 | 48 | Intent |
| 96 | 48 | Nullifier |
| 144 | 48 | Authorization |
| 192 | 48 | Root |
| 240 | Variable | Plonky3 proof in Postcard encoding |

A sealed buffer can contain the complete public packet after the eight-byte upload tag `HCPROOF1`. Its generating key and authority sign creation. Repeat writes must match existing data exactly and closing returns rent to the authority. The verifier accepts a proof payload of up to 4 MiB, checks the trace height for the profile, and consumes the entire input. The browser exports Postcard. A separate benchmark measures the fixed-width encoding.

## Proving profile

The profile uses Goldilocks, a degree-five challenge extension, blowup factor 8, 88 FRI queries, five random codewords, and a hiding Merkle commitment scheme for both commitment layers. The transcript domain is `HURRICASH/SHA3-384/FIXED-SOL/V1`. Every proof uses fresh CSPRNG seeds for commitment salts and trace masking. [Plonky3 hiding FRI](https://github.com/Plonky3/Plonky3/blob/v0.8.0/fri/src/hiding_pcs.rs)

Post-quantum resistance is a research target. A security estimate must account for knowledge soundness, hashing, Fiat–Shamir in the quantum random oracle model, and the separate assumptions behind wallets and network signatures. [Test results](BENCHMARK.md)

## What runs on-chain?

In Tornado Cash Classic on Ethereum, the contracts hold deposits, track commitments and spent nullifiers, verify withdrawal proofs and transfer funds. The client computes the witness and generates the proof off-chain. Its verifier relies on elliptic-curve pairings that a sufficiently capable quantum computer could break. [Classic pool](https://github.com/tornadocash/tornado-core/blob/master/contracts/Tornado.sol) · [Client proof generation](https://github.com/tornadocash/tornado-cli/blob/master/cli.js) · [Classic verifier](https://github.com/tornadocash/tornado-core/blob/master/contracts/Verifier.sol) · [Ethereum pairing precompile](https://eips.ethereum.org/EIPS/eip-197) · [NIST report on post-quantum cryptography](https://csrc.nist.gov/pubs/ir/8105/final)

Hurricash holds SOL in program-controlled vaults and generates proofs on the user's device. The hash-based proof is one part of the system. Solana transaction authorization uses Ed25519 signatures, including those from standard wallets. The measured on-chain verification limits and the current payout paths are documented separately. [Solana transaction signatures](https://solana.com/docs/core/transactions/transaction-structure) · [Stack status](STATUS.md)
