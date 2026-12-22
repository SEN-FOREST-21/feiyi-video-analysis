(function () {
  "use strict";

  const elements = {
    welcome: document.getElementById("welcome-screen"),
    quiz: document.getElementById("quiz-screen"),
    result: document.getElementById("result-screen"),
    writing: document.getElementById("writing-screen"),
    translation: document.getElementById("translation-screen"),
    welcomeTitle: document.getElementById("welcome-title"),
    start: document.getElementById("start-button"),
    startText: document.getElementById("start-button-text"),
    brand: document.getElementById("brand-link"),
    restart: document.getElementById("restart-button"),
    retake: document.getElementById("retake-button"),
    form: document.getElementById("quiz-form"),
    previous: document.getElementById("previous-button"),
    next: document.getElementById("next-button"),
    nextText: document.getElementById("next-button-text"),
    counter: document.getElementById("question-counter"),
    answered: document.getElementById("answered-count"),
    progress: document.getElementById("quiz-progress"),
    progressPercent: document.getElementById("progress-percent"),
    word: document.getElementById("question-word"),
    pos: document.getElementById("question-pos"),
    fieldset: document.getElementById("options-fieldset"),
    feedback: document.getElementById("answer-feedback"),
    optionLabels: Array.from(document.querySelectorAll(".option")),
    resultTitle: document.getElementById("result-title"),
    estimate: document.getElementById("vocabulary-estimate"),
    range: document.getElementById("vocabulary-range"),
    correctTotal: document.getElementById("correct-total"),
    questionTotal: document.getElementById("question-total"),
    ceilingNote: document.getElementById("ceiling-note"),
    bandList: document.getElementById("band-result-list"),
    remaining: document.getElementById("remaining-count"),
    mastered: document.getElementById("mastered-count"),
    resultMastered: document.getElementById("result-mastered"),
    resultRemaining: document.getElementById("result-remaining"),
    wrongCount: document.getElementById("wrong-count"),
    wrongList: document.getElementById("wrong-list"),
    wrongEmpty: document.getElementById("wrong-empty"),
    openWriting: document.getElementById("open-writing"),
    openTranslation: document.getElementById("open-translation")
  };

  // 词书配置：每本词书独立的进度存档，互不影响；新增词书只需在此加一条 + 对应数据文件。
  const BOOKS = [
    {
      id: "cet6",
      name: "六级",
      fullName: "六级精选词汇",
      storageKey: "vocab-tester-cet6-progress-v1",
      words: Array.isArray(window.VOCAB_WORDS) ? window.VOCAB_WORDS : []
    },
    {
      id: "kaoyan",
      name: "考研",
      fullName: "考研高频词汇",
      storageKey: "vocab-tester-kaoyan-progress-v1",
      words: Array.isArray(window.VOCAB_WORDS_KAOYAN) ? window.VOCAB_WORDS_KAOYAN : []
    }
  ];

  function currentBook() {
    return BOOKS.find((book) => book.id === state.bookId) || BOOKS[0];
  }

  function activeWords() {
    return currentBook().words;
  }

  function loadProgress(bookId) {
    try {
      const book = BOOKS.find((item) => item.id === bookId) || BOOKS[0];
      const raw = window.localStorage.getItem(book.storageKey);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (error) {
      console.warn("读取掌握进度失败", error);
      return {};
    }
  }

  function saveProgress() {
    try {
      window.localStorage.setItem(currentBook().storageKey, JSON.stringify(state.progress));
    } catch (error) {
      console.warn("保存掌握进度失败", error);
    }
  }

  const state = {
    bookId: "cet6",
    questions: [],
    answers: [],
    currentIndex: 0,
    screen: "welcome",
    progress: loadProgress("cet6")
  };

  function formatNumber(value) {
    return value.toLocaleString("en-US");
  }

  function showScreen(name, moveFocus) {
    state.screen = name;
    elements.welcome.hidden = name !== "welcome";
    elements.quiz.hidden = name !== "quiz";
    elements.result.hidden = name !== "result";
    elements.writing.hidden = name !== "writing";
    elements.translation.hidden = name !== "translation";
    window.scrollTo(0, 0);
    if (!moveFocus) return;
    const target = name === "welcome" ? elements.welcomeTitle
      : name === "quiz" ? elements.word
      : name === "writing" ? document.getElementById("writing-title")
      : name === "translation" ? document.getElementById("translation-title")
      : elements.resultTitle;
    target && target.focus({ preventScroll: true });
  }

  function startTest() {
    let questions;
    try {
      questions = window.VocabEngine.createTest(activeWords(), undefined, state.progress);
    } catch (error) {
      elements.start.disabled = true;
      elements.startText.textContent = "题库加载失败，请刷新重试";
      console.error(error);
      showScreen("welcome", true);
      return;
    }
    if (questions.length === 0) {
      elements.start.disabled = true;
      elements.startText.textContent = "全部词汇已掌握";
      refreshStats();
      showScreen("welcome", true);
      return;
    }
    elements.start.disabled = false;
    elements.startText.textContent = "开始测试";
    state.questions = questions;
    state.answers = Array(state.questions.length).fill(null);
    state.currentIndex = 0;
    elements.progress.max = state.questions.length;
    showScreen("quiz", false);
    renderQuestion(true);
  }

  function updateBookUI() {
    const book = currentBook();
    document.querySelectorAll(".book-option").forEach((btn) => {
      const active = btn.dataset.book === book.id;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    elements.welcomeTitle.innerHTML = `${book.fullName}，<br><span>测出掌握程度。</span>`;
    const desc = document.getElementById("hero-description");
    if (desc) {
      desc.textContent = `从${book.name}精选的 2,500 个高频词中抽题，用四选一释义题检测掌握情况，并自动记录已掌握的单词。`;
    }
  }

  // 切换词书：重读该书进度、清空本轮试卷，各书记录互不影响
  function setBook(bookId) {
    if (bookId === state.bookId || !BOOKS.some((book) => book.id === bookId)) return;
    state.bookId = bookId;
    state.questions = [];
    state.answers = [];
    state.currentIndex = 0;
    state.progress = loadProgress(bookId);
    elements.start.disabled = false;
    elements.startText.textContent = "开始测试";
    updateBookUI();
    refreshStats();
    showScreen("welcome", false);
  }

  function refreshStats() {
    const remaining = window.VocabEngine.countRemaining(activeWords(), state.progress);
    const mastered = activeWords().length - remaining;
    elements.remaining.textContent = formatNumber(remaining);
    elements.mastered.textContent = formatNumber(mastered);
    if (remaining === 0) {
      elements.start.disabled = true;
      elements.startText.textContent = "全部词汇已掌握";
    }
    return { remaining, mastered };
  }

  function recordAnswer(question, chosenIndex) {
    const record = state.progress[question.id] || { attempts: 0, correct: 0 };
    record.attempts += 1;
    if (chosenIndex === question.correctIndex) record.correct += 1;
    state.progress[question.id] = record;
    saveProgress();
  }

  function answeredCount() {
    return state.answers.filter((answer) => answer !== null).length;
  }

  function updateProgress() {
    const answered = answeredCount();
    const percent = Math.round(answered / state.questions.length * 100);
    elements.answered.textContent = `已作答 ${answered} / ${state.questions.length}`;
    elements.progress.value = answered;
    elements.progress.textContent = `${percent}%`;
    elements.progressPercent.textContent = `${percent}%`;
  }

  function renderQuestion(moveFocus) {
    const question = state.questions[state.currentIndex];
    const selected = state.answers[state.currentIndex];
    const answered = selected !== null;
    const correct = selected === question.correctIndex;
    elements.counter.textContent = `第 ${state.currentIndex + 1} / ${state.questions.length} 题`;
    elements.word.textContent = question.word;
    elements.pos.textContent = question.pos;

    elements.optionLabels.forEach((label, optionIndex) => {
      const input = label.querySelector("input");
      const isCorrectOption = optionIndex === question.correctIndex;
      const isSelectedOption = optionIndex === selected;
      input.checked = isSelectedOption;
      input.disabled = answered;
      label.classList.toggle("option-locked", answered);
      label.classList.toggle("option-correct", answered && isCorrectOption);
      label.classList.toggle("option-incorrect", answered && isSelectedOption && !correct);
      label.querySelector(".option-text").textContent = question.options[optionIndex];
      label.querySelector(".option-status").textContent = !answered ? ""
        : isCorrectOption ? "正确答案" : isSelectedOption ? "你的选择" : "";
    });

    elements.feedback.textContent = answered
      ? `${correct ? "回答正确" : "回答错误"}，正确答案：${question.options[question.correctIndex]}`
      : "";
    elements.feedback.classList.toggle("is-correct", answered && correct);
    elements.feedback.classList.toggle("is-incorrect", answered && !correct);
    elements.previous.disabled = state.currentIndex === 0;
    elements.next.disabled = !answered;
    elements.nextText.textContent = state.currentIndex === state.questions.length - 1 ? "查看结果" : "下一题";
    updateProgress();

    if (moveFocus) {
      window.scrollTo(0, 0);
      elements.word.focus({ preventScroll: true });
    }
  }

  function createBandRow(band) {
    const row = document.createElement("div");
    row.className = "band-row";

    const label = document.createElement("div");
    label.className = "band-label";
    label.textContent = `${band.label} `;
    const range = document.createElement("span");
    range.textContent = band.shortRange;
    label.appendChild(range);

    const track = document.createElement("div");
    track.className = "band-track";
    track.setAttribute("aria-hidden", "true");
    const fill = document.createElement("div");
    fill.className = "band-fill";
    fill.style.width = `${band.percent}%`;
    track.appendChild(fill);

    const value = document.createElement("div");
    value.className = "band-value";
    if (band.total === 0) {
      value.textContent = "已掌握";
    } else {
      value.textContent = `${band.percent}% `;
      const fraction = document.createElement("span");
      fraction.textContent = `${band.correct}/${band.total}`;
      value.appendChild(fraction);
    }

    row.append(label, track, value);
    return row;
  }

  function createWrongItem(question, index) {
    const record = state.progress[question.id] || { attempts: 0, correct: 0 };
    const item = document.createElement("li");
    item.className = "wrong-item";

    const heading = document.createElement("div");
    heading.className = "wrong-word";
    const word = document.createElement("strong");
    word.lang = "en";
    word.textContent = question.word;
    const pos = document.createElement("span");
    pos.textContent = question.pos;
    heading.append(word, pos);

    const meaning = document.createElement("p");
    meaning.className = "wrong-meaning";
    meaning.textContent = "正确含义：";
    const answer = document.createElement("strong");
    answer.textContent = question.options[question.correctIndex];
    meaning.appendChild(answer);

    const choice = document.createElement("p");
    choice.className = "wrong-choice";
    choice.textContent = `你的选择：${question.options[state.answers[index]]}`;

    const meta = document.createElement("p");
    meta.className = "wrong-meta";
    meta.textContent = `累计作答 ${record.attempts} 次 · 答对 ${record.correct} 次`;

    item.append(heading, meaning, choice, meta);
    return item;
  }

  function showResult() {
    const result = window.VocabEngine.calculateResult(state.questions, state.answers);
    const stats = refreshStats();
    elements.estimate.textContent = formatNumber(result.estimate);
    elements.range.textContent = `${formatNumber(result.lower)} – ${formatNumber(result.upper)}`;
    elements.correctTotal.textContent = `${result.correctTotal} / ${result.total}`;
    elements.questionTotal.textContent = `${result.total} 题`;
    elements.resultMastered.textContent = formatNumber(stats.mastered);
    elements.resultRemaining.textContent = formatNumber(stats.remaining);
    elements.ceilingNote.hidden = !result.nearCeiling;
    elements.bandList.replaceChildren(...result.bands.map(createBandRow));

    const wrong = state.questions.reduce((found, question, index) => {
      if (state.answers[index] !== question.correctIndex) found.push({ question, index });
      return found;
    }, []);
    elements.wrongCount.textContent = `${wrong.length} 个`;
    elements.wrongList.replaceChildren(...wrong.map(({ question, index }) => createWrongItem(question, index)));
    elements.wrongEmpty.hidden = wrong.length !== 0;
    showScreen("result", true);
  }

  function confirmRestart() {
    return window.confirm("确定要重新开始吗？本轮答案将被清空，已掌握的单词会保留。");
  }

  elements.start.addEventListener("click", startTest);
  elements.retake.addEventListener("click", startTest);
  elements.restart.addEventListener("click", () => {
    if (confirmRestart()) startTest();
  });
  if (elements.openWriting) {
    elements.openWriting.addEventListener("click", () => showScreen("writing", true));
  }
  if (elements.openTranslation) {
    elements.openTranslation.addEventListener("click", () => showScreen("translation", true));
  }
  document.querySelectorAll(".book-option").forEach((btn) => {
    btn.addEventListener("click", () => setBook(btn.dataset.book));
  });
  elements.brand.addEventListener("click", (event) => {
    event.preventDefault();
    if (state.screen === "quiz" && !confirmRestart()) return;
    state.questions = [];
    state.answers = [];
    state.currentIndex = 0;
    refreshStats();
    showScreen("welcome", true);
  });
  elements.previous.addEventListener("click", () => {
    if (state.currentIndex > 0) {
      state.currentIndex -= 1;
      renderQuestion(true);
    }
  });
  elements.fieldset.addEventListener("change", (event) => {
    if (!event.target.matches('input[name="answer"]') || state.answers[state.currentIndex] !== null) return;
    const question = state.questions[state.currentIndex];
    state.answers[state.currentIndex] = Number(event.target.value);
    recordAnswer(question, state.answers[state.currentIndex]);
    renderQuestion(false);
    elements.next.focus({ preventScroll: true });
  });
  elements.form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (state.answers[state.currentIndex] === null) return;
    if (state.currentIndex < state.questions.length - 1) {
      state.currentIndex += 1;
      renderQuestion(true);
    } else {
      showResult();
    }
  });

  if (!window.VocabEngine || activeWords().length === 0) {
    elements.start.disabled = true;
    elements.startText.textContent = "题库加载失败，请刷新重试";
  } else {
    updateBookUI();
    refreshStats();
  }

  // 供 extras.js 的"返回首页"按钮使用
  window.VocabApp = Object.freeze({ showScreen });
})();

;
/* extras.js — CET-6 作文模板 + 翻译高频词
 * 独立模块，不影响词汇测试主流程。
 * 数据：模板参考 2017–2026 CET-6 写作真题，译法参考新东方官方译法。
 */

;

;
