# Community Voting

A proposal each member can vote on once, with a public tally and a close after the deadline.

The contract is in `src/`, Foundry tests are in `test/`, and the page is in `frontend/`.

## Contract

- `propose(title, duration)` — opens a proposal. `duration` is in seconds, at most 30 days.
- `vote(id, yes)` — one vote per address while the proposal is open.
- `close(id)` — after the deadline, freezes the tally.
- `proposal(id)` — title, deadline, counts, whether it is closed, and whether yes beat no.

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
