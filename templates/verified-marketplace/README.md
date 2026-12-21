# Verified Marketplace

Buyers and sellers need a QIE ID. Payment is held until the buyer releases it.

The contract is in `src/`, Foundry tests are in `test/`, and the page is in `frontend/`.

## Contract

- The constructor takes a QIE ID contract. `balanceOf(account) > 0` is the badge.
- `list(item, price)` — a holder lists an item.
- `buy(id)` — a holder pays the price. The QIE stays in the contract.
- `release(id)` — the buyer sends it to the seller.
- `refund(id)` — the seller sends it back.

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
