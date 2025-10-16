(function () {
  "use strict";

  // Elements
  const difficultyEl = document.getElementById("difficulty");
  const paragraphSelectEl = document.getElementById("paragraphSelect");
  const tutorToggleEl = document.getElementById("tutorToggle");
  const btnLoad = document.getElementById("btnLoad");
  const btnReset = document.getElementById("btnReset");
  const btnNext = document.getElementById("btnNext");
  const targetTextEl = document.getElementById("targetText");
  const tutorPanelEl = document.getElementById("tutorPanel");
  const tutorNextCharEl = document.getElementById("tutorNextChar");
  const tutorHintEl = document.getElementById("tutorHint");
  const tutorHintLineEl = document.getElementById("tutorHintLine");
  const typeInputEl = document.getElementById("typeInput");
  const typedTextEl = document.getElementById("typedText");
  const renderWithMapEl = document.getElementById("renderWithMap");
  const durationSelectEl = document.getElementById("durationSelect");
  const statTimeEl = document.getElementById("statTime");
  const statWpmEl = document.getElementById("statWpm");
  const statErrorsEl = document.getElementById("statErrors");
  const statAccuracyEl = document.getElementById("statAccuracy");
  const btnStartTest = document.getElementById("btnStartTest");
  const btnStopTest = document.getElementById("btnStopTest");
  const btnNextSide = document.getElementById("btnNextSide");
  const btnCancelSide = document.getElementById("btnCancelSide");
  const timeBigEl = document.getElementById("timeBig");
  const timePieEl = document.getElementById("timePie");

  // State
  let currentParagraph = "";
  let currentGraphemes = [];
  let currentIndex = 0;
  let errorCount = 0;
  let startTimeMs = 0;
  let timerHandle = null;
  let testRunning = false;
  let lastKeyDown = null;
  let countdownMs = 0;

  // Data source is provided by data/paragraphs.js as global PARAGRAPHS
  // Use paragraphs as provided; also support two optional formats:
  // 1) nested arrays of lines per paragraph
  // 2) flat arrays using empty string ("") as a separator between paragraphs
  const normalizeParagraphs = (rawList) => {
    if (!Array.isArray(rawList)) return [];
    if (Array.isArray(rawList[0])) {
      return rawList.map(arr => Array.isArray(arr) ? arr.join(" ") : String(arr));
    }
    if (rawList.some(item => item === "")) {
      const out = [];
      let current = [];
      for (const item of rawList) {
        if (item === "") {
          if (current.length) { out.push(current.join(" ")); current = []; }
        } else {
          current.push(String(item));
        }
      }
      if (current.length) out.push(current.join(" "));
      return out;
    }
    return rawList.map(String);
  };

  const getParagraphsForDifficulty = (difficulty) => {
    // Prefer JSON (user-edited) over legacy JS file
    if (window.PARAGRAPHS_JSON && window.PARAGRAPHS_JSON[difficulty]) {
      return normalizeParagraphs(window.PARAGRAPHS_JSON[difficulty]);
    }
    if (window.PARAGRAPHS && window.PARAGRAPHS[difficulty]) {
      return normalizeParagraphs(window.PARAGRAPHS[difficulty]);
    }
    return [];
  };

  const formatTime = (ms) => {
    return (ms / 1000).toFixed(1) + "s";
  };

  const formatClock = (ms) => {
    const total = Math.max(0, Math.floor(ms / 1000));
    const m = Math.floor(total / 60).toString().padStart(2, '0');
    const s = (total % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const computeWpm = (typedChars, elapsedMs) => {
    if (elapsedMs <= 0) return 0;
    const words = typedChars / 5; // standard WPM definition
    const minutes = elapsedMs / 60000;
    return Math.max(0, Math.round(words / minutes));
  };

  const computeAccuracy = (typed, errors) => {
    if (typed <= 0) return 100;
    const correct = Math.max(0, typed - errors);
    return Math.max(0, Math.min(100, Math.round((correct / typed) * 100)));
  };

  const segmenter = (function(){
    try { return new Intl.Segmenter('hi', { granularity: 'grapheme' }); } catch { return null; }
  })();

  const toGraphemes = (text) => {
    if (segmenter && segmenter.segment) {
      const segs = segmenter.segment(text);
      const arr = [];
      for (const s of segs) arr.push(s.segment);
      return arr;
    }
    // Fallback: Array.from handles surrogate pairs reasonably
    return Array.from(text);
  };

  const renderTarget = () => {
    const parts = [];
    for (let i = 0; i < currentGraphemes.length; i++) {
      const ch = currentGraphemes[i];
      let cls = "char char-pending";
      if (i < currentIndex) {
        // past characters: correctness is tracked by comparing against input snapshot in-place
        // For performance, mark past as correct; errors are counted separately
        cls = "char char-correct";
      }
      if (i === currentIndex) cls += " char-current";
      parts.push(`<span class="${cls}" data-idx="${i}">${escapeHtml(ch)}</span>`);
    }
    targetTextEl.innerHTML = parts.join("");
  };

  const renderTypedVisual = () => {
    const raw = normalizeNewlines(typeInputEl.value);
    const mapped = renderWithMapEl && renderWithMapEl.checked ? mapAsciiToKruti(raw) : raw;
    const mappedG = toGraphemes(mapped);
    // Compare against current paragraph graphemes for error highlighting
    const upto = Math.min(mappedG.length, currentGraphemes.length);
    const parts = [];
    for (let i = 0; i < upto; i++) {
      const ch = mappedG[i];
      const isError = ch !== currentGraphemes[i];
      parts.push(`<span class="${isError ? "char-typed-error" : "char-typed-correct"}">${escapeHtml(ch)}</span>`);
    }
    // Remaining typed beyond target
    for (let i = upto; i < mappedG.length; i++) {
      parts.push(`<span class="char-typed-error">${escapeHtml(mappedG[i])}</span>`);
    }
    typedTextEl.innerHTML = parts.join("");
    // Keep overlay scrolled in sync with textarea
    typedTextEl.scrollTop = typeInputEl.scrollTop;
  };

  const mapAsciiToKruti = (text) => {
    if (!window.KRUTIDEV_KEYMAP) return text;
    let out = "";
    for (const ch of text) {
      out += window.KRUTIDEV_KEYMAP[ch] ?? ch;
    }
    return out;
  };

  const escapeHtml = (str) => {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  };

  const updateTutorPanel = () => {
    const tutorOn = tutorToggleEl.checked;
    tutorPanelEl.hidden = !tutorOn;
    if (!tutorOn) return;

    const nextChar = currentGraphemes[currentIndex] ?? "";
    tutorNextCharEl.textContent = nextChar || "—";
    // Optional mapping for hints; add custom logic for Kriti Dev if needed
    const hint = getHintForChar(nextChar);
    if (hint) {
      tutorHintLineEl.hidden = false;
      tutorHintEl.textContent = hint;
    } else {
      tutorHintLineEl.hidden = true;
      tutorHintEl.textContent = "";
    }
  };

  const getHintForChar = (ch) => {
    if (!ch) return "";
    // Placeholder: extend with real Kriti Dev keyboard mapping guidance
    const map = {
      " ": "Press Space",
      "\n": "Press Enter",
    };
    return map[ch] || "Type the shown character";
  };

  const buildKeyboard = () => {
    const container = document.getElementById("virtualKeyboard");
    if (!container || !window.KRUTIDEV_QWERTY_ROWS) return;
    container.innerHTML = "";
    window.KRUTIDEV_QWERTY_ROWS.forEach((row) => {
      const rowEl = document.createElement("div");
      rowEl.className = "kb-row";
      const keys = Array.isArray(row) ? row : row.keys;
      for (const key of keys) {
        const keyEl = document.createElement("div");
        let dataKey = key;
        let label = key;
        const classes = ["kb-key"];
        if (key === "Backspace") { classes.push("xwide"); label = "Back"; dataKey = "Backspace"; }
        if (key === "Tab") { classes.push("wide"); }
        if (key === "Caps") { classes.push("xwide"); dataKey = "CapsLock"; }
        if (key === "Enter") { classes.push("xwide"); }
        if (key === "Shift") { classes.push("xwide"); }
        if (key === "Space") { classes.push("space"); dataKey = " "; label = "Space"; }
        if (key === "Ctrl" || key === "Alt" || key === "Win" || key === "Menu") { classes.push("wide"); }

        keyEl.className = classes.join(" ");
        keyEl.dataset.key = dataKey;
        // Legends: top shows Shift output, bottom shows normal output
        let bottomSrc = dataKey.length === 1 ? dataKey : "";
        let topSrc = "";
        if (dataKey.length === 1) {
          const shifted = window.KRUTIDEV_SHIFTED_FROM?.[dataKey] || (/[a-z]/.test(dataKey) ? dataKey.toUpperCase() : "");
          topSrc = shifted;
        }
        const bottomMapped = bottomSrc ? mapAsciiToKruti(bottomSrc) : "";
        const topMapped = topSrc ? (window.KRUTIDEV_KEYMAP_SHIFT?.[topSrc] || mapAsciiToKruti(topSrc)) : "";
        keyEl.innerHTML = `<span class="legend-top">${escapeHtml(topMapped)}</span><span class="legend-bottom">${escapeHtml(bottomMapped)}</span>`;
        rowEl.appendChild(keyEl);
      }
      container.appendChild(rowEl);
    });
  };

  const normalizeKeyLabel = (key) => {
    // We render full-size keys with their literal event.key or space
    if (key === " ") return " ";
    return key;
  };

  const highlightKey = (key) => {
    const label = normalizeKeyLabel(key);
    if (!label) return;
    const container = document.getElementById("virtualKeyboard");
    if (!container) return;
    const el = container.querySelector(`.kb-key[data-key="${cssEscape(label)}"]`);
    if (el) el.classList.add("active");
  };

  const unhighlightKey = (key) => {
    const label = normalizeKeyLabel(key);
    if (!label) return;
    const container = document.getElementById("virtualKeyboard");
    if (!container) return;
    const el = container.querySelector(`.kb-key[data-key="${cssEscape(label)}"]`);
    if (el) el.classList.remove("active");
  };

  const cssEscape = (str) => {
    return String(str).replace(/["\\]/g, "\\$&");
  };

  const stopTimer = () => {
    if (timerHandle) {
      clearInterval(timerHandle);
      timerHandle = null;
    }
  };

  const startTimer = () => {
    stopTimer();
    startTimeMs = Date.now();
    const durationMinutes = Number(durationSelectEl?.value || 5);
    countdownMs = durationMinutes * 60 * 1000;
    timerHandle = setInterval(() => {
      const now = Date.now();
      const elapsed = now - startTimeMs;
      const remaining = Math.max(0, countdownMs - elapsed);
      statTimeEl.textContent = formatTime(remaining);
      timeBigEl.textContent = formatClock(remaining);
      const fill = Math.floor(((countdownMs - remaining) / countdownMs) * 360);
      timePieEl.style.background = `conic-gradient(var(--success) ${fill}deg, #e5e7eb ${fill}deg)`;
      const typed = currentIndex;
      statWpmEl.textContent = String(computeWpm(typed, elapsed));
      statAccuracyEl.textContent = computeAccuracy(typed, errorCount) + "%";
      if (remaining <= 0) {
        finishTest();
      }
    }, 100);
  };

  const resetStats = () => {
    errorCount = 0;
    currentIndex = 0;
    statTimeEl.textContent = "0.0s";
    statWpmEl.textContent = "0";
    statErrorsEl.textContent = "0";
    statAccuracyEl.textContent = "100%";
  };

  const setTestRunning = (running) => {
    testRunning = running;
    btnStartTest.disabled = running;
    btnStopTest.disabled = !running;
    typeInputEl.readOnly = !running;
    if (running) {
      typeInputEl.focus();
    }
  };

  const loadParagraphsIntoSelect = () => {
    const diff = difficultyEl.value;
    const list = getParagraphsForDifficulty(diff);
    paragraphSelectEl.innerHTML = "";
    const randomOpt = document.createElement("option");
    randomOpt.value = "random";
    randomOpt.textContent = "Random";
    paragraphSelectEl.appendChild(randomOpt);
    list.forEach((p, idx) => {
      const opt = document.createElement("option");
      opt.value = String(idx);
      opt.textContent = `Paragraph ${idx + 1}`;
      paragraphSelectEl.appendChild(opt);
    });
  };

  const pickParagraph = () => {
    const diff = difficultyEl.value;
    const list = getParagraphsForDifficulty(diff);
    if (!list.length) {
      currentParagraph = "";
      currentGraphemes = [];
      renderTarget();
      return;
    }
    let selected = paragraphSelectEl.value;
    let para = "";
    if (selected === "random") {
      const idx = Math.floor(Math.random() * list.length);
      para = list[idx];
    } else {
      const idx = Number(selected);
      para = list[idx] || list[0];
    }
    currentParagraph = normalizeNewlines(para);
    currentGraphemes = toGraphemes(currentParagraph);
    resetStats();
    renderTarget();
    updateTutorPanel();
    typeInputEl.value = "";
  };

  const normalizeNewlines = (text) => text.replace(/\r\n?/g, "\n");

  const onInput = (e) => {
    if (!testRunning) {
      e.preventDefault();
      typeInputEl.value = "";
      return;
    }
    const value = normalizeNewlines(typeInputEl.value);
    const typedG = toGraphemes(value);

    // Compare typed portion with target
    const upto = Math.min(typedG.length, currentGraphemes.length);
    let errors = 0;
    for (let i = 0; i < upto; i++) {
      if (typedG[i] !== currentGraphemes[i]) errors++;
    }
    errorCount = errors;
    statErrorsEl.textContent = String(errorCount);
    currentIndex = typedG.length;
    renderTarget();
    renderTypedVisual();
    updateTutorPanel();

    if (typedG.length >= currentGraphemes.length) {
      // Completed
      finishTest();
    }
  };

  const startTest = () => {
    if (!currentGraphemes.length) {
      pickParagraph();
    }
    resetStats();
    setTestRunning(true);
    startTimer();
    // prepare clean input and focus for smooth start
    typeInputEl.value = "";
    renderTypedVisual();
    typeInputEl.focus();
  };

  const finishTest = () => {
    setTestRunning(false);
    stopTimer();
    // Final stats update
    const elapsed = Math.min(countdownMs, Date.now() - startTimeMs);
    const typed = currentIndex;
    statTimeEl.textContent = formatTime(0);
    statWpmEl.textContent = String(computeWpm(typed, elapsed));
    statAccuracyEl.textContent = computeAccuracy(typed, errorCount) + "%";
    // Offer reset and keep UI English; hide previous paragraph when user resets
    btnReset.disabled = false;
    btnReset.focus();
  };

  const stopTest = () => {
    finishTest();
  };

  // Events
  difficultyEl.addEventListener("change", () => {
    loadParagraphsIntoSelect();
    pickParagraph();
  });
  paragraphSelectEl.addEventListener("change", pickParagraph);
  tutorToggleEl.addEventListener("change", updateTutorPanel);
  renderWithMapEl.addEventListener("change", () => {
    // Toggle fonts: show mapped KrutiDev output when ON, else show Unicode Devanagari
    if (renderWithMapEl.checked) {
      typedTextEl.classList.add('kruti-font');
    } else {
      typedTextEl.classList.remove('kruti-font');
    }
    renderTypedVisual();
  });
  btnLoad.addEventListener("click", () => { loadParagraphsIntoSelect(); pickParagraph(); });
  btnReset.addEventListener("click", () => {
    // Clear everything so previous paragraph vanishes
    stopTimer();
    setTestRunning(false);
    currentParagraph = "";
    currentChars = [];
    typeInputEl.value = "";
    typedTextEl.innerHTML = "";
    targetTextEl.innerHTML = "";
    resetStats();
  });
  btnNext.addEventListener("click", () => {
    // Force random next
    paragraphSelectEl.value = "random";
    pickParagraph();
  });
  btnStartTest.addEventListener("click", startTest);
  btnStopTest.addEventListener("click", stopTest);
  typeInputEl.addEventListener("input", onInput);
  // Sync scroll positions so overlay follows caret movement
  typeInputEl.addEventListener("scroll", () => { typedTextEl.scrollTop = typeInputEl.scrollTop; });
  if (btnNextSide) btnNextSide.addEventListener("click", () => { paragraphSelectEl.value = "random"; pickParagraph(); });
  if (btnCancelSide) btnCancelSide.addEventListener("click", () => { btnReset.click(); });
  window.addEventListener("keydown", (e) => {
    lastKeyDown = e.key;
    highlightKey(e.key);
  });
  window.addEventListener("keyup", (e) => {
    unhighlightKey(e.key);
  });

  // Init
  // Try to fetch JSON paragraphs; fallback to JS file
  fetch('./data/paragraphs.json?_=' + Date.now()).then(r => r.ok ? r.json() : null).then(json => {
    if (json) {
      window.PARAGRAPHS_JSON = json;
    }
  }).catch(() => {}).finally(() => {
    loadParagraphsIntoSelect();
    pickParagraph();
  });
  buildKeyboard();
  // Default to mapped Hindi typing (KrutiDev) per user request
  if (renderWithMapEl) {
    renderWithMapEl.checked = true;
    typedTextEl.classList.add('kruti-font');
  }
})();



