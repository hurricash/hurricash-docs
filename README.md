# Hurricash documentation

[Open Hurricash](https://hurri.cash) · [Read the guides](https://hurri.cash/docs) · [View the Mainnet pools](https://hurri.cash/pool)

These guides cover Classic v2 on Solana Mainnet. A withdrawal note gives its holder access to the funded amount. Keep the file private.

| Task | Guide |
| --- | --- |
| Fund a note | [Getting started](docs/START.md) |
| Back up a note or move it between clients | [Withdrawal notes](docs/NOTES.md) |
| Choose a fee payer and check a payout | [Withdraw SOL](docs/WITHDRAWALS.md) |
| Review registration and run a worker | [Run a relayer](docs/RELAYERS.md) |
| Ask an agent to prepare a worker | [Set up with an agent](docs/RELAYERS.md#set-up-with-an-agent) |
| Use the standalone client | [Command line](docs/CLI.md) |
| Inspect the program and proof | [Protocol](docs/PROTOCOL.md) |
| Integrate with a worker | [SDK and API](docs/API.md) |
| Change RPC providers | [RPC endpoints](docs/RPC.md) |

## Check a change

Run `node scripts/check.mjs` to validate the guide set, local links and section anchors. The [interface](https://github.com/hurricash/hurricash-interface) pins a revision of this repository in its `content` submodule. Update that reference and run the browser suite whenever an article or route changes.

[TypeScript SDK](https://github.com/hurricash/hurricash-sdk) · [Rust relayer](https://github.com/hurricash/hurricash-relayer)
