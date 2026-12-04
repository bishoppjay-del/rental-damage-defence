/* Rental Damage Defence - letter generator. Pure function, runs in the browser (and in node for QA). Nothing is uploaded. */
(function (root) {
  var MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  function fmtDate(iso) {
    if (!iso) return "";
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    if (!m) return iso;
    return parseInt(m[3], 10) + " " + MONTHS[parseInt(m[2], 10) - 1] + " " + m[1];
  }
  function ph(v, label) { v = (v || "").trim(); return v ? v : "[" + label + "]"; }
  function money(cur, amt) {
    amt = (amt || "").toString().trim();
    if (!amt) return "[amount]";
    return (cur ? cur + " " : "") + amt;
  }
  /* Evidence lines. Each has a unique marker so QA can prove a line appears only if the box was ticked. */
  var EVIDENCE = {
    pickupPhotos: "I took photos or video of the vehicle at pickup, before driving away.",
    returnPhotos: "I took photos or video of the vehicle when I returned it.",
    receipt: "I was given a return receipt or closing confirmation that did not record any damage.",
    staffSaid: "A member of your staff told me at return that the vehicle looked fine.",
    scanner: "The vehicle was driven through an automated scanning gate when I returned it."
  };
  var REQUESTS = [
    "All images taken by any scanning system or staff member at pickup and at return, in their original full-resolution form with date and time stamps, and the images used to decide that damage occurred during my hire.",
    "The inspection or damage report for this charge, including who reviewed it, when, and what the pre-hire condition record of the vehicle shows for the same area.",
    "The repair estimate or, if the repair has been done, the repair invoice, with the date of repair.",
    "An itemised breakdown of every fee in the charge (for example repair, administration, processing, loss of use, depreciation, appraisal), and the section of my rental agreement or your published damage policy that each fee relies on.",
    "Confirmation that the registration number and VIN of the vehicle shown in the images and report match the vehicle on my rental agreement."
  ];
  function buildLetter(d) {
    d = d || {};
    var ev = d.ev || {};
    var co = ph(d.company, "rental company");
    var amount = money(d.currency, d.amount);
    var billDate = d.billDate ? fmtDate(d.billDate) : "[date you were notified]";
    var days = parseInt(d.replyDays, 10); if (!(days > 0)) days = 14;
    var L = [];
    L.push("Subject: Request for evidence and complaint - damage charge - rental agreement " + ph(d.agreement, "agreement number"));
    L.push("");
    L.push("To: " + co + " - Customer Relations / Damage Claims");
    L.push("");
    L.push("Re: Rental agreement " + ph(d.agreement, "agreement number") + "; vehicle " + ph(d.plate, "registration") + (d.vin && d.vin.trim() ? " (VIN " + d.vin.trim() + ")" : "") + "; hired " + ph(fmtDate(d.pickup), "pickup date") + " to " + ph(fmtDate(d.ret), "return date") + "; charge of " + amount + " notified on " + billDate + ".");
    L.push("");
    L.push("Dear " + co + ",");
    L.push("");
    var claimed = (d.claimed || "").trim();
    L.push("I am writing about the charge of " + amount + " that you notified to me on " + billDate + " for alleged damage to the vehicle above" + (claimed ? " (" + claimed + ")" : "") + ".");
    L.push("");
    if (d.stance === "unsure") {
      L.push("I am not able to accept this charge at this stage. I have not been given enough information to check what is alleged or how the amount was calculated.");
    } else if (d.stance === "partial") {
      L.push("I am not refusing to have the vehicle assessed fairly, but I cannot accept the charge as presented until I have seen the evidence and a breakdown of how the amount was calculated.");
    } else {
      L.push("I dispute this charge. I do not believe I caused the damage described, and the information I have been given is not enough for me to assess it.");
    }
    L.push("");
    var held = Object.keys(EVIDENCE).filter(function (k) { return ev[k]; });
    if (held.length) {
      L.push("For your records, this is what I hold:");
      held.forEach(function (k) { L.push("- " + EVIDENCE[k]); });
      L.push("I can send copies on request.");
      L.push("");
    }
    L.push("Please send me the following documents:");
    REQUESTS.forEach(function (r, i) { L.push((i + 1) + ". " + r); });
    L.push("");
    L.push("Until I have received and reviewed these documents, please treat the charge as disputed, confirm in writing that it is on hold, and do not pass it to a debt collection agency or report it to a credit reference agency.");
    L.push("");
    if (d.paid === "yes") {
      L.push("I have already paid the amount shown" + (d.paidDate ? " (on " + fmtDate(d.paidDate) + ")" : "") + ". That payment is not an acceptance that I caused the damage, and I ask that it be treated as paid while this dispute is open.");
      L.push("");
    }
    L.push("Please also treat this message as a complaint under your complaints procedure, and send me the complaint reference and a copy of the procedure.");
    L.push("");
    L.push("I would be grateful for a written reply within " + days + " days of the date of this message. If I cannot get the documents, I may need to use other routes, such as raising the matter with my card issuer or an independent complaints scheme.");
    L.push("");
    L.push("Please reply to: " + ph(d.contact, "your email or postal address"));
    L.push("");
    L.push("Yours faithfully,");
    L.push(ph(d.name, "your full name"));
    return L.join("\n");
  }
  function checks(d, todayIso) {
    d = d || {}; var ev = d.ev || {}; var out = [];
    if (!(d.company || "").trim()) out.push("Add the rental company's name.");
    if (!(d.amount || "").toString().trim()) out.push("Add the amount you were billed.");
    if (!(d.agreement || "").trim()) out.push("Add your rental agreement number (it is on your receipt or confirmation email).");
    var held = Object.keys(EVIDENCE).filter(function (k) { return ev[k]; });
    if (!held.length) out.push("You have not ticked any evidence, so the letter claims none. That is correct if you have none; only tick what you really hold.");
    if (d.stance === "partial") out.push("You said you may have caused some damage. The letter does not deny it and asks for the breakdown. Check your own cover (card rental cover, travel insurance, your car policy) - see the kit guide.");
    if (d.paid === "yes") out.push("You have paid. Recovering money after paying usually takes longer; consider the card-dispute panel below.");
    if (todayIso && d.billDate) {
      var a = Date.parse(d.billDate + "T00:00:00Z"), b = Date.parse(todayIso + "T00:00:00Z");
      var n = Math.round((b - a) / 86400000);
      if (n >= 0) out.push(n + " day" + (n === 1 ? "" : "s") + " since you were notified. Check the card-dispute panel below - card issuers set their own time limits.");
    }
    out.push("Read every line before sending. Delete anything that is not true for you.");
    return out;
  }
  var api = { buildLetter: buildLetter, checks: checks, fmtDate: fmtDate, EVIDENCE: EVIDENCE, REQUESTS: REQUESTS };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.RDD = api;
})(typeof window !== "undefined" ? window : this);
