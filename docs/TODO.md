# Hurricash delivery checklist

> This article records work in the original development workspace. Commands that use its validator, deployment scripts or qualification fixtures require that workspace. For the public repositories, see the [interface](https://github.com/hurricash/hurricash-interface), [SDK](https://github.com/hurricash/hurricash-sdk) and [relayer](https://github.com/hurricash/hurricash-relayer) build instructions.

The public Devnet pools are open. The launch checklist below tracks the v1 Devnet release and earlier validator tests. Mainnet Classic uses a separate program. [Stack status](STATUS.md) · [Public Devnet release evidence](https://hurri.cash/devnet/research/public-devnet-canary.json)

## Interface and recovery

- [x] Enforce developer-only relaying without a mint, then enable public admission at 2,000 HURRI through one-way governance activation. Qualify wallet registration, direct RPC quotes and removal of the developer exemption. [Operator lifecycle](RELAYERS.md)
- [x] Apply the Hurricash artwork, fonts, English copy, official SOL mark and seven denomination buttons. Play the branded introduction on the first homepage visit in a tab and animate the 3D sculpture.
- [x] Verify home, pools, relayers and documentation in Chrome at desktop and mobile widths. Cover keyboard navigation, reduced motion, error feedback, downloads and direct entry on a fresh development server.
- [x] Route internal links and the mobile guide selector in one document. Exercise section links, direct entry, refresh and browser history on desktop and mobile.
- [x] Publish the protocol, SDK, API, operator, deployment, note recovery and testing guides in English. Use HURRI as the ticker in the artwork and copy.
- [x] Discover compatible Wallet Standard accounts. Check the network and transaction message before relay, handle a declined signature and recover the last receipt after reload.
- [x] Export an encrypted note before signing a deposit. Restore it in a fresh browser session, prepare a withdrawal proof and verify the selected relayer’s receipt. Keep private note material and the backup password on the device.
- [x] Fund a new passwordless note from a public deposit invoice on an isolated Agave validator. Settle a 0.01 SOL withdrawal directly, check the recipient balance, reject a second payout and read both finalized records with the holder's consent. [Signed test and balance changes](../verification/results/staged-classic-note-agave.json)

## SOL custody

- [x] Initialize native SOL pool and vault accounts for 0.01, 0.1, 1, 10, 25, 50 and 100 SOL. Bind notes to the amount, pool, program and network genesis.
- [x] Exercise a signed deposit in every pool with the dedicated custom-validator fixture. Compare vault balances before and after each transaction. Reconstruct the finalized root.
- [x] Reject an expired root and malformed private payout. Race two separately signed attempts to deposit the same commitment. Check balances and the spent record after rejection.
- [x] Upload proof data in ordered, retryable chunks and seal the buffer. Check the public statement and recover account rent on closure.
- [x] Batch proof writes in Solana v1 transactions with one worker signature and verify the complete packet on the custom devnet. Measure wallet-paid and sponsored deposit fees and four-note deposits with a single signature.
- [x] Implement the private payout instruction. Check the proof, root, unspent nullifier, receiver, fee terms, selected operator and expiry before transferring funds.

## Proof and SDK

- [x] Generate typed clients for both programs. Check account derivation, exact lamports and wire encoding against the Rust and Python reference vector.
- [x] Generate and verify the full depth-20 SHA3-384 withdrawal proof in Rust and browser WebAssembly. Reject tampered and truncated proofs and independent changes to the five public digests.
- [x] Stream public commitment pages in a browser worker to build a witness with memory proportional to tree depth. Compare page-boundary and child-order cases with a reference tree.
- [x] Read pools, commitment pages, operator fees and wallet-paid receipts directly in the browser through a selected Solana RPC. Exercise deposit, local proof recovery and operator settings with the gateway proxy offline.
- [x] Publish a static client in a separate immutable account on an isolated validator. Recover its files byte for byte and open the recovered pool, directory and docs on a different host. [Recovery procedure](LOCAL.md#recover-the-web-client-from-solana)
- [x] Measure the Agave heap and compute usage of both v1 encodings. Benchmark a smaller Poseidon2 membership proof on native and Solana runtimes. Record proof bytes, required writes and measured outcomes. [Benchmarks](BENCHMARK.md)

## Relayer registration and withdrawal selection

- [x] Support a specific network mint and its token program, including compatible Token-2022 mints. Check decimals, freeze authority, permitted extensions and the number of tokens actually credited.
- [x] Admit only the designated developer operator before HURRI launches. Exercise worker consent and SOL reserves, one-way activation by the program upgrade authority, and the requirement for every operator to stake **2,000 HURRI** after activation. Exercise registration, top-up, fee and worker changes, unstaking and token return to the stake owner.
- [x] Require a funded worker, a reachable HTTPS endpoint, a reliable RPC on the expected network and signed heartbeats. Exclude stale, underfunded or under-staked workers while keeping their directory entries visible.
- [x] Enforce fees from **0.25% through 0.35%**. Show each operator's availability, fee and endpoint. Display gross SOL, fee in SOL and the recipient amount before proving.
- [x] Bind the chosen worker, fee and recipient into the withdrawal statement. Send the public proof to the selected worker, verify its receipt and retain its job ID. Report settlement only with a finalized payout signature.
- [x] Provide native Rust worker and RPC services, systemd units, HTTPS setup, signed endpoint checks and key rotation. Legacy v1 workers support optional SQLite receipts. The local operating reserve is 0.05 SOL. The public reserve is a deployment decision. [Operator guide](RELAYERS.md)

- [x] Verify Classic withdrawals with a signed availability check and an atomic heartbeat. Confirm zero idle fees and a single fee-payer signature on an isolated validator.

## Gateway, index and release build

- [x] Verify signed relay messages, preserve the original bytes across retries and limit fee sponsorship. Recover a transaction accepted by the validator when the broadcast acknowledgement was lost.
- [x] Rebuild the Merkle index from finalized commitment pages. Exercise simultaneous deposits, PostgreSQL backup and restore, gateway restart, a stale RPC, a wrong genesis and an expired blockhash.
- [x] Run the reference model, SDK tests, Rust tests, Agave transactions, LiteSVM, Mollusk and browser workflows with a signing wallet. Verify the browser packet with the native gateway.
- [x] Build both Solana programs, the native gateway, browser WebAssembly, generated SDKs, static site and operator executable from source with the lockfiles.

## Private settlement and public launch

- [x] Pay a deposit-backed SHA3-384 v1 note through staged verification, bind its exact terms, reject repeat withdrawals and recover temporary account balances. Run the direct-payout path for all seven denominations on isolated validators. [Execution evidence](STAGED.md)
- [x] Measure the base fees of direct payouts for all seven denominations and price persistent spend records using mainnet RPC. [Per-pool costs](../verification/results/staged-economics.json)
- [ ] As a separate cost-reduction candidate, build the compact Poseidon2 verifier for a new pool and note version. Fit each stage within one Solana transaction, persist progress across retries, and bind every stage to the same sealed proof and withdrawal statement. Document which pool and verifier each note version belongs to and test the version checks. [Implementation plan](BUILD.md)
- [x] Finalize deposit-backed private payouts on separate Agave ledgers, verify the developer's 25, 30 and 35-basis-point quotes, reject repeat payments, reconcile balances, and complete a verification session with its original signer offline. [Signed payouts and receipts](STAGED.md#finalized-private-validator-payouts)
- [ ] Qualify sponsored payouts at each operator fee limit, including priority fees, retries, worker reserve and the cost of expired requests. Keep 0.01 SOL for testing. Select the production denominations against the measured costs.
- [ ] Establish the quantum security estimate for the selected proof parameters and publish which parts of a transaction it covers. [Classical soundness estimate](BENCHMARK.md#classical-soundness-estimate)
- [ ] Qualify the developer worker, its balance and heartbeat alerts, and independent RPC access. Open the hosted SPA on a second origin with a separate RPC and confirm it uses the intended network genesis and programs. Establish production governance for both financial programs, the treasury, fee payer and operating reserve. Record the initial developer operator. After the separate pump.fun launch, verify the official mint and its transfer behavior before activating public staking.
- [x] Open all seven public Solana Devnet pools to ordinary wallets. Check the developer relayer's sponsorship funding for each pool. Reconcile an ordinary wallet's 0.01 SOL deposit at slot 531794531 with the finalized sponsored payout at slot 531844981. Record the genesis, program hashes, signatures, recipient credit and 0.30% worker fee. [Public Devnet release evidence](https://hurri.cash/devnet/research/public-devnet-canary.json)
- [ ] On public Devnet, run sponsored payouts for the remaining six denominations, test both fee limits and exercise outage recovery. Record the transaction signatures and payout amounts. Before opening public staking, exercise a separate staking-phase registry with two independently operated workers.
- [ ] After the developer-phase public devnet tests pass, the developer worker is funded and the owner authorizes release, open the economically qualified production pools on mainnet under developer-only relaying. Reconcile the first finalized payouts against their fee quotes.
- [ ] Reconcile available signature history for the original custom-devnet genesis and record incomplete intervals. For new pools, demonstrate recovery of commitments, spends, public payout terms and settlement slots from persistent program accounts on a fresh node after historical RPC transactions have been pruned.

## Custom devnet deployment

- [x] Deploy both release programs with the supplied signing authority, verify the installed bytes and record the finalized loader transactions.
- [x] Initialize all seven pool and vault pairs, configure the separate test staking mint and register a funded worker on the private ledger.
- [x] Run a signed release check against the retired payout instruction. Verify that neither the vault balance nor note state changes and that the release rejects general deposits while withdrawals are unavailable.
- [x] Measure current deployment rent and estimate transaction fees using the mainnet RPC. Requote the finished verifier before deployment.
- [x] Publish the site at `hurri.cash` through the dedicated Cloudflare Tunnel. Open five direct routes over HTTPS at desktop and mobile widths, submit a browser-generated proof to the public gateway and verify a signed heartbeat and fee quote from the VPS worker.
