(function () {
  var KEY = "devstation-verified-marketplace";
  var SELECTORS = { list: "0x0325884d", buy: "0xd96a094a", release: "0x37bdc99b" };
  var root = document.getElementById("app");
  if (!root) return;
  var state = load();

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return {
      hold: false,
      item: "",
      price: "1",
      listing: "1",
      rows: [],
      next: 1,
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
      '<div class="wrap"><p class="kicker">Verified marketplace</p><h1>Trade with a QIE ID</h1><p class="lead">Listing and buying both require a QIE ID. QIE ID is an ERC-721 of .qie names, so holding at least one is the badge. Payment sits in the contract until the buyer releases it.</p>' +
      inner +
      '<section class="card"><h2>On QIE</h2><p class="note">Deploy VerifiedMarket with the QIE ID contract as its registry. On this demo, turn the QIE ID badge on to list and buy. Price is a whole number of QIE.</p>' +
      (state.note ? '<p class="status">' + esc(state.note) + "</p>" : "") +
      input("contract", "Contract address", state.contract || "", "") +
      "</section></div>";
  }

  function view() {
    var badge = state.hold
      ? '<span class="badge on">QIE ID · holding a .qie name</span>'
      : '<span class="badge">QIE ID required</span>';
    var rows = state.rows.map(function (row) {
      return row.id + ". " + row.item + " · " + row.price + " QIE · " + row.state;
    });
    return (
      '<section class="card"><div class="row">' +
      badge +
      button("toggle", state.hold ? "Clear QIE ID" : "Hold a QIE ID", true) +
      '</div><p class="note">The contract checks balanceOf on the QIE ID registry. This switch is the demo stand-in.</p></section>' +
      '<section class="card">' +
      input("item", "Item", state.item) +
      input("price", "Price in QIE", state.price, "numeric") +
      input("listing", "Listing id", state.listing, "numeric") +
      '<div class="row">' +
      button("list", "List") +
      button("buy", "Buy") +
      button("release", "Release payment", true) +
      "</div></section>" +
      '<section class="card"><h2>Listings</h2><ul class="log">' +
      lines(rows, "Nothing listed.") +
      "</ul></section>"
    );
  }
  function render() {
    shell(view());
  }
  function gated() {
    if (state.hold) return true;
    setNote("A QIE ID is required. Hold a .qie name, then try again.");
    return false;
  }
  function payload(name) {
    if (name === "list") {
      var item = field("item");
      var price = num("price");
      if (!item || !price || price <= 0) return null;
      return b32(item) + u256(price);
    }
    var id = num("listing");
    if (!id) return null;
    return u256(id);
  }
  function valueOf(name) {
    return name === "buy" ? wei(num("price") || 0).toString() : 0;
  }
  function demo(name) {
    if (name === "toggle") {
      state.hold = !state.hold;
      setNote(state.hold ? "QIE ID badge on." : "QIE ID badge off.");
      return;
    }
    if (!gated()) return;
    if (name === "list") {
      var item = field("item");
      var price = num("price");
      if (!item || !price || price <= 0) {
        setNote("Name the item and set a price.");
        return;
      }
      state.rows.unshift({ id: state.next, item: item, price: price, state: "listed" });
      state.listing = String(state.next);
      state.next += 1;
      setNote("");
      return;
    }
    var id = Number(field("listing"));
    var row = state.rows.filter(function (item) {
      return item.id === id;
    })[0];
    if (!row) {
      setNote("That listing is not in this demo.");
      return;
    }
    if (name === "buy") {
      if (row.state !== "listed") {
        setNote("That listing is not open.");
        return;
      }
      row.state = "paid, held in escrow";
      setNote("Paid. The buyer can release it to the seller.");
      return;
    }
    if (row.state.indexOf("paid") !== 0) {
      setNote("Nothing is held for that listing.");
      return;
    }
    row.state = "released";
    setNote("Released to the seller.");
  }

  var LOCAL = ["toggle"];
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
