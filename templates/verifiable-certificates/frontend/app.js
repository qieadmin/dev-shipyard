(function () {
  var KEY = "devstation-verifiable-certificates";
  var SELECTORS = { issue: "0x39b21937", revoke: "0x20c5429b" };
  var root = document.getElementById("app");
  if (!root) return;
  var state = load();

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return {
      recipient: "",
      title: "",
      certId: "1",
      next: 1,
      rows: [],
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
      '<div class="wrap"><p class="kicker">Verifiable certificates</p><h1>Certificates anyone can check</h1><p class="lead">Issue a certificate to a graduate, share the id, and anyone can see whether it is still valid.</p>' +
      inner +
      '<section class="card"><h2>On QIE</h2><p class="note">Deploy Certificates and paste its address. The issuer is the account that deploys it.</p>' +
      (state.note ? '<p class="status">' + esc(state.note) + "</p>" : "") +
      input("contract", "Contract address", state.contract || "", "") +
      "</section></div>";
  }

  function view() {
    var rows = state.rows.map(function (row) {
      return (
        row.id + ". " + row.title + " — " + row.recipient + (row.valid ? " · valid" : " · revoked")
      );
    });
    return (
      '<section class="card"><p class="stat">' +
      esc(state.rows.length) +
      '</p><p class="label">certificates in this demo</p></section>' +
      '<section class="card">' +
      input("recipient", "Recipient", state.recipient) +
      input("title", "Course or title", state.title) +
      input("certId", "Certificate id", state.certId, "numeric") +
      '<div class="row">' +
      button("issue", "Issue") +
      button("revoke", "Revoke", true) +
      "</div></section>" +
      '<section class="card"><h2>Register</h2><ul class="log">' +
      lines(rows, "Nothing issued yet.") +
      "</ul></section>"
    );
  }
  function render() {
    shell(view());
  }
  function payload(name) {
    if (name === "issue") {
      var who = addr(field("recipient"));
      var title = field("title");
      if (!who || !title) return null;
      return who + b32(title);
    }
    if (name === "revoke") return u256(num("certId") || 0);
    return null;
  }
  function valueOf() {
    return 0;
  }
  function demo(name) {
    if (name === "issue") {
      var title = field("title");
      var recipient = field("recipient");
      if (!title || !recipient) {
        setNote("Add a recipient and a title.");
        return;
      }
      state.rows.unshift({ id: state.next, title: title, recipient: recipient, valid: true });
      state.certId = String(state.next);
      state.next += 1;
      state.title = title;
      state.recipient = recipient;
      setNote("Issued. Share the id so someone else can verify it.");
      return;
    }
    var id = Number(field("certId"));
    var row = state.rows.filter(function (item) {
      return item.id === id;
    })[0];
    if (!row) {
      setNote("That certificate is not in this demo.");
      return;
    }
    if (!row.valid) {
      setNote("Already revoked.");
      return;
    }
    row.valid = false;
    setNote("Revoked. Verify now reports it as not valid.");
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
