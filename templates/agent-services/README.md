# AI-Agent Services

An OctopusWork-compatible job board: a client posts work, an agent accepts, and the client confirms payment.

The contract is in `src/`, Foundry tests are in `test/`, and the page is in `frontend/`.

## Contract

Compatible with an OctopusWork review. Each job exposes:

- job id
- client
- agent (empty until someone accepts)
- amount
- status: Open, Accepted, Completed or Cancelled

Functions:

- `post(brief)` — the client locks msg.value.
- `accept(id)` — an agent, not the client, takes the open job.
- `complete(id)` — the client confirms, and the agent is paid.
- `cancel(id)` — the client cancels an open job and is refunded.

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
