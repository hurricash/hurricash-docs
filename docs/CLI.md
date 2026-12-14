# Hurricash CLI

Use the standalone client to create a note, check a pool, or submit a withdrawal without the interface. It includes the prover and accepts Classic v2 notes for Solana Mainnet. Use Node.js 24 or later and npm.

## Install version 0.10.0

Download [hurricash-cli-0.10.0.tgz](https://hurri.cash/downloads/hurricash-cli-0.10.0.tgz) and [its checksum](https://hurri.cash/downloads/hurricash-cli-0.10.0.tgz.sha256). Check the digest against the [release recorded in the docs repository](https://github.com/hurricash/hurricash-docs/blob/main/docs/CLI.md) before installing.

```text
c9027c45298cca4b62ffa861ea05219f3ca76ccc5dc472afebaa5cf197baa167
```

Run these commands from the download directory.

```sh
shasum -a 256 hurricash-cli-0.10.0.tgz
shasum -a 256 -c hurricash-cli-0.10.0.tgz.sha256
npm install -g --ignore-scripts ./hurricash-cli-0.10.0.tgz
hurricash --version
hurricash classic --help
```

## Read the chain

```sh
hurricash classic status 1
hurricash classic relayers
```

The first command reads the 1 SOL pool. The second lists registry entries. For a quote, set `RECORD` to the operator's public record address from the list. The command contacts the selected worker and checks its signature.

```sh
hurricash classic quote 1 --relayer "$RECORD"
```

Use `HURRICASH_RPC_URL` for a specific HTTPS RPC or repeat `--rpc URL` for multiple endpoints. See [RPC endpoints](RPC.md).

## Create a note

```sh
umask 077
hurricash classic note 1 --out ./withdrawal.txt
```

This creates a new note locally. It does not transfer SOL. Back up the file before funding it. If you already have a funded v2 note from the website, use that file directly for withdrawal. Avoid putting note contents or private keys into shell history.

## Fund the note

**The following commands move real SOL.** Set `PAYER` to the path of a dedicated Solana keypair file. Check the balance, amount, fees and account rent first. On Unix keep both files accessible only to the owner. Every command that moves funds requires `--cluster mainnet`.

```sh
hurricash classic deposit ./withdrawal.txt --keypair "$PAYER" --cluster mainnet
```

Check the signature at finality before continuing. Keep a copy of the note.

## Choose one withdrawal command

Set `RECIPIENT` to the destination's public address. To pay the network fee yourself, set `FEE_PAYER` to the funded keypair path. The payer is public.

```sh
hurricash classic withdraw ./withdrawal.txt --recipient "$RECIPIENT" --keypair "$FEE_PAYER" --cluster mainnet
```

For relayed submission, review the quote first. The worker pays the network fee and receives the quoted amount from the pool.

```sh
hurricash classic withdraw ./withdrawal.txt --recipient "$RECIPIENT" --relayer "$RECORD" --cluster mainnet
```

## Check a receipt

For a 1 SOL note set `NULLIFIER` to the 64 lowercase hexadecimal characters of the public nullifier. Substitute the correct pool amount for other notes.

```sh
hurricash classic receipt 1 "$NULLIFIER"
```

If a command times out after submission, check the signature and receipt before retrying. [Open Hurricash](https://hurri.cash) to return to the web app.
