(function () {
  var KEY = "devstation-escrow";
  var SELECTORS = { open: "0xb95460f8", confirm: "0xba0179b5", refund: "0x278ecde1" };
  var root = document.getElementById("app");
  if (!root) return;
  var state = load();

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return {
      seller: "",
      amount: "1",
      deal: "1",
      buyerOk: false,
      sellerOk: false,
      funded: false,
      log: [],
      note: "",
      contract: "",
    };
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
      '<div class="wrap"><p class="kicker">Escrow</p><h1>Hold the payment until both agree</h1><p class="lead">The buyer locks a payment. It goes to the seller only after both sides confirm. Before the seller confirms, the buyer can take it back.</p>' +
      inner +
      '<section class="card"><h2>On QIE</h2><p class="note">Deploy Escrow and paste its address. The amount is a whole number of QIE, sent with the open action.</p>' +
      (state.note ? '<p class="status">' + esc(state.note) + "</p>" : "") +
      input("contract", "Contract address", state.contract || "", "") +
      "</section></div>";
  }

  function view() {
    var flags = state.funded
      ? (state.buyerOk ? "buyer confirmed" : "buyer waiting") +
        " · " +
        (state.sellerOk ? "seller confirmed" : "seller waiting")
      : "No payment locked in this demo.";
    return (
      '<section class="card"><p class="stat">' +
      esc(state.funded ? state.amount + " QIE" : "0") +
      '</p><p class="note">' +
      esc(flags) +
      "</p></section>" +
      '<section class="card">' +
      input("seller", "Seller address or name", state.seller) +
      input("amount", "Amount in QIE", state.amount, "numeric") +
      input("deal", "Deal id", state.deal, "numeric") +
      '<div class="row">' +
      button("open", "Lock payment") +
      button("confirm", "Confirm") +
      button("refund", "Refund buyer", true) +
      "</div></section>" +
      '<section class="card"><h2>Activity</h2><ul class="log">' +
      lines(state.log, "No deals yet.") +
      "</ul></section>"
    );
  }
  function render() {
    shell(view());
  }
  function payload(name) {
    if (name === "open") {
      var who = addr(field("seller"));
      return who || null;
    }
    var id = num("deal");
    return id ? u256(id) : null;
  }
  function valueOf(name) {
    return name === "open" ? wei(num("amount") || 0).toString() : 0;
  }
  function demo(name) {
    if (name === "open") {
      var seller = field("seller");
      var amount = num("amount");
      if (!seller || !amount || amount <= 0) {
        setNote("Name a seller and an amount.");
        return;
      }
      state.seller = seller;
      state.amount = String(amount);
      state.funded = true;
      state.buyerOk = false;
      state.sellerOk = false;
      log("Locked " + amount + " QIE for " + seller);
      setNote("");
      return;
    }
    if (!state.funded) {
      setNote("Lock a payment first.");
      return;
    }
    if (name === "refund") {
      if (state.sellerOk) {
        setNote("The seller already confirmed, so the buyer cannot take it back alone.");
        return;
      }
      state.funded = false;
      log("Refunded the buyer");
      setNote("");
      return;
    }
    if (!state.buyerOk) state.buyerOk = true;
    else if (!state.sellerOk) state.sellerOk = true;
    if (state.buyerOk && state.sellerOk) {
      state.funded = false;
      log("Both confirmed. Paid " + state.seller);
      setNote("Released.");
    } else {
      log(state.buyerOk && !state.sellerOk ? "Buyer confirmed" : "Seller confirmed");
      setNote("Waiting for the other side.");
    }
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
