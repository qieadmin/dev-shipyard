(function () {
  var KEY = "devstation-qusdc-payments";
  var SELECTORS = { requestPayment: "0x41df8c00", pay: "0x8609cad1" };
  var root = document.getElementById("app");
  if (!root) return;
  var state = load();

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return { ref: "", amount: "25", balance: 100, rows: [], log: [], note: "", contract: "" };
  }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {}
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function field(id) {
    var el = document.getElementById(id);
    return el ? String(el.value || "").trim() : "";
  }
  function num(id) {
    var n = Number(field(id));
    return Number.isFinite(n) ? n : NaN;
  }
  function log(line) {
    state.log = [line].concat(state.log || []).slice(0, 8);
  }
  function setNote(line) {
    state.note = line;
  }
  function u256(n) {
    var v = BigInt(Math.floor(Number(n)));
    if (v < 0n) v = 0n;
    return v.toString(16).padStart(64, "0");
  }
  function addr(a) {
    var h = String(a || "")
      .toLowerCase()
      .replace(/^0x/, "");
    if (!/^[0-9a-f]{40}$/.test(h)) return "";
    return h.padStart(64, "0");
  }
  function b32(text) {
    var bytes = new TextEncoder().encode(String(text || "")).slice(0, 31);
    var hex = "";
    for (var i = 0; i < bytes.length; i++) hex += bytes[i].toString(16).padStart(2, "0");
    return hex.padEnd(64, "0");
  }
  function wei(whole) {
    var n = BigInt(Math.floor(Number(whole)));
    if (n < 0n) n = 0n;
    return n * 1000000000000000000n;
  }
  function qusdc(whole) {
    var n = BigInt(Math.floor(Number(whole) * 1000000));
    if (n < 0n) n = 0n;
    return n;
  }
  async function chain(name, data, valueWei) {
    var contract = field("contract") || state.contract || "";
    if (!/^0x[a-fA-F0-9]{40}$/.test(contract)) return false;
    state.contract = contract;
    if (data == null) {
      setNote("Check the fields, then try again.");
      return true;
    }
    if (!window.ethereum) {
      setNote("No wallet in this browser. Leave the contract address empty to use the demo.");
      return true;
    }
    try {
      var accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
      await window.ethereum.request({
        method: "eth_sendTransaction",
        params: [
          {
            from: accounts[0],
            to: contract,
            data: SELECTORS[name] + data,
            value: valueWei ? "0x" + BigInt(valueWei).toString(16) : "0x0",
          },
        ],
      });
      setNote("Sent from " + accounts[0] + ".");
      return true;
    } catch (err) {
      setNote(err && err.message ? String(err.message) : "The wallet did not send that.");
      return true;
    }
  }
  function button(act, label, ghost) {
    return (
      '<button type="button" data-act="' +
      act +
      '"' +
      (ghost ? ' class="ghost"' : "") +
      ">" +
      label +
      "</button>"
    );
  }
  function input(id, label, value, mode) {
    return (
      '<label for="' +
      id +
      '">' +
      label +
      '</label><input id="' +
      id +
      '" value="' +
      esc(value == null ? "" : value) +
      '"' +
      (mode ? ' inputmode="' + mode + '"' : "") +
      " />"
    );
  }
  function lines(items, empty) {
    if (!items || !items.length) return "<li>" + esc(empty) + "</li>";
    return items
      .map(function (line) {
        return "<li>" + esc(line) + "</li>";
      })
      .join("");
  }
  function shell(inner) {
    root.innerHTML =
      '<div class="wrap"><p class="kicker">QUSDC payments</p><h1>Ask to be paid in QUSDC</h1><p class="lead">Create a payment request. The payer settles it once, in QUSDC. QUSDC uses 6 decimals. A token that takes a fee on transfer is refused.</p>' +
      inner +
      '<section class="card"><h2>On QIE</h2><p class="note">Deploy QusdcPayments with the QUSDC token and paste its address. Amounts here are whole QUSDC, and the page sends them as 6-decimal units.</p>' +
      (state.note ? '<p class="status">' + esc(state.note) + "</p>" : "") +
      input("contract", "Contract address", state.contract || "", "") +
      "</section></div>";
  }

  function view() {
    var rows = state.rows.map(function (row) {
      return row.ref + " · " + row.amount + " QUSDC · " + (row.paid ? "paid" : "unpaid");
    });
    return (
      '<section class="card"><p class="label">Demo QUSDC balance</p><p class="stat">' +
      esc(state.balance) +
      '</p><p class="note">6 decimals on QIE. This demo counts whole tokens.</p></section>' +
      '<section class="card">' +
      input("ref", "Request reference", state.ref) +
      input("amount", "Amount in QUSDC", state.amount, "decimal") +
      '<div class="row">' +
      button("requestPayment", "Request payment") +
      button("pay", "Pay", true) +
      "</div></section>" +
      '<section class="card"><h2>Requests</h2><ul class="log">' +
      lines(rows, "No requests yet.") +
      "</ul></section>"
    );
  }
  function render() {
    shell(view());
  }
  function payload(name) {
    var ref = field("ref");
    if (!ref) return null;
    if (name === "requestPayment") {
      var amount = num("amount");
      if (!amount || amount <= 0) return null;
      return b32(ref) + u256(qusdc(amount).toString());
    }
    if (name === "pay") return b32(ref);
    return null;
  }
  function valueOf() {
    return 0;
  }
  function demo(name) {
    var ref = field("ref");
    var amount = num("amount");
    if (!ref) {
      setNote("Give the request a reference.");
      return;
    }
    var row = state.rows.filter(function (item) {
      return item.ref === ref;
    })[0];
    if (name === "requestPayment") {
      if (!amount || amount <= 0) {
        setNote("Set an amount in whole QUSDC.");
        return;
      }
      if (row) {
        setNote("That reference is already a request.");
        return;
      }
      state.rows.unshift({ ref: ref, amount: amount, paid: false });
      state.ref = ref;
      setNote("");
      return;
    }
    if (!row) {
      setNote("No request with that reference.");
      return;
    }
    if (row.paid) {
      setNote("Already paid.");
      return;
    }
    if (state.balance < row.amount) {
      setNote("Not enough QUSDC in this demo.");
      return;
    }
    state.balance -= row.amount;
    row.paid = true;
    setNote("Paid " + row.amount + " QUSDC.");
  }

  var LOCAL = [];
  root.addEventListener("click", function (e) {
    var btn = e.target && e.target.closest ? e.target.closest("[data-act]") : null;
    if (!btn || !root.contains(btn)) return;
    var name = btn.getAttribute("data-act");
    state.contract = field("contract") || state.contract || "";
    if (LOCAL.indexOf(name) >= 0) {
      demo(name);
      save();
      render();
      return;
    }
    void chain(name, payload(name), valueOf(name)).then(function (handled) {
      if (!handled) demo(name);
      save();
      render();
    });
  });
  render();
})();
