# Who can submit a withdrawal?

A Hurricash note holder chooses the recipient and fee before generating a proof. Changing those terms requires a new proof. The Solana pool pays from its vault after the verifier accepts the proof. Each payout creates a permanent spend record that prevents the same note from paying twice.

## Classic on Mainnet

**Relayer.** Choose a registered worker and review the fee and recipient amount. The browser checks availability with a signed challenge. It creates the proof locally and sends the public proof and terms to the worker. The worker covers the network fee. The heartbeat, proof verification and payment share one transaction. The worker needs no temporary proof account.

**Self-submit.** Connect a wallet to sign and pay the network fee directly. The recipient receives the full denomination. The fee payer is public. The standalone CLI also supports this path. Older clients that rely on a recent registry timestamp can omit an idle relayer after 120 seconds. The web app checks the worker directly.

[Open withdrawals](https://hurri.cash/pool?operation=withdraw) · [View relayers](https://hurri.cash/relayers)

## Choosing a payer

The following options apply to earlier v1 notes on Devnet.

| Path | Who pays for temporary proof storage? | Who submits the payout? |
| --- | --- | --- |
| Self-submit | Your independent payer wallet | The payer submits directly to Solana. The recipient receives the full denomination. |
| Final payout through a relayer | Your independent payer wallet or a sponsor you choose | The worker pays the network fee. Either the worker or a second signer funds the permanent spend record. |
| Relayer handles everything | The selected worker | The worker uploads the proof, verifies it on-chain, submits the payout and recovers its temporary rent. |

The independent payer signs public transactions. Using the original deposit wallet as that payer can link the deposit to the withdrawal. Give the payer the public proof and payout terms. Keep your withdrawal note private.

When depositing on public Devnet, **Provide my own withdrawal payer** checks a wallet you control against the estimated verification cost using Solana RPC. This lets you deposit while the developer worker is offline. The check reads the payer's balance. Keep enough SOL in that wallet until withdrawal completes.

## Independent withdrawal on Devnet

Install the public CLI with Node.js 22.13 or later. The release includes the WebAssembly prover. [Download the CLI](https://hurri.cash/devnet/downloads/hurricash-cli-0.6.0.tgz) · [SHA-256 checksum](https://hurri.cash/devnet/downloads/hurricash-cli-0.6.0.tgz.sha256)

```sh
npm install -g https://hurri.cash/devnet/downloads/hurricash-cli-0.6.0.tgz
```

1. In **Withdraw**, choose **Self-submit · no relayer fee**, set the recipient, and generate the proof. Download both **proof** and **payout terms**. For a final payout through a relayer, select the worker before generating the proof.
2. Obtain a quote using the downloaded files and a Devnet payer keypair. The quote reports temporary rent, an allowance for transaction fees and permanent account funding, and the required balance. Supply your own HTTPS RPC with `--rpc`.

```sh
hurricash independent quote --packet hurricash-withdrawal.bin \
  --terms hurricash-payout.json --keypair payer.json
```

3. For self-submission, use `settle` with the same files. Set both spending limits in lamports using the quote. The command verifies the proof on-chain, submits the zero-fee payout, checks the finalized spend record and closes the temporary accounts. Keep the state directory and payer keypair so you can resume after a restart.

```sh
hurricash independent settle --packet hurricash-withdrawal.bin \
  --terms hurricash-payout.json --keypair payer.json \
  --state-dir ./withdrawal-state \
  --max-fees-lamports "$MAX_FEES" --max-rent-lamports "$MAX_RENT"
```

4. For a fee-paying note, use `prepare` in place of `settle` and pass `--relayer` with the selected registration address to the quote and preparation commands. Once the session is accepted, choose **Have the relayer submit only the final payout** in the browser and enter the two addresses printed by the command. The browser sends the 240-byte public statement. The worker checks the finalized proof accounts and submits the payout. After it finalizes, run `cleanup` with the original payer, files, relayer and state directory to recover the temporary rent. The CLI also accepts prepared addresses with `relay-prepared`.

To have the worker cover just the final network fee, select **My wallet funds the record**. The client checks the rent against your limit before signing, and the worker rechecks it before sending. Solana applies the rent schedule in effect when the pool creates the spend record. In a 10 SOL test on an isolated Agave validator, the recipient received 9.97 SOL. The worker received 0.03 SOL and paid 0.000010 SOL in network fees. The second signer funded the record. [Finalized balance changes](../verification/results/staged-independent-rent-agave.json)

## How this compares with Tornado Cash Classic

| | Tornado Cash Classic, native ETH | Hurricash, public Solana Devnet |
| --- | --- | --- |
| Custody of the note | The note holder controls the withdrawal. The paying wallet can be different. | A bearer note works in the browser or CLI without a wallet or password. Encrypted JSON backups also work. |
| Funding by another wallet | The CLI creates an invoice from the public commitment. | The browser and CLI both accept an invoice. Only the holder receives the withdrawal secret. |
| Proof generation | On the user's device | On the user's device |
| On-chain execution | The contract verifies a 256-byte Groth16 proof and pays in one Ethereum transaction. | The verifier checks a hash-based FRI proof in stages. A measured withdrawal used 2,384,302 bytes. The pool pays in the final transaction. |
| Relayer access | The core pool accepts direct submissions. A separate registry governs listing in the official interface. | Zero-fee direct submissions bypass the relayer registry. Fee-paying submissions require an eligible registered worker. |
| Voluntary disclosure | The CLI can link a note's deposit and withdrawal for its holder. | The CLI can read both finalized accounts at the holder's request and write a report. |
| Control of the deployed code | The Classic pool's verifier is an immutable constructor parameter. | The same developer wallet currently holds upgrade authority for both Devnet programs. |

The Devnet registry currently admits the developer as its initial operator. Activating the official HURRI mint opens registration under the 2,000 HURRI staking rule. One operator runs the hosted frontend and developer worker. Users can run the CLI and select their own Solana RPC. Vault balances, commitment pages, proof acceptance and spend records are available from the chain.

Use a Hurricash note on its original Solana network. Tornado Cash notes on Ethereum belong to different contracts and use a different proof system. Hurricash uses hashes for its withdrawal proof. Solana wallet signatures have separate security assumptions. [Hurricash proof profile](PROTOCOL.md#proving-profile) · [Devnet payout](https://hurri.cash/devnet/research/public-devnet-canary.json) · [Classic CLI](https://github.com/tornadocash/tornado-cli/blob/master/cli.js) · [Classic pool](https://github.com/tornadocash/tornado-core/blob/master/contracts/Tornado.sol) · [Classic verifier](https://github.com/tornadocash/tornado-core/blob/master/contracts/Verifier.sol)
