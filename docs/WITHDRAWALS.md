# Withdraw SOL

Open [SOL pools](https://hurri.cash/pool), choose **Withdraw** and load the original v2 text file. The note determines the amount. Check the complete recipient address before proceeding. Each note pays out once in full, less any selected relayer fee.

## Choose how to submit

| For a 1 SOL note | Self-submit | Relayer at 0.30% |
| --- | ---: | ---: |
| Recipient receives | 1 SOL | 0.997 SOL |
| Relayer receives | 0 SOL | 0.003 SOL |
| Network fee payer | Connected wallet | Worker |

**Self-submit** uses a funded wallet to sign and pay the network fee. Its address is visible on Solana. The browser and CLI target a 0.001 SOL network fee for a one-signature deposit or self-submission, including 0.000995 SOL in priority fees. Review the actual fee before signing. Account rent is separate.

**Relayer** lets a worker submit the proof. Select a record and review the exact payout. The operator chooses a rate from 0.25% to 0.35%. The worker pays the network fee. The quoted deduction comes out of the pool amount. Recipients and depositors do not need HURRI.

## Submit once

The app builds a proof on your device. Leave the page open while it reads the pool and checks the proof inputs. If the selected worker or fee changes, review the new quote before continuing. The payment uses one Solana transaction in either mode.

## Check a payout

The browser checks the spend record for this note's public nullifier and compares the payout terms. **Check payout receipt** requests another check. Keep the note until the payout finalizes. A relayer acknowledgement alone can mean the transaction is still pending.

If the request times out, check the signature and spend record before resubmitting. If the proof has expired and no payout has finalized, reopen the same note and generate a new proof. The [CLI receipt command](CLI.md#check-a-receipt) uses the pool amount and the public nullifier.

When a worker is unavailable, use **Retry relayer check**, choose another eligible worker or self-submit. A worker never needs your private note.
