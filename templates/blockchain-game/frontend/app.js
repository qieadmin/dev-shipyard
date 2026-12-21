(function () {
  var KEY = "devstation-blockchain-game";
  var SELECTORS = { join: "0xb688a363", play: "0x93e84cd9", transferAsset: "0xbb23ab23" };
  var root = document.getElementById("app");
  if (!root) return;
  var state = load();

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return {
      joined: false,
      score: 0,
      assets: 0,
      last: 0,
      friend: "",
      amount: "1",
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
      '<div class="wrap"><p class="kicker">Blockchain game</p><h1>Play, score, keep the asset</h1><p class="lead">Join, play for points, and keep the assets you earn. Passing an asset to another player does not give them your score.</p>' +
      inner +
      '<section class="card"><h2>On QIE</h2><p class="note">Deploy ChainGame and paste its address. A play waits 60 seconds in the contract. This demo uses the same wait.</p>' +
      (state.note ? '<p class="status">' + esc(state.note) + "</p>" : "") +
      input("contract", "Contract address", state.contract || "", "") +
      "</section></div>";
  }

  function view() {
    return (
      '<section class="card"><p class="stat">' +
      esc(state.score) +
      ' pts</p><p class="note">' +
      esc(state.assets) +
      " assets" +
      (state.joined ? "" : " · not joined") +
      "</p></section>" +
      '<section class="card"><div class="row">' +
      button("join", "Join") +
      button("play", "Play") +
      "</div>" +
      input("friend", "Send assets to", state.friend) +
      input("amount", "How many", state.amount, "numeric") +
      '<div class="row">' +
      button("transferAsset", "Transfer asset", true) +
      "</div></section>" +
      '<section class="card"><h2>Activity</h2><ul class="log">' +
      lines(state.log, "Press join to start.") +
      "</ul></section>"
    );
  }
  function render() {
    shell(view());
  }
  function payload(name) {
    if (name === "join" || name === "play") return "";
    if (name === "transferAsset") {
      var who = addr(field("friend"));
      var amount = num("amount");
      if (!who || !amount || amount <= 0) return null;
      return who + u256(amount);
    }
    return null;
  }
  function valueOf() {
    return 0;
  }
  function demo(name) {
    if (name === "join") {
      if (state.joined) {
        setNote("Already joined.");
        return;
      }
      state.joined = true;
      state.assets = 1;
      log("Joined with 1 asset");
      setNote("");
      return;
    }
    if (!state.joined) {
      setNote("Join first.");
      return;
    }
    if (name === "play") {
      var now = Date.now();
      if (state.last && now - state.last < 60000) {
        setNote(
          "Wait " + Math.ceil((60000 - (now - state.last)) / 1000) + "s before the next play.",
        );
        return;
      }
      state.last = now;
      state.score += 10;
      if (state.score % 30 === 0) state.assets += 1;
      log("Played. Score " + state.score);
      setNote("");
      return;
    }
    var amount = num("amount");
    var friend = field("friend");
    if (!friend || !amount || amount <= 0) {
      setNote("Name a player and how many assets to send.");
      return;
    }
    if (state.assets < amount) {
      setNote("Not enough assets.");
      return;
    }
    state.assets -= amount;
    state.friend = friend;
    log("Sent " + amount + " to " + friend);
    setNote("Score stays with you.");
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
