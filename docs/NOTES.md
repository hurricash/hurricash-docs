# Deposits and withdrawals

For v2 pools on Mainnet and Devnet, see [Connect a wallet](START.md#connect-a-wallet) and [Make a deposit](START.md#make-a-deposit). The instructions below cover the earlier v1 note format, including encrypted backups and invoices.

## Keep the withdrawal note

The default note is a single line beginning with `hurricash-sol-v1-`. It contains 64 random secret bytes and identifies the Solana network and denomination. Save it offline before funding it. A photograph, clipboard copy or file containing the line gives its holder the same withdrawal right. There is no password reset. The checksum catches transcription errors.

If you choose **Create an encrypted backup**, the browser binds the JSON header to the genesis hash, program, denomination, wallet and commitment. Argon2id derives a 32-byte key from your password and a random 16-byte salt using 64 MiB, three passes and one lane. AES-256-GCM encrypts the secret using a fresh 12-byte IV. Store the password separately. A note file of either kind can exist before a wallet has funded it.

## Have someone else fund a note

After saving your note, open **Share a deposit invoice**. The invoice begins with `hurricash-invoice-sol-v1-` and contains the public commitment. Give the payer this invoice. Keep the withdrawal note yourself.

The payer confirms the invoice with its intended recipient, opens **Deposit**, chooses **Pay a deposit invoice**, pastes the invoice and confirms the amount in their wallet. Once the deposit finalizes, you can spend the note to a recipient of your choice. Anyone who sees the invoice can identify the corresponding deposit on-chain. Create a fresh note and invoice for each payment.

You can create both files on a disconnected computer with CLI 0.6.0. Only the invoice file needs to reach the paying device. [Install the CLI](WITHDRAWALS.md#independent-withdrawal-on-devnet)

```sh
hurricash note create 0.1 --cluster devnet --out holder.txt
hurricash invoice create holder.txt --out deposit.invoice
hurricash invoice deposit deposit.invoice --cluster devnet --keypair payer.json
```

## Recover on another device

Open the original network. In **Withdraw**, paste the single-line note or choose its file. The form selects its denomination. For an encrypted JSON backup, enter the original password. Enter the recipient and review the fee. A browser worker reads public commitment pages and checks the reconstructed Merkle root locally. The depositing wallet can be offline. [Protocol](PROTOCOL.md)

To convert a funded encrypted backup, import it in **Withdraw**, enter its password and open **Convert encrypted backup**. **Export withdrawal note** writes the passwordless version of the same secret. Both copies spend the same deposit. A successful withdrawal consumes it once.

## Voluntary disclosure

If you want to show someone which deposit and payout belong together, the CLI can look up the two program accounts together at one finalized slot. The RPC provider learns that association even when you keep the report to yourself. Use a node you control for a private lookup. Ordinary proof generation does not perform this combined lookup.

```sh
hurricash disclosure holder.txt --cluster devnet --rpc "$RPC_URL" \
  --link-deposit-and-payout --json > disclosure.json
```

The report records the public commitment, nullifier, observed slot, deposit account and available payout terms. An unfunded note has no deposit record. A funded note has a depositor and leaf index. A settled note has a spend record. Older spend records contain only the pool and nullifier. A recipient can verify the account contents on-chain. The report itself is unsigned and contains no withdrawal secret.

## Private withdrawal terms

Choose who funds verification and submits the payout. The independent path uses a public proof and a separate payer wallet. [Withdrawal paths](WITHDRAWALS.md)

The proof commits to the recipient, fee destination, exact fee in lamports, expiry slot, root, genesis, pool and nullifier. The browser checks that the operator's fee still matches the reviewed quote. A 25 SOL note at 0.30% assigns 0.075 SOL to the worker and 24.925 SOL to the recipient. The worker's transaction costs come out of its operating wallet.

A downloaded `.bin` is a public proof. **Withdrawal proof verified** records a cryptographic check. A paid withdrawal needs a successful finalized Solana payout signature. The public Devnet worker uploads the proof and advances verification across multiple Solana transactions. The withdrawal receipt records the recipient and worker fee after the vault pays. [Devnet release status](https://hurri.cash/devnet/research/public-devnet-rollout.json)

## Transaction receipts

If a sponsored withdrawal loses its connection during submission, open **Withdraw** on the same site and browser. **Tracked withdrawal** checks the original job with the registered relayer. The browser saves the public job ID, network, relayer address and endpoint. If the relayer has no record of the job and the original proof is still on screen, **Retry the same proof** sends it again. **Remove from this browser** clears the local tracking entry.

A deposit receipt contains its Solana signature and finality status. Reconnecting on the same browser restores the most recent receipt. A withdrawal spends its nullifier once and sends the selected recipient and worker their exact amounts after the validator accepts the proof.

## Solana network fees

These estimates use the December 10, 2026 mainnet rate of 5,000 lamports per signature and zero priority fee. Proof generation runs on the device and costs zero SOL in network fees. The network charges for the transactions that write the proof and verify the withdrawal. [Solana fee schedule](https://solana.com/docs/core/fees)

| Operation | Estimated network fee |
| --- | ---: |
| One deposit paid by the depositing wallet | 0.000005 SOL |
| One deposit with a separate fee sponsor | 0.000010 SOL paid by the sponsor |
| Four notes deposited together by one wallet through the SDK | 0.000005 SOL total, or 0.00000125 SOL per note |
| Upload the full SHA3-384 proof using batched writes | 0.003190 SOL |
| Create the proof buffer, upload, seal it and close it | 0.003210 SOL total |

Wallet-paid deposits are the default. A deposit records a commitment and has no proof upload. Four-note batching uses a single wallet signature. Each note needs its own backup and account allocation. The browser's deposit form creates one note at a time.

Account rent is separate. Each deposit funds a 172-byte record with 0.0007725 SOL. The deposit that starts a new 32-note page also funds 0.0044084 SOL of page rent. For the measured full proof, the upload authority temporarily funds 6.136747725 SOL in buffer and session rent and recovers it on closure. The release candidate allocates a permanent 233-byte record on successful payout. Mainnet RPC quoted its rent at 929,575 lamports (0.000929575 SOL) near finalized slot 479815721. [Mainnet rent query](https://solana.com/docs/rpc/http/getminimumbalanceforrentexemption)

The upload estimate uses the retained 2,382,618-byte proof. Fresh proofs vary slightly in size. These figures cover the upload. The staged verifier has additional transaction fees and recoverable account rent. [Staged payout measurements](STAGED.md#costs)
