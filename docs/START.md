# Getting started with Hurricash

Open **SOL pools** and check **Network** in the pool details. Solana Mainnet offers **0.1, 1, 10, 25, 50 and 100 SOL**. [Solana Devnet](https://hurri.cash/devnet/pool) also has a **0.01 SOL** pool. Each deposit funds one withdrawal note on that network.

## Connect a wallet

Select **Connect wallet** in the **Deposit** tab.

- **Browser extension** — Choose an installed Solana wallet such as Phantom and approve the connection.
- **WalletConnect** — Scan the QR code with a Solana wallet that supports WalletConnect. On the same phone, select **Open wallet app**.

Check that the address shown in the pool matches your wallet. Hurricash tries to restore the last approved connection when you reopen the same browser. Mainnet and Devnet remember separate sessions. Select **Disconnect** to clear the connection for the current network.

Each transaction still needs your approval. Reconnecting a wallet cannot recover a lost withdrawal note.

## Make a deposit

1. Choose a pool amount and select **Create withdrawal note**. You can do this before connecting a wallet.
2. Select **Download withdrawal note** and confirm you saved the file privately. Anyone with the file can withdraw the funds.
3. Connect the wallet that will pay for the deposit and select **Sign deposit**. Review the amount, account rent and network fee in your wallet.
4. Wait for **Deposit finalized** and keep the transaction signature. Downloading the file alone does not fund it.

For each v2 Mainnet deposit or self-submitted withdrawal in the web app, the estimated network fee is **0.001 SOL**. This includes a **0.000005 SOL** base fee and a **0.000995 SOL** priority fee. Deposit account rent is separate. Leave the app's fee settings unchanged in your wallet.

## Choose a relayer

On the original network, open **Withdraw**. Paste your v2 note or select **Choose note file**. The app validates the note locally and shows its SOL amount. Check the amount and enter the recipient address.

- **Registered relayer** — Review the fee and the amount the recipient will receive. At 0.30%, a 0.1 SOL note pays 0.0997 SOL. You can leave your wallet disconnected.
- **Self-submit · no relayer fee** — Connect the wallet that will pay the network fee. Its address will be visible on the withdrawal transaction.

Select **Withdraw SOL** and wait for finality. If you have a v1 Devnet note, use [Recover a v1 note](https://hurri.cash/devnet/pool?version=1&operation=withdraw).

## Use the CLI without the website

The [Classic CLI package](https://hurri.cash/downloads/hurricash-cli-0.9.0.tgz) includes the local prover. Download the [SHA-256 checksum](https://hurri.cash/downloads/hurricash-cli-0.9.0.tgz.sha256) and compare it with a trusted release record. Once installed, the CLI can submit a withdrawal directly to Solana even if the website is offline.

```sh
shasum -a 256 -c hurricash-cli-0.9.0.tgz.sha256
npm install -g --ignore-scripts ./hurricash-cli-0.9.0.tgz
hurricash classic --help
hurricash classic relayers --cluster mainnet
```

Use Node.js 22.13 or later. Supply the note as a file path. For self-submission, choose a funded fee payer. For a relayed withdrawal, select a record from the directory and check the quote. A quote does not move funds. The CLI defaults to Devnet unless you select Mainnet.

## Operate a worker

Before the official mint is activated, only the developer operator can register a worker. Anyone can select that worker and see its fee. After activation, any operator can register by staking **2,000 HURRI**, including the developer. Each worker must keep the configured SOL reserve and serve its HTTPS endpoint. On Mainnet it signs a free availability check and includes the heartbeat in the withdrawal transaction. Fees range from **0.25% to 0.35%**. [Run a relayer](RELAYERS.md)
