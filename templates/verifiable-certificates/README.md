# Verifiable Certificates

An issuer writes a certificate that anyone can verify, and can revoke it later.

The contract is in `src/`, Foundry tests are in `test/`, and the page is in `frontend/`.

## Contract

- `issue(recipient, titleHash)` — the issuer records a certificate. `titleHash` is a short title or a hash of the full title.
- `revoke(id)` — the issuer marks it no longer valid.
- `verify(id)` — recipient, title, issuer, whether it is still valid, and when it was issued.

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
