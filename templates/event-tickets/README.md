# Event Tickets

An organiser names a gathering, guests take tickets, and each ticket is checked in once.

The contract is in `src/`, Foundry tests are in `test/`, and the page is in `frontend/`.

## Contract

- `create(label, supply, price)` — the organiser names the gathering. The label is a short text value, not a venue or a date.
- `buy(gatheringId)` — pay the price and take one ticket.
- `checkIn(ticketId)` — the organiser marks a ticket used, once.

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
