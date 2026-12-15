(function () {
  var ROUND = 10, MAX_PER_TOPIC = 2;
  var bank = window.VIBES_BANK || [];
  var $ = function (id) { return document.getElementById(id); };
  var screens = { start: $("start"), play: $("play"), results: $("results") };
  var card = $("qcard"), btnYes = $("btn-yes"), btnNo = $("btn-no");
  var round = [], i = 0, score = 0, misses = [], answered = false;
  var lastRound = [];

  var ICON_OK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var ICON_MISS = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/></svg>';

  function shuffle(a) {
    for (var k = a.length - 1; k > 0; k--) {
      var j = Math.floor(Math.random() * (k + 1)); var t = a[k]; a[k] = a[j]; a[j] = t;
    }
    return a;
  }

  // Pick 10: no more than 2 per topic, 4 to 6 inclusive, and avoid repeating last round where possible.
  function buildRound() {
    for (var tries = 0; tries < 200; tries++) {
      var fresh = bank.filter(function (q) { return lastRound.indexOf(q) === -1; });
      var pool = shuffle(fresh.length >= ROUND * 2 ? fresh : bank.slice());
      var pick = [], perTopic = {}, yes = 0;
      for (var k = 0; k < pool.length && pick.length < ROUND; k++) {
        var q = pool[k], n = perTopic[q.topic] || 0;
        if (n >= MAX_PER_TOPIC) continue;
        pick.push(q); perTopic[q.topic] = n + 1; if (q.inclusive) yes++;
      }
      if (pick.length === ROUND && yes >= 4 && yes <= 6) return pick;
    }
    return shuffle(bank.slice()).slice(0, ROUND);
  }

  function show(name) {
    Object.keys(screens).forEach(function (k) { screens[k].hidden = k !== name; });
    window.scrollTo(0, 0);
  }

  function start() {
    round = buildRound(); lastRound = round.slice();
    i = 0; score = 0; misses = [];
    show("play"); render();
  }

  function render() {
    var q = round[i]; answered = false;
    $("q-count").textContent = "Sentence " + (i + 1) + " of " + ROUND;
    $("score-live").textContent = "Score " + score;
    $("q-topic").textContent = q.topic;
    $("q-text").textContent = q.text;
    $("bar-fill").style.width = (i / ROUND * 100) + "%";
    document.querySelector(".bar").setAttribute("aria-valuenow", i);
    $("feedback").hidden = true;
    btnYes.disabled = btnNo.disabled = false;
    btnYes.classList.remove("picked"); btnNo.classList.remove("picked");
    card.classList.remove("answered"); card.style.transform = "";
    card.focus({ preventScroll: true });
  }

  function answer(saidInclusive) {
    if (answered) return; answered = true;
    var q = round[i], right = saidInclusive === q.inclusive;
    if (right) score++; else misses.push({ q: q, said: saidInclusive });
    btnYes.disabled = btnNo.disabled = true;
    (saidInclusive ? btnYes : btnNo).classList.add("picked");
    card.classList.add("answered"); card.style.transform = "";

    var fb = $("feedback");
    fb.classList.toggle("miss", !right);
    var label = q.inclusive ? "This one is inclusive." : "This one is not inclusive.";
    $("verdict").innerHTML = (right ? ICON_OK + "Nice catch." : ICON_MISS + "Not quite.") ;
    $("why").textContent = label + " " + q.why;
    var b = $("better");
    if (q.better) { b.hidden = false; b.querySelector("span").textContent = q.better; } else { b.hidden = true; }
    $("next-btn").innerHTML = (i === ROUND - 1 ? "See my score" : "Next sentence") + ' <span aria-hidden="true">→</span>';
    fb.hidden = false;
    $("score-live").textContent = "Score " + score;
    $("live").textContent = (right ? "Nice catch. " : "Not quite. ") + label;
    $("next-btn").focus({ preventScroll: true });
    fb.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  function next() {
    if (i < ROUND - 1) { i++; render(); } else { finish(); }
  }

  function message(s) {
    if (s === 10) return "A perfect round. You have a sharp ear for words that welcome people in.";
    if (s >= 8) return "Strong work. A few of these are tricky because they sound normal, and you caught most of them.";
    if (s >= 5) return "A solid start. Many of these phrases are so common we stop hearing them. Now you will notice them.";
    return "Every round builds the habit. Look over the ones below, then try a new mix.";
  }

  function finish() {
    $("bar-fill").style.width = "100%";
    $("r-score").textContent = score;
    $("r-msg").textContent = message(score);
    var box = $("r-review"); box.innerHTML = "";
    if (misses.length) {
      var h = document.createElement("h2"); h.textContent = "Worth a second look"; box.appendChild(h);
      misses.forEach(function (m) {
        var d = document.createElement("div"); d.className = "miss-item";
        var s = document.createElement("p"); s.className = "s"; s.textContent = m.q.text; d.appendChild(s);
        var a = document.createElement("p"); a.className = "a";
        a.textContent = "You said " + (m.said ? "inclusive" : "not inclusive") + ". It is " + (m.q.inclusive ? "inclusive" : "not inclusive") + ".";
        d.appendChild(a);
        var w = document.createElement("p"); w.className = "b"; w.textContent = m.q.why; d.appendChild(w);
        if (m.q.better) { var t = document.createElement("p"); t.className = "b"; t.innerHTML = "<b>Try instead:</b> "; t.appendChild(document.createTextNode(m.q.better)); d.appendChild(t); }
        box.appendChild(d);
      });
    }
    show("results");
    $("r-title").focus({ preventScroll: true });
  }

  // Swipe: right means inclusive, left means not inclusive.
  var startX = null, dx = 0;
  card.addEventListener("pointerdown", function (e) {
    if (answered) return; startX = e.clientX; dx = 0; card.classList.add("dragging");
    card.setPointerCapture(e.pointerId);
  });
  card.addEventListener("pointermove", function (e) {
    if (startX === null) return; dx = e.clientX - startX;
    card.style.transform = "translateX(" + dx + "px) rotate(" + (dx / 25) + "deg)";
  });
  function endDrag() {
    if (startX === null) return; card.classList.remove("dragging"); startX = null;
    if (dx > 90) answer(true); else if (dx < -90) answer(false); else card.style.transform = "";
  }
  card.addEventListener("pointerup", endDrag);
  card.addEventListener("pointercancel", endDrag);

  document.addEventListener("keydown", function (e) {
    if (screens.play.hidden || e.altKey || e.ctrlKey || e.metaKey) return;
    if (!answered && e.key === "ArrowRight") { e.preventDefault(); answer(true); }
    else if (!answered && e.key === "ArrowLeft") { e.preventDefault(); answer(false); }
  });

  $("start-btn").addEventListener("click", start);
  $("again-btn").addEventListener("click", start);
  btnYes.addEventListener("click", function () { answer(true); });
  btnNo.addEventListener("click", function () { answer(false); });
  $("next-btn").addEventListener("click", next);
})();
