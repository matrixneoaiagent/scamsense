/* ScamSense — a tiny static scam-spotting game. No tracking, no network calls except the scenario file. */
(function () {
  "use strict";

  const BASE_URL = "https://matrixneoaiagent.github.io/scamsense";
  const ROUNDS = 10;
  const POINTS_PER_CORRECT = 10;

  const CHANNELS = {
    sms: { icon: "💬", label: "SMS" },
    email: { icon: "✉️", label: "Email" },
    social: { icon: "📣", label: "Social" },
    voice: { icon: "📞", label: "Call" },
    web: { icon: "🌐", label: "Website" },
    video: { icon: "🎥", label: "Video call" },
    dm: { icon: "💌", label: "DM" }
  };

  const $ = (id) => document.getElementById(id);
  const screens = {
    start: $("screen-start"),
    game: $("screen-game"),
    feedback: $("screen-feedback"),
    results: $("screen-results")
  };

  const state = {
    scenarios: [],
    queue: [],
    index: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    correct: 0,
    scamsCaught: 0,
    answered: false,
    sound: localStorage.getItem("scamsense-sound") !== "off",
    challenge: null,
    preview: false
  };

  let audioCtx = null;

  /* ---------- helpers ---------- */
  function show(name) {
    Object.values(screens).forEach((s) => s.classList.remove("active"));
    screens[name].classList.add("active");
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function beep(kind) {
    if (!state.sound) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.connect(g);
      g.connect(audioCtx.destination);
      const now = audioCtx.currentTime;
      if (kind === "good") {
        o.type = "sine";
        o.frequency.setValueAtTime(660, now);
        o.frequency.exponentialRampToValueAtTime(990, now + 0.12);
      } else if (kind === "bad") {
        o.type = "triangle";
        o.frequency.setValueAtTime(300, now);
        o.frequency.exponentialRampToValueAtTime(160, now + 0.16);
      } else {
        o.type = "sine";
        o.frequency.setValueAtTime(520, now);
      }
      g.gain.setValueAtTime(0.055, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      o.start(now);
      o.stop(now + 0.24);
    } catch (e) { /* audio is a nicety */ }
  }

  /* ---------- data ---------- */
  async function loadScenarios() {
    const res = await fetch("data/scenarios.json", { cache: "no-cache" });
    if (!res.ok) throw new Error("Could not load scenarios");
    const data = await res.json();
    return (data.scenarios || []).filter((s) => s && s.body && (s.verdict === "scam" || s.verdict === "legit"));
  }

  function buildQueue(all) {
    const scams = shuffle(all.filter((s) => s.verdict === "scam"));
    const safe = shuffle(all.filter((s) => s.verdict === "legit"));
    const wantScam = Math.min(scams.length, 7);
    const wantSafe = Math.min(safe.length, ROUNDS - wantScam);
    const picked = scams.slice(0, wantScam).concat(safe.slice(0, wantSafe));
    // If there were not enough of one type, top up from the rest.
    if (picked.length < ROUNDS) {
      const rest = shuffle(all.filter((s) => picked.indexOf(s) === -1));
      while (picked.length < ROUNDS && rest.length) picked.push(rest.pop());
    }
    return shuffle(picked);
  }

  /* ---------- round rendering ---------- */
  function highlight(body, flags) {
    let html = escapeHtml(body);
    const snippets = (flags || [])
      .map((f) => f.snippet)
      .filter(Boolean)
      .sort((a, b) => b.length - a.length);
    snippets.forEach((snip) => {
      const safe = escapeHtml(snip);
      if (!safe) return;
      // Only replace outside existing <mark> tags by splitting on them.
      html = html
        .split(/(<mark>[\s\S]*?<\/mark>)/g)
        .map((part) => (part.indexOf("<mark>") === 0 ? part : part.split(safe).join("<mark>" + safe + "</mark>")))
        .join("");
    });
    return html;
  }

  function el(prefix, base) {
    const id = prefix ? prefix + base : base.charAt(0).toLowerCase() + base.slice(1);
    return $(id);
  }

  function paintArtifact(prefix, sc, opts) {
    const ch = CHANNELS[sc.channel] || CHANNELS.sms;
    el(prefix, "ChIcon").textContent = ch.icon;
    el(prefix, "ChLabel").textContent = ch.label;
    el(prefix, "SenderName").textContent = sc.sender || "Unknown";
    el(prefix, "SenderMeta").textContent = sc.senderMeta || "";
    const subjRow = el(prefix, "SubjectRow");
    if (subjRow) {
      subjRow.hidden = !sc.subject;
      if (sc.subject) el(prefix, "SubjectText").textContent = sc.subject;
    }
    const bodyEl = el(prefix, "BodyText");
    bodyEl.innerHTML = opts && opts.reveal ? highlight(sc.body, sc.redFlags) : escapeHtml(sc.body);
    const urlBar = el(prefix, "UrlBar");
    if (urlBar) {
      const showUrl = sc.channel === "web" && sc.senderMeta;
      urlBar.hidden = !showUrl;
      if (showUrl) {
        el(prefix, "UrlText").textContent = sc.senderMeta;
        el(prefix, "SenderMeta").textContent = "";
      }
    }
  }

  function renderRound() {
    const sc = state.queue[state.index];
    state.answered = false;
    const total = state.preview ? ROUNDS : state.queue.length;
    $("roundNum").textContent = (state.index + 1) + "/" + total;
    $("scoreNow").textContent = state.score;
    $("progressBar").setAttribute("aria-valuenow", state.index);
    $("progressFill").style.width = (state.index / total) * 100 + "%";
    if (state.streak >= 2) {
      $("streakBadge").hidden = false;
      $("streakNum").textContent = state.streak;
    } else {
      $("streakBadge").hidden = true;
    }
    document.querySelectorAll(".choice").forEach((b) => { b.disabled = false; });
    paintArtifact("", sc, { reveal: false });
    show("game");
  }

  function answer(choice) {
    if (state.answered) return;
    state.answered = true;
    document.querySelectorAll(".choice").forEach((b) => { b.disabled = true; });
    const sc = state.queue[state.index];
    const right = choice === sc.verdict;
    if (right) {
      state.score += POINTS_PER_CORRECT;
      state.correct += 1;
      state.streak += 1;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
      if (sc.verdict === "scam") state.scamsCaught += 1;
      beep("good");
    } else {
      state.streak = 0;
      beep("bad");
    }
    $("scoreNow").textContent = state.score;
    paintArtifact("r", sc, { reveal: true });
    renderFeedback(sc, right);
    show("feedback");
  }

  function renderFeedback(sc, right) {
    const banner = $("verdictBanner");
    banner.classList.remove("ok", "bad");
    banner.classList.add(right ? "ok" : "bad");
    $("verdictIcon").textContent = right ? "✅" : "❌";
    if (right) {
      $("verdictTitle").textContent = "Correct — nice catch!";
      $("verdictSub").textContent = "+10 points. " + (state.streak >= 2 ? state.streak + " in a row 🔥" : "Keep going.");
    } else {
      const wasScam = sc.verdict === "scam";
      $("verdictTitle").textContent = wasScam ? "That was a scam." : "That one was actually safe.";
      $("verdictSub").textContent = wasScam
        ? "Missing it in real life could cost money. Here's what to look for."
        : "False alarms are okay — but notice what made it look suspicious.";
    }

    const flags = sc.redFlags || [];
    const list = $("flagsList");
    list.innerHTML = "";
    if (flags.length) {
      $("flagsTitle").textContent = "The warning signs";
      flags.forEach((f) => {
        const li = document.createElement("li");
        const wrap = document.createElement("div");
        const strong = document.createElement("strong");
        strong.textContent = "“" + f.snippet + "”";
        const why = document.createElement("span");
        why.textContent = f.why;
        wrap.appendChild(strong);
        wrap.appendChild(why);
        li.appendChild(wrap);
        list.appendChild(li);
      });
    } else {
      $("flagsTitle").textContent = "Why this one is safe";
      const li = document.createElement("li");
      li.className = "none";
      const wrap = document.createElement("div");
      wrap.textContent = "No pressure tactics, no unexpected links or payment requests, and nothing asks for codes or personal details.";
      li.appendChild(wrap);
      list.appendChild(li);
    }

    $("explainText").textContent = sc.explanation || "";
    $("safeText").textContent = sc.safeAction || "Verify through a channel you choose, never one the message gives you.";
  }

  /* ---------- results ---------- */
  function gradeFor(score) {
    if (score >= 90) return { title: "🏆 Human Firewall", blurb: "Outstanding. You spot the tells most people miss — share this one.", color: "#2dd4bf" };
    if (score >= 70) return { title: "👁️ Sharp Eye", blurb: "Strong instincts. A little more practice and almost nothing gets past you.", color: "#38bdf8" };
    if (score >= 50) return { title: "🧠 Catching On", blurb: "You caught the obvious ones. The subtle AI fakes are the next level.", color: "#a78bfa" };
    if (score >= 30) return { title: "🌱 Scam Rookie", blurb: "A good start — the cheat sheet below will sharpen you up fast.", color: "#fbbf24" };
    return { title: "🛟 Just Getting Started", blurb: "Scams are designed to fool everyone. Read the habits below and try again.", color: "#fb7185" };
  }

  function renderResults() {
    const g = gradeFor(state.score);
    $("finalScore").textContent = state.score;
    $("resultsTitle").textContent = g.title;
    $("gradeBlurb").textContent = g.blurb;
    $("statCorrect").textContent = state.correct + "/" + state.queue.length;
    $("statStreak").textContent = state.bestStreak;
    $("statScams").textContent = state.scamsCaught;
    const ring = $("ringFg");
    ring.style.stroke = g.color;
    const circumference = 2 * Math.PI * 52;
    ring.style.strokeDasharray = circumference;
    requestAnimationFrame(() => {
      ring.style.strokeDashoffset = circumference * (1 - state.score / 100);
    });

    const url = BASE_URL + "/s/" + String(state.score).padStart(2, "0") + "/";
    state.shareUrl = url;
    state.shareText = "I scored " + state.score + "/100 on ScamSense — can you spot the AI scam?";
    $("shareHint").textContent = "";
    if (state.challenge !== null) {
      if (state.score > state.challenge) {
        $("shareHint").textContent = "You beat the challenge of " + state.challenge + "/100. 🎉";
      } else if (state.score === state.challenge) {
        $("shareHint").textContent = "You tied the challenge at " + state.challenge + "/100.";
      } else {
        $("shareHint").textContent = "The challenge to beat was " + state.challenge + "/100 — try again?";
      }
    }
    show("results");
  }

  async function shareScore() {
    const text = state.shareText + " " + state.shareUrl;
    if (navigator.share) {
      try {
        await navigator.share({ title: "ScamSense", text: state.shareText, url: state.shareUrl });
        $("shareHint").textContent = "Shared!";
        return;
      } catch (e) { /* user cancelled or unsupported: fall through to copy */ }
    }
    copyScore();
  }

  async function copyScore() {
    const text = state.shareText + " " + state.shareUrl;
    try {
      await navigator.clipboard.writeText(text);
      $("shareHint").textContent = "Link copied — paste it anywhere.";
    } catch (e) {
      $("shareHint").textContent = state.shareUrl;
    }
  }

  /* ---------- flow ---------- */
  async function startGame(previewId) {
    try {
      if (!state.scenarios.length) state.scenarios = await loadScenarios();
    } catch (e) {
      $("startBtn").textContent = "Could not load scenarios — reload";
      return;
    }
    if (previewId) {
      const sc = state.scenarios.find((s) => s.id === previewId) || state.scenarios[0];
      state.preview = true;
      state.queue = [sc];
      state.index = 0;
      state.score = 0;
      state.correct = 0;
      state.streak = 0;
      state.bestStreak = 0;
      state.scamsCaught = 0;
      renderRound();
      return;
    }
    state.queue = buildQueue(state.scenarios);
    state.index = 0;
    state.score = 0;
    state.correct = 0;
    state.streak = 0;
    state.bestStreak = 0;
    state.scamsCaught = 0;
    renderRound();
  }

  function nextRound() {
    state.index += 1;
    if (state.index >= state.queue.length) {
      renderResults();
    } else {
      beep("tap");
      renderRound();
    }
  }

  /* ---------- init ---------- */
  function init() {
    const params = new URLSearchParams(location.search);
    const preview = params.get("shot");
    const challenge = params.get("s");

    if (challenge !== null && /^\d{1,3}$/.test(challenge)) {
      state.challenge = Math.max(0, Math.min(100, parseInt(challenge, 10)));
      const note = $("challengeNote");
      note.hidden = false;
      note.textContent = "🎯 Challenge: beat " + state.challenge + "/100.";
    }

    $("startBtn").addEventListener("click", () => startGame(preview));
    document.querySelectorAll(".choice").forEach((b) => {
      b.addEventListener("click", () => {
        if (preview) { startGame(null); return; }
        answer(b.dataset.answer);
      });
    });
    $("nextBtn").addEventListener("click", nextRound);
    $("replayBtn").addEventListener("click", () => { show("start"); });
    $("shareBtn").addEventListener("click", shareScore);
    $("copyBtn").addEventListener("click", copyScore);
    $("soundBtn").addEventListener("click", () => {
      state.sound = !state.sound;
      localStorage.setItem("scamsense-sound", state.sound ? "on" : "off");
      $("soundBtn").textContent = state.sound ? "🔊" : "🔇";
      if (state.sound) beep("tap");
    });
    $("soundBtn").textContent = state.sound ? "🔊" : "🔇";

    if (preview) {
      // Screenshot mode: go straight to a fixed scenario.
      startGame(preview);
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
