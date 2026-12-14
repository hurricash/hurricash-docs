# Classic v2 on Solana

The six Solana Mainnet pools have separate commitment trees for 0.1, 1, 10, 25, 50 and 100 SOL. Each pool has its own address and scope. The pool program verifies the withdrawal proof and pays out in the same transaction.

## Deployment

| Account | Mainnet address |
| --- | --- |
| Classic program | `3WoU976rjkWaXLMAaBDMRdHGogdxZLxXChrSbqfWt1ks` |
| Registry program | `3U99wa39kqXSvK2ni5MtAUUqjuWdU9brKZoRwmP7CcNL` |
| Registry account | `Gzfad6vmGBXbFAxE1fT94ouUYivzBY9ybwSWXAjVrTFg` |

The [release manifest](https://github.com/hurricash/hurricash-sdk/blob/main/releases/mainnet.json) records the genesis hash and each program's deployment slot, digest and upgrade authority. Both programs have upgrade authorities. A client using this manifest must check the deployed program data before signing.

## From note to payout

The client creates a secret and derives a commitment. A deposit funds the pool and appends that commitment to a 16-level Poseidon tree. To withdraw, the client reads the ordered commitment pages and reconstructs the tree locally. It checks the reconstructed root against the pool.

The Groth16 proof over BN254 binds the root, nullifier, payout message and pool scope. The message covers the recipient, fee recipient, fee and expiry slot. Changing any of those terms invalidates the proof. A repeated spend of the same note produces the same nullifier. The program checks the spend record and rejects reuse.

## Proof lifetime

The browser and CLI choose an expiry 900 slots after the slot used for proof preparation. Before submission the client checks that the proof still has time remaining and its root is still accepted. Slots vary in duration. If either check fails, regenerate the proof with the original note. Expiry applies to the authorization. It does not expire the deposit.

The worker can add a registry heartbeat to the withdrawal transaction. A signed availability response never authorizes a payout. [Check a payout](WITHDRAWALS.md#check-a-payout) against the finalized spend record.

## What observers see

Deposits, denominations, transaction times, fee payers, recipients and payouts are public. The proof omits the selected deposit index. Timing and a small number of possible deposits can still identify a payment. A relayer or RPC can observe connection metadata.

“A post-quantum future” describes a research goal. Classic v2 uses Groth16 on BN254 today. The current proof system offers no post-quantum security guarantee.
