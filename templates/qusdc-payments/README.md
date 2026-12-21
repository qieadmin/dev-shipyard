# QUSDC Payments

A merchant requests a QUSDC payment. It can be paid once, and a fee-on-transfer token is refused.

The contract is in `src/`, Foundry tests are in `test/`, and the page is in `frontend/`.

## Contract

- `requestPayment(id, amount)` — the merchant opens a request. `amount` uses the token's decimals (6 for QUSDC).
- `pay(id)` — the payer must have approved this contract. The tokens move straight to the merchant.
- A token that delivers less than `amount` reverts, so a fee-on-transfer token cannot be recorded as fully paid.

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
