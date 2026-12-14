# Stack status

> This article records work in the original development workspace. Commands that use its validator, deployment scripts or qualification fixtures require that workspace. For the public repositories, see the [interface](https://github.com/hurricash/hurricash-interface), [SDK](https://github.com/hurricash/hurricash-sdk) and [relayer](https://github.com/hurricash/hurricash-relayer) build instructions.

## Mainnet Classic

The [Mainnet pools](https://hurri.cash/pool) use the [Classic program](https://explorer.solana.com/address/3WoU976rjkWaXLMAaBDMRdHGogdxZLxXChrSbqfWt1ks) and the [relayer registry](https://explorer.solana.com/address/Gzfad6vmGBXbFAxE1fT94ouUYivzBY9ybwSWXAjVrTFg). The web RPC and worker run as Rust services. The worker signs HTTPS availability checks and submits its heartbeat with each relayed payout. [Worker health](https://hurri.cash/mainnet-worker/health) · [Payout options](WITHDRAWALS.md)

## Devnet and earlier releases

Public Solana Devnet is open for deposits and withdrawals. The 0.01, 0.1, 1, 10, 25, 50 and 100 SOL pools each have a vault. The developer relayer quoted 0.30% and passed all seven pool funding checks at observed slot 531875361. The public end-to-end payment used the 0.01 SOL pool. [Devnet pools](https://hurri.cash/devnet/pool) · [Pool funding checks and payment evidence](https://hurri.cash/devnet/research/public-devnet-canary.json)

The initial verifier and pool program finalized at slots 531672904 and 531673898 respectively. The developer's first 0.01 SOL deposit finalized at slot 531674571. Its direct withdrawal debited the vault by 0.01 SOL at slot 531791392. The same wallet received the payout and paid the transaction fee and permanent account rent, leaving a net credit of 0.009065425 SOL. The temporary proof accounts closed after settlement. [Initial release record](../verification/results/public-devnet-release.json) · [Direct withdrawal](https://explorer.solana.com/tx/ZpyS5KuyVEH4MLAL4m25g2zwkuKChYgnEBdbesiGoXzLwaHagHGhApF2ogoTehkxvvx2kqPeiwohJykuaVqcw6U?cluster=devnet)

The upgraded pool program finalized at slot 531793448. An ordinary wallet deposited 0.01 SOL at slot 531794531. The developer worker submitted a 2,384,302-byte proof and paid the transaction fees. The vault paid 0.00997 SOL to the recipient and 0.00003 SOL to the worker at slot 531844981. The two transactions' block timestamps were 3 hours, 21 minutes and 54 seconds apart. [Pool upgrade](https://explorer.solana.com/tx/4PtXXN1Fq2Bn6RAqqRfjPHrN626uFYiQGVA1fEWw3XjUMy4v7K5m7NcHH6R5pMXMDi1jJGdbApS6JhWkMQSmcxtY?cluster=devnet) · [Ordinary-wallet deposit](https://explorer.solana.com/tx/2YUZzDz5fsdBeHJFENQVgoUodn1ADDJvnNgBsTi8cFjjqn5CL9gjVaZJsZo41CAi8vJ9d2gvuysWYhqzVYa86RTe?cluster=devnet) · [Sponsored withdrawal](https://explorer.solana.com/tx/ZHEAX4eeWwEd6WP1XaUfATnJiWHb9Errpifafe25bFHUXnDh4mnXKmHCWoxvsK8r4t6LA527siGTFtN4GYABUiy?cluster=devnet)

The public Devnet site reads pool balances, commitments, registered workers and payout receipts directly from Solana. The developer relayer saves its current sponsored job on disk so it can resume a withdrawal after a restart. The website and relayer run on the VPS. The legacy custom ledger runs a single validator with a loopback RPC on the VPS. [Open Hurricash](https://hurri.cash)

The source also supports an independent browser client and a stateless worker. The browser can read finalized accounts, build a membership path, sign, submit and check a receipt through its chosen Solana RPC. An optional gateway exposes the same operations. Signature lookups cover the node's retained history. [Independent setup](LOCAL.md#use-an-existing-solana-node)

The SPA is published from the VPS through Cloudflare Tunnel. It loads the prover in the browser. The public programs hold the pool state and enforce settlement. An earlier web build is archived on the custom devnet at `3Edyj3EozppRZYvXr7afHC89imkbn7k25j75RjpQuWzw`. [Web deployment](LOCAL.md#public-frontend) · [Archived client](https://hurri.cash/research/web-client.json)

| Layer | Working path |
| --- | --- |
| Pool program | Deposit and Withdraw, seven native SOL vaults, finalized commitment pages and permanent spent records. The only payout calls the pinned verifier |
| Verifier | The public Devnet sBPF verifier checks the SHA3-384 v1 withdrawal proof across multiple transactions. Its finalized status is recorded per withdrawal. [Staged qualification](STAGED.md) |
| Prover | Rust and browser WebAssembly. Both generate fresh hiding randomness for each proof |
| SDK | Generated clients for both programs, PDA derivation, checked amount arithmetic, note primitives and transaction builders |
| Wallet | Wallet Standard, bearer notes, public deposit invoices, encrypted JSON recovery, signature and network checks, submission and finalized receipts |
| Operator admission | Developer operator only before mint activation. After activation, every operator stakes 2,000 HURRI. Both phases require a signed heartbeat, SOL reserve and a 25–35 basis point fee |
| Relay | Wallet-paid signed transactions can go directly to RPC through stateless Axum. PostgreSQL adds sponsorship and a durable outbox. Workers can verify requests with optional SQLite receipt storage |
| Index | Roots, commitment pages and operator records come from finalized accounts. A gateway can reconstruct a path from those pages or read one from an archival index |
| Verification and build | Reference model, Rust and SDK suites, Agave, LiteSVM, Mollusk, WebAssembly and browser tests with a signing wallet |

## Settlement evidence

The hosted Devnet client checks the release's finalized relayed payment and the worker's funding for the selected denomination before a deposit can be signed. The isolated custody tests checked vault balances for each denomination. A duplicate relay request for the same signed deposit produced a single signature. The staking tests checked the operator's token balance before and after escrow, and the payout split at 25, 30 and 35 basis points. [Live Devnet release status](https://hurri.cash/devnet/research/public-devnet-rollout.json)

The live verifier checks the proof in stages across multiple transactions. In earlier single-call Agave experiments, the Postcard fixture reached 925,765 CU before a heap allocation failure. The fixed-width encoding exhausted the 1,400,000 CU transaction budget. A separate 479,448-byte Hurricash membership candidate also reached that ceiling. The browser and gateway expose proof receipts separately from payment receipts. [Tests and benchmarks](BENCHMARK.md)

## Security scope

The proof system uses hash-based commitments and FRI. A quantified post-quantum claim depends on the exact parameterization and its security analysis. Ordinary Solana wallet transactions still use Ed25519 signatures. Network privacy also depends on operator and RPC metadata, timing and the number of unrelated participants in a pool.

## Release records

The verification record includes both deployed program hashes, the signatures used to install them, the custom genesis, the test staking mint and the results of signed validator tests. It also records the public relayer's signed heartbeat and browser checks at desktop and mobile widths. Read the running network identity and mint from `/v1/relay/config` and `/v1/relayers`. [Verification record](../verification/results/release.json)

| Program | Address |
| --- | --- |
| Hurricash pool | `3U99wa39kqXSvK2ni5MtAUUqjuWdU9brKZoRwmP7CcNL` |
| Withdrawal verifier | `2UgS88rn7VfvVbnLz3HcF5Bkg8VVr7fJcMhENUZrRSws` |

The legacy custom-devnet relayer stakes 2,000 test HURRI and quotes 0.30%. For a 25 SOL withdrawal, its quote assigns 0.075 SOL to the relayer and 24.925 SOL to the recipient. Payment requires a finalized withdrawal. [Legacy relayer directory](https://hurri.cash/relayers?network=custom)

## Mainnet readiness

**The v1 staged release is limited to test networks.** The requirements below concern v1. The staged verifier has settled withdrawals on disposable validators and on public Devnet. [Validator tests and costs](STAGED.md) · [Public Devnet settlement](https://hurri.cash/devnet/research/public-devnet-canary.json)

For the December 10 single-call release, the native verifier accepted the retained 2,382,618-byte proof. That release verifier consumed the full 1,400,000 CU transaction budget on Agave. Earlier builds also exhausted the Solana heap. The relayer returned a proof check receipt with no payout signature. [Release checklist](TODO.md#private-settlement-and-public-launch)

| Requirement | Evidence or closing condition |
| --- | --- |
| Private payout | Public Devnet finalized a direct payout and a 0.30% developer-relayed payout in the 0.01 SOL pool. Isolated Agave runs also covered both fee limits and a replay rejection. [Validator payouts](STAGED.md) · [Public Devnet release status](https://hurri.cash/devnet/research/public-devnet-rollout.json) |
| Cost per withdrawal | The signed version-1 direct payout cost 0.014195 SOL in network fees, including upload and cleanup. Each worker checks the fee quote, permanent rent and its operating capital per job. [Execution costs](STAGED.md#costs) |
| Security parameters | Specify the final proof profile, its soundness estimate and the scope of any post-quantum claim. Standard Solana wallet signatures use Ed25519 |
| Token and authority | Initialize the developer-only registry with the designated operator and governance addresses. After the independent pump.fun launch, verify the official mint, token program and extensions before opening public staking |
| Infrastructure | Qualify the developer worker and independent RPC access. Exercise wallet-paid recovery with the developer offline. Qualify independently funded operators for the later staking phase |
| Public test deployment | Exercise the remaining denominations, both fee limits and interruption recovery on public Devnet. Reconcile pool, recipient and worker balances in each payout run |
| Funding | The staged build has its own mainnet storage quote. Its program storage excludes deployment fees, registry and vaults, operating balances and temporary proof rent. [RPC quote and exact binaries](../verification/results/staged-economics.json) |

The measured mainnet rent quote for the two staged program executables is **2.473879750 SOL**, using the RPC rates at slot 479922801. Allow separately for deployment transactions, pool and registry creation and worker liquidity. The earlier single-call estimate covers six production pools under a different pair of binaries. [Staged quote](../verification/results/staged-economics.json) · [Earlier deployment estimate](../verification/results/deployment-costs.json) · [Delivery checklist](TODO.md)
