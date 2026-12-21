(function () {
  var KEY = "devstation-event-tickets";
  var SELECTORS = { create: "0xa457ddde", buy: "0xd96a094a", checkIn: "0xe95a644f" };
  var root = document.getElementById("app");
  if (!root) return;
  var state = load();

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return {
      name: "",
      price: "0",
      supply: "8",
      gathering: "1",
      ticket: "1",
      sold: 0,
      left: 8,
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
      '<div class="wrap"><p class="kicker">Event tickets</p><h1>Tickets for your gathering</h1><p class="lead">Name the gathering yourself. This sample does not use a real date or a real venue. Guests take a ticket, and the organiser checks it in once.</p>' +
      inner +
      '<section class="card"><h2>On QIE</h2><p class="note">Deploy EventTickets and paste its address. Price is a whole number of QIE. With no address, tickets stay in this demo.</p>' +
      (state.note ? '<p class="status">' + esc(state.note) + "</p>" : "") +
      input("contract", "Contract address", state.contract || "", "") +
      "</section></div>";
  }

  function view() {
    return (
      '<section class="card"><p class="note">No date and no venue are filled in. You name the gathering.</p><p class="stat">' +
      esc(state.sold) +
      ' sold</p><p class="label">' +
      esc(state.left) +
      " still available in this demo</p></section>" +
      '<section class="card">' +
      input("name", "Gathering name", state.name) +
      input("supply", "How many tickets", state.supply, "numeric") +
      input("price", "Price in QIE", state.price, "numeric") +
      input("gathering", "Gathering id", state.gathering, "numeric") +
      input("ticket", "Ticket id to check in", state.ticket, "numeric") +
      '<div class="row">' +
      button("create", "Create gathering") +
      button("buy", "Buy a ticket") +
      button("checkIn", "Check in", true) +
      "</div></section>" +
      '<section class="card"><h2>Activity</h2><ul class="log">' +
      lines(state.log, "No tickets yet.") +
      "</ul></section>"
    );
  }
  function render() {
    shell(view());
  }
  function payload(name) {
    if (name === "create") {
      var label = field("name");
      var supply = num("supply");
      var price = num("price");
      if (!label || !supply || supply <= 0 || price < 0) return null;
      return b32(label) + u256(supply) + u256(price);
    }
    if (name === "buy") return u256(num("gathering") || 0);
    if (name === "checkIn") return u256(num("ticket") || 0);
    return null;
  }
  function valueOf(name) {
    if (name !== "buy") return 0;
    return wei(num("price") || 0).toString();
  }
  function demo(name) {
    if (name === "create") {
      var label = field("name");
      var supply = num("supply");
      if (!label) {
        setNote("Name this gathering. Do not borrow a real venue or date.");
        return;
      }
      if (!supply || supply <= 0) {
        setNote("Set how many tickets exist.");
        return;
      }
      state.name = label;
      state.supply = String(supply);
      state.price = String(num("price") || 0);
      state.sold = 0;
      state.left = supply;
      log("Gathering ready: " + label);
      setNote("");
      return;
    }
    if (!state.name) {
      setNote("Create a gathering before selling tickets.");
      return;
    }
    if (name === "buy") {
      if (state.left <= 0) {
        setNote("Sold out.");
        return;
      }
      state.sold += 1;
      state.left -= 1;
      state.ticket = String(state.sold);
      log("Ticket " + state.sold + " for " + state.name);
      setNote("");
      return;
    }
    if (state.sold <= 0) {
      setNote("There is no ticket to check in.");
      return;
    }
    log("Checked in ticket " + (field("ticket") || state.ticket));
    setNote("Checked in once. A second check does nothing in the contract.");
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
