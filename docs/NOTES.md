# Withdrawal notes

The browser writes a plain text file named `hurricash-v2-{epoch}.txt`. The timestamp helps you sort downloads. The string inside carries the secret and the pool context. Changing the filename does not change the amount.

## Keep a private copy

Store the file in encrypted storage you control. Check that automatic backups, shared downloads and clipboard history will not copy it to other accounts. Keep a second protected copy where you can recover it if your device fails.

A funded note works without the original deposit wallet or a separate note password. Anyone with the contents can withdraw first. Never paste a note into a block explorer, issue, support chat or relayer form.

## Open a note

In [SOL pools](https://hurri.cash/pool), select **Withdraw** and **Choose note file**. The app checks the v2 format, network and pool locally. You can also use the original text file with the [CLI](CLI.md). On Unix, restrict the file to its owner with `chmod 600` before using the CLI.

If the file is rejected, reopen the original download and check that it contains one complete note. A screenshot of a signature, public commitment or recipient address cannot reconstruct it. Use the matching original client for any other note format or ledger.

## What survives a reload

The web app can save the public details of a pending withdrawal in the current browser. Those details include the recipient, fee, nullifier and expiry. They allow the app to [check a payout](WITHDRAWALS.md#check-a-payout). Keep your own note until the payout has finalized. Clearing browser data may remove the tracking information.
