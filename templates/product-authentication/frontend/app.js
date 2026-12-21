(function () {
  var KEY = "devstation-product-authentication";
  var SELECTORS = { register: "0xe1fa8e84", transfer: "0x79ce9fac", record: "0xcda1c3b9" };
  var root = document.getElementById("app");
  if (!root) return;
  var state = load();

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return {
      code: "",
      holder: "",
      noteText: "",
      brand: "",
      current: "",
      updates: 0,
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
      '<div class="wrap"><p class="kicker">Product authentication</p><h1>Check a product is genuine</h1><p class="lead">A brand registers a product code. The holder can pass it on, and anyone can read who holds it and how the record grew.</p>' +
      inner +
      '<section class="card"><h2>On QIE</h2><p class="note">Deploy ProductAuth and paste its address. The product code is stored as a short text value.</p>' +
      (state.note ? '<p class="status">' + esc(state.note) + "</p>" : "") +
      input("contract", "Contract address", state.contract || "", "") +
      "</section></div>";
  }

  function view() {
    var summary = state.brand
      ? state.code + " · holder " + state.current + " · " + state.updates + " updates"
      : "No product in this demo yet.";
    return (
      '<section class="card"><p class="note">' +
      esc(summary) +
      "</p></section>" +
      '<section class="card">' +
      input("code", "Product code", state.code) +
      input("holder", "New holder", state.holder) +
      input("noteText", "History note", state.noteText) +
      '<div class="row">' +
      button("register", "Register") +
      button("transfer", "Transfer") +
      button("record", "Add note", true) +
      "</div></section>" +
      '<section class="card"><h2>History</h2><ul class="log">' +
      lines(state.log, "No history yet.") +
      "</ul></section>"
    );
  }
  function render() {
    shell(view());
  }
  function payload(name) {
    var code = field("code");
    if (!code) return null;
    if (name === "register") return b32(code);
    if (name === "transfer") {
      var who = addr(field("holder"));
      return who ? b32(code) + who : null;
    }
    if (name === "record") {
      var text = field("noteText");
      return text ? b32(code) + b32(text) : null;
    }
    return null;
  }
  function valueOf() {
    return 0;
  }
  function demo(name) {
    var code = field("code");
    if (!code) {
      setNote("Enter a product code.");
      return;
    }
    if (name === "register") {
      state.code = code;
      state.brand = "this browser";
      state.current = "brand";
      state.updates = 1;
      log("Registered " + code);
      setNote("Genuine. The brand holds it.");
      return;
    }
    if (!state.brand || state.code !== code) {
      setNote("Register that code first.");
      return;
    }
    if (name === "transfer") {
      var holder = field("holder");
      if (!holder) {
        setNote("Name the new holder.");
        return;
      }
      log("Transferred " + code + " to " + holder);
      state.current = holder;
      state.holder = holder;
      state.updates += 1;
      setNote("");
      return;
    }
    var text = field("noteText");
    if (!text) {
      setNote("Write a note.");
      return;
    }
    log(text);
    state.updates += 1;
    setNote("");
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
