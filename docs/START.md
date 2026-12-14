# Getting started with Hurricash

Hurricash moves SOL through fixed pools on Solana Mainnet. Each deposit funds one note. The holder of that note chooses a recipient and withdraws the whole amount once.

**Keep the note private.** A copy gives someone else the same ability to withdraw. Your connected wallet cannot recover the secret.

## Connect a wallet

Open [SOL pools](https://hurri.cash/pool). Check the domain and the Solana Mainnet label before connecting. Choose a compatible wallet extension or pair using WalletConnect where available. Reconnecting a wallet restores access to signing. Your notes stay separate.

You can create a note with the wallet disconnected. To check that a saved file opens, switch to **Withdraw** and select the text file. The amount comes from the file. Reading an amount does not establish that the note is funded. Create a fresh note for a new deposit.

## Make a deposit

1. Select **Deposit** and choose 0.1, 1, 10, 25, 50 or 100 SOL.
2. Choose **Create withdrawal note**, then **Download withdrawal note**. Save the text file somewhere private and confirm that you have saved it.
3. Check the amount, network fee and account funding in your wallet. The deposit pays for the spend record's rent in advance. Allow additional SOL beyond the pool amount.
4. Sign once. Keep the note while the app checks the transaction and the corresponding deposit entry at finality.

If the page closes after signing, check the signature on Solana before trying again. Creating a second note produces a different secret.

## Withdraw the SOL

Open **Withdraw**, choose the saved note, enter a recipient and review the payout. You can pay the network fee with a connected wallet or choose an available relayer. The [withdrawal guide](WITHDRAWALS.md) compares those options.

## Use the CLI without the website

The [standalone client](CLI.md) reads the same v2 text files and runs the prover locally. Install a verified copy ahead of time. It needs a working Solana RPC connection for chain reads and submission.
