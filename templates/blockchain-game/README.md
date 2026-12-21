# Blockchain Game

Players join, earn a score, and own game assets they can transfer.

The contract is in `src/`, Foundry tests are in `test/`, and the page is in `frontend/`.

## Contract

- `join()` — start with one asset.
- `play()` — add 10 points. Every 30 points adds an asset. Plays wait 60 seconds apart.
- `transferAsset(to, amount)` — give assets to another player who has joined.

## Tests

From this folder:

```bash
forge test
```

`foundry.toml` compiles for Shanghai. QIE has no MCOPY opcode, so Cancun bytecode is not used.

## Frontend

Open `frontend/index.html` in a browser. The page works on its own. Paste a deployed contract address to send the same actions through a QIE wallet.

Build the page (styles and script inlined):

```bash
npm run build --prefix frontend/tooling
```

The built file is `frontend/tooling/out/index.html`.
