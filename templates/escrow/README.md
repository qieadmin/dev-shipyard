# Escrow

A payment is held until the buyer and the seller both confirm, or returned before the seller confirms.

The contract is in `src/`, Foundry tests are in `test/`, and the page is in `frontend/`.

## Contract

- `open(seller)` — the buyer locks msg.value and names the seller.
- `confirm(id)` — each side confirms. When both have, the seller is paid.
- `refund(id)` — the buyer takes the payment back, until the seller has confirmed.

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
