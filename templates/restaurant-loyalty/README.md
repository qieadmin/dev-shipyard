# Restaurant Loyalty

A restaurant issues loyalty points and customers redeem them from their own wallet.

The contract is in `src/`, Foundry tests are in `test/`, and the page is in `frontend/`.

## Contract

- `earn(customer, amount)` — the restaurant adds points.
- `redeem(amount)` — the customer spends points they hold.
- `balanceOf(customer)` — the balance anyone can check.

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
