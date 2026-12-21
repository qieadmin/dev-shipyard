(function () {
  var KEY = "devstation-community-voting";
  var SELECTORS = { propose: "0x39dc9c07", vote: "0xc9d27afe", close: "0x0aebeb4e" };
  var root = document.getElementById("app");
  if (!root) return;
  var state = load();

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return {
      title: "",
      seconds: "86400",
      yes: 0,
      no: 0,
      voted: false,
      choice: "",
      closed: false,
      opened: false,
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
      '<div class="wrap"><p class="kicker">Community voting</p><h1>One member, one vote</h1><p class="lead">Open a proposal, let each member vote once, and close it after the deadline. The yes and no counts stay public.</p>' +
      inner +
      '<section class="card"><h2>On QIE</h2><p class="note">Deploy CommunityVote and paste its address. The deadline is a number of seconds from now.</p>' +
      (state.note ? '<p class="status">' + esc(state.note) + "</p>" : "") +
      input("contract", "Contract address", state.contract || "", "") +
      "</section></div>";
  }

  function view() {
    var tally = state.opened
      ? state.yes + " yes · " + state.no + " no" + (state.closed ? " · closed" : " · open")
      : "No proposal in this demo.";
    return (
      '<section class="card"><p class="stat">' +
      esc(state.opened ? state.title : "—") +
      '</p><p class="note">' +
      esc(tally) +
      "</p></section>" +
      '<section class="card">' +
      input("title", "Proposal", state.title) +
      input("seconds", "Seconds until the deadline", state.seconds, "numeric") +
      '<div class="row">' +
      button("propose", "Open proposal") +
      button("yes", "Vote yes") +
      button("no", "Vote no", true) +
      button("close", "Close", true) +
      "</div></section>" +
      '<section class="card"><h2>Activity</h2><ul class="log">' +
      lines(state.log, "No votes yet.") +
      "</ul></section>"
    );
  }
  function render() {
    shell(view());
  }
  function payload(name) {
    if (name === "propose") {
      var title = field("title");
      var seconds = num("seconds");
      if (!title || !seconds || seconds <= 0) return null;
      return b32(title) + u256(seconds);
    }
    if (name === "yes" || name === "no") return u256(1) + u256(name === "yes" ? 1 : 0);
    if (name === "close") return u256(1);
    return null;
  }
  function valueOf() {
    return 0;
  }
  function demo(name) {
    if (name === "propose") {
      var title = field("title");
      if (!title) {
        setNote("Name the proposal.");
        return;
      }
      state.title = title;
      state.seconds = String(num("seconds") || 86400);
      state.yes = 0;
      state.no = 0;
      state.voted = false;
      state.choice = "";
      state.closed = false;
      state.opened = true;
      log("Opened: " + title);
      setNote("");
      return;
    }
    if (!state.opened) {
      setNote("Open a proposal first.");
      return;
    }
    if (state.closed) {
      setNote("Voting is closed.");
      return;
    }
    if (name === "close") {
      state.closed = true;
      log("Closed. Yes " + state.yes + ", no " + state.no);
      setNote("");
      return;
    }
    if (state.voted) {
      setNote("You already voted in this demo.");
      return;
    }
    state.voted = true;
    if (name === "yes") {
      state.yes += 1;
      state.choice = "yes";
    } else {
      state.no += 1;
      state.choice = "no";
    }
    log("Voted " + state.choice);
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
