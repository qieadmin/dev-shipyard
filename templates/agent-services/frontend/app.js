(function () {
  var KEY = "devstation-agent-services";
  var SELECTORS = { post: "0xa74a1831", accept: "0x19b05f49", complete: "0x971d852f" };
  var root = document.getElementById("app");
  if (!root) return;
  var state = load();

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return { brief: "", amount: "1", job: "1", rows: [], next: 1, log: [], note: "", contract: "" };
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
      '<div class="wrap"><p class="kicker">AI-agent services</p><h1>Post work for an agent</h1><p class="lead">OctopusWork-compatible jobs. A client posts paid work, an agent accepts it, and the client confirms before the payment moves. A reviewer can read the job id, client, agent, amount and status.</p>' +
      inner +
      '<section class="card"><h2>On QIE</h2><p class="note">Deploy AgentServices and paste its address. The amount locked with Post is a whole number of QIE. Status is Open, Accepted, Completed or Cancelled.</p>' +
      (state.note ? '<p class="status">' + esc(state.note) + "</p>" : "") +
      input("contract", "Contract address", state.contract || "", "") +
      "</section></div>";
  }

  function view() {
    var rows = state.rows.map(function (row) {
      return row.id + ". " + row.brief + " · " + row.amount + " QIE · " + row.status;
    });
    return (
      '<section class="card"><p class="note">Fields an OctopusWork reviewer reads: job id, client, agent, amount, status.</p></section>' +
      '<section class="card">' +
      input("brief", "Brief", state.brief) +
      input("amount", "Amount in QIE", state.amount, "numeric") +
      input("job", "Job id", state.job, "numeric") +
      '<div class="row">' +
      button("post", "Post job") +
      button("accept", "Accept") +
      button("complete", "Confirm and pay", true) +
      "</div></section>" +
      '<section class="card"><h2>Jobs</h2><ul class="log">' +
      lines(rows, "No jobs yet.") +
      "</ul></section>"
    );
  }
  function render() {
    shell(view());
  }
  function payload(name) {
    if (name === "post") {
      var brief = field("brief");
      return brief ? b32(brief) : null;
    }
    var id = num("job");
    return id ? u256(id) : null;
  }
  function valueOf(name) {
    return name === "post" ? wei(num("amount") || 0).toString() : 0;
  }
  function find() {
    var id = Number(field("job"));
    return state.rows.filter(function (row) {
      return row.id === id;
    })[0];
  }
  function demo(name) {
    if (name === "post") {
      var brief = field("brief");
      var amount = num("amount");
      if (!brief || !amount || amount <= 0) {
        setNote("Write a brief and an amount.");
        return;
      }
      state.rows.unshift({ id: state.next, brief: brief, amount: amount, status: "Open" });
      state.job = String(state.next);
      state.next += 1;
      setNote("Open. An agent can accept it.");
      return;
    }
    var row = find();
    if (!row) {
      setNote("That job is not in this demo.");
      return;
    }
    if (name === "accept") {
      if (row.status !== "Open") {
        setNote("Only an open job can be accepted.");
        return;
      }
      row.status = "Accepted";
      setNote("Accepted. The client confirms to pay the agent.");
      return;
    }
    if (row.status !== "Accepted") {
      setNote("Accept the job before the client confirms.");
      return;
    }
    row.status = "Completed";
    setNote("Completed. Payment released to the agent.");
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
