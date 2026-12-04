(function () {
  var PICKUP = [
    "Photograph the paperwork or app screen: rental agreement number, pickup time, and any existing-damage diagram.",
    "One photo with the number plate and the VIN (often visible at the base of the windscreen) in frame.",
    "Slow video walk-around of the whole car. Say the date, time and plate out loud at the start.",
    "Every panel in turn: front bumper, bonnet/hood, windscreen, roof, left side (doors and rear wing), boot/trunk, rear bumper, right side.",
    "All four wheels and tyres, close up. Wheel scuffs have been billed in reported cases.",
    "Windscreen and other glass, close up, for chips or cracks.",
    "Lower edges: sills and the bottom of the bumpers (crouch down).",
    "Interior: seats, trim, dashboard, boot floor.",
    "Odometer, fuel or charge level, and any warning lights.",
    "Every existing mark: a close-up with your hand or a coin for scale, plus a wider shot showing where it is on the car.",
    "Ask staff to record each mark on the check-out form. Photograph the form, or ask for it by email.",
    "If the car passes a scanning gate on the way out, note the place and time and ask whether you can have a copy of the pickup scan.",
    "Back the photos up straight away. Keep the original files; cropping or editing can strip the date and time data."
  ];
  var RETURN = [
    "Take the same photo set, in the same order, in a well-lit spot if you can.",
    "A photo of the car in the return bay with the plate and the branch signage in frame.",
    "Odometer and fuel or charge level.",
    "Slow video walk-around. Say the date, time and plate out loud.",
    "Ask a staff member to inspect with you. Ask for the closing receipt or confirmation email before you leave.",
    "Scanning lot: ask for the scan report, or its status, before you leave. Film the gate and any screen or report. Note the staff member's name and the time.",
    "Key drop or out-of-hours return: film the car, then film the key going into the drop box, with the time visible.",
    "Keep any receipt that shows the time and place (fuel, parking, toll).",
    "Over the next few days, check your email and the company's app. Screenshot any damage notice with its date and time.",
    "Keep every photo, video and message until the matter is fully closed."
  ];
  var KEY = "rdd.v1";
  var state = { pick: {}, ret: {}, form: {} };
  try { var s = JSON.parse(localStorage.getItem(KEY) || "null"); if (s) state = s; } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function $(id) { return document.getElementById(id); }

  function renderList(ulId, items, bucket, countId) {
    var ul = $(ulId); ul.innerHTML = "";
    items.forEach(function (t, i) {
      var li = document.createElement("li");
      var lab = document.createElement("label"); lab.className = "chk";
      var cb = document.createElement("input"); cb.type = "checkbox"; cb.checked = !!state[bucket][i];
      cb.addEventListener("change", function () { state[bucket][i] = cb.checked; save(); count(); });
      var sp = document.createElement("span"); sp.textContent = t;
      lab.appendChild(cb); lab.appendChild(sp); li.appendChild(lab); ul.appendChild(li);
    });
    function count() { var n = items.filter(function (_, i) { return state[bucket][i]; }).length; $(countId).textContent = n + " of " + items.length + " done"; }
    count();
  }
  renderList("pickList", PICKUP, "pick", "pickCount");
  renderList("retList", RETURN, "ret", "retCount");
  $("resetLists").addEventListener("click", function () { state.pick = {}; state.ret = {}; save(); renderList("pickList", PICKUP, "pick", "pickCount"); renderList("retList", RETURN, "ret", "retCount"); });
  $("printLists").addEventListener("click", function () { document.body.className = "print-lists"; window.print(); setTimeout(function () { document.body.className = ""; }, 500); });

  /* intake form */
  var FIELDS = ["name","contact","company","country","agreement","plate","vin","pickup","ret","billDate","amount","currency","claimed","stance","paid","paidDate","replyDays"];
  var EVS = ["pickupPhotos","returnPhotos","receipt","staffSaid","scanner"];
  FIELDS.forEach(function (f) { var el = $("f_" + f); if (state.form[f] != null) el.value = state.form[f]; el.addEventListener("input", onForm); el.addEventListener("change", onForm); });
  EVS.forEach(function (f) { var el = $("e_" + f); el.checked = !!(state.form.ev && state.form.ev[f]); el.addEventListener("change", onForm); });
  function read() {
    var d = { ev: {} };
    FIELDS.forEach(function (f) { d[f] = $("f_" + f).value; });
    EVS.forEach(function (f) { d.ev[f] = $("e_" + f).checked; });
    return d;
  }
  function today() { var n = new Date(); return n.getFullYear() + "-" + String(n.getMonth() + 1).padStart(2, "0") + "-" + String(n.getDate()).padStart(2, "0"); }
  function onForm() {
    var d = read(); state.form = d; save();
    $("paidDateWrap").style.display = d.paid === "yes" ? "" : "none";
    $("letter").value = RDD.buildLetter(d);
    var ul = $("checks"); ul.innerHTML = "";
    RDD.checks(d, today()).forEach(function (t) { var li = document.createElement("li"); li.textContent = t; ul.appendChild(li); });
    clock();
  }
  $("copyLetter").addEventListener("click", function () {
    var t = $("letter"); t.select();
    var done = function () { $("copyMsg").textContent = "Copied. Paste it into your email."; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t.value).then(done, function () { document.execCommand("copy"); done(); });
    else { document.execCommand("copy"); done(); }
  });
  $("dlLetter").addEventListener("click", function () {
    var blob = new Blob([$("letter").value], { type: "text/plain" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "rental-damage-evidence-request.txt"; a.click();
  });
  $("printLetter").addEventListener("click", function () { $("printCopy").textContent = $("letter").value; document.body.className = "print-letter"; window.print(); setTimeout(function () { document.body.className = ""; }, 500); });
  $("clearAll").addEventListener("click", function () { if (confirm("Clear everything saved on this device?")) { try { localStorage.removeItem(KEY); } catch (e) {} location.reload(); } });

  /* card clock: shows elapsed days only; time limits are the issuer's */
  function daysSince(iso) {
    if (!iso) return null;
    var a = Date.parse(iso + "T00:00:00Z"), b = Date.parse(today() + "T00:00:00Z");
    var n = Math.round((b - a) / 86400000);
    return n >= 0 ? n : null;
  }
  function clock() {
    var t = daysSince($("c_tx").value), s = daysSince($("c_st").value);
    var out = $("clockOut"); out.innerHTML = "";
    function add(txt, cls) { var p = document.createElement("p"); p.textContent = txt; if (cls) p.className = cls; out.appendChild(p); }
    if (t == null && s == null) { add("Enter the date the charge appeared on your card (and your statement date if you know it) to see how many days have passed."); return; }
    if (t != null) add(t + " day" + (t === 1 ? "" : "s") + " since the card transaction.");
    if (s != null) add(s + " day" + (s === 1 ? "" : "s") + " since the statement that showed it.");
    var n = t != null ? t : s;
    if (n <= 45) add("Card issuers set their own time limits, and the shortest range quoted by an official source below is 45 days. Ring your card issuer today and ask what your limit is and which date it counts from.", "warn");
    else if (n <= 120) add("You are past 45 days, the shortest limit quoted by an official source below. Some issuers' limits may already have passed and others not. Ring your card issuer today and ask what your limit is and which date it counts from.", "warn");
    else add("You are past 120 days, the longest limit quoted by an official source below. Ask your card issuer anyway: their rules, and the date they count from, may differ. A complaints scheme may still be open to you.", "warn");
    add("This is a day count, not advice on your deadline.", "small");
  }
  ["c_tx","c_st"].forEach(function (id) { $(id).addEventListener("input", clock); $(id).addEventListener("change", clock); });
  onForm();
})();
