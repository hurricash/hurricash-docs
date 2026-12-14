# Hurricash documentation

Start with [SOL pools](docs/START.md) for deposits, withdrawals and the standalone CLI. A withdrawal note gives its holder access to the deposit. Keep it private and out of support requests, screenshots and GitHub issues.

## Using the protocol

- [Create and save a note](docs/NOTES.md)
- [Choose a relayer or submit a withdrawal yourself](docs/WITHDRAWALS.md)
- [Run a relayer](docs/RELAYERS.md)
- [Choose Solana RPC endpoints](docs/RPC.md)
- [SDK and API reference](docs/API.md)

## Source repositories

| Repository | Contents |
| --- | --- |
| [hurricash-interface](https://github.com/hurricash/hurricash-interface) | React application and browser tests |
| [hurricash-sdk](https://github.com/hurricash/hurricash-sdk) | TypeScript clients, Classic proof artifacts and network pins |
| [hurricash-relayer](https://github.com/hurricash/hurricash-relayer) | Rust worker and RPC proxy |

## Engineering archive

The original workspace covered several versions of the protocol. Classic v2 uses a single withdrawal transaction. The staged verification reports describe the earlier v1 work. Each [measurement](verification/results) belongs to the network and build identified in the report.

- [Protocol and wire format](docs/PROTOCOL.md)
- [Staged verification](docs/STAGED.md)
- [Tests and benchmarks](docs/BENCHMARK.md)
- [Development environment](docs/LOCAL.md)
- [Implementation plan](docs/BUILD.md)
- [Stack status](docs/STATUS.md)
- [Delivery checklist](docs/TODO.md)

The interface imports these Markdown files from a pinned commit. Run `node scripts/check.mjs` with Node.js 24 or later to check local links, section references and JSON files.
