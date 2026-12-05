(function () {
  "use strict";

  const elements = {
    welcome: document.getElementById("welcome-screen"),
    quiz: document.getElementById("quiz-screen"),
    result: document.getElementById("result-screen"),
    welcomeTitle: document.getElementById("welcome-title"),
    start: document.getElementById("start-button"),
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
    ceilingNote: document.getElementById("ceiling-note"),
    bandList: document.getElementById("band-result-list")
  };

  const state = {
    questions: [],
    answers: [],
    currentIndex: 0,
    screen: "welcome"
  };

  function formatNumber(value) {
    return value.toLocaleString("en-US");
  }

  function showScreen(name, moveFocus) {
    state.screen = name;
    elements.welcome.hidden = name !== "welcome";
    elements.quiz.hidden = name !== "quiz";
    elements.result.hidden = name !== "result";
    window.scrollTo(0, 0);
    if (!moveFocus) return;
    const target = name === "welcome" ? elements.welcomeTitle
      : name === "quiz" ? elements.word : elements.resultTitle;
    target.focus({ preventScroll: true });
  }

  function startTest() {
    try {
      state.questions = window.VocabEngine.createTest(window.VOCAB_WORDS);
    } catch (error) {
      elements.start.disabled = true;
      elements.start.textContent = "题库加载失败，请刷新重试";
      console.error(error);
      showScreen("welcome", true);
      return;
    }
    state.answers = Array(state.questions.length).fill(null);
    state.currentIndex = 0;
    showScreen("quiz", false);
    renderQuestion(true);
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
    value.textContent = `${band.percent}% `;
    const fraction = document.createElement("span");
    fraction.textContent = `${band.correct}/${band.total}`;
    value.appendChild(fraction);

    row.append(label, track, value);
    return row;
  }

  function showResult() {
    const result = window.VocabEngine.calculateResult(state.questions, state.answers);
    elements.estimate.textContent = formatNumber(result.estimate);
    elements.range.textContent = `${formatNumber(result.lower)} – ${formatNumber(result.upper)}`;
    elements.correctTotal.textContent = `${result.correctTotal} / ${result.total}`;
    elements.ceilingNote.hidden = !result.nearCeiling;
    elements.bandList.replaceChildren(...result.bands.map(createBandRow));
    showScreen("result", true);
  }

  function confirmRestart() {
    return window.confirm("确定要重新开始吗？当前答案将被清空。");
  }

  elements.start.addEventListener("click", startTest);
  elements.retake.addEventListener("click", startTest);
  elements.restart.addEventListener("click", () => {
    if (confirmRestart()) startTest();
  });
  elements.brand.addEventListener("click", (event) => {
    event.preventDefault();
    if (state.screen === "quiz" && !confirmRestart()) return;
    state.questions = [];
    state.answers = [];
    state.currentIndex = 0;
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
    state.answers[state.currentIndex] = Number(event.target.value);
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

  if (!window.VocabEngine || !Array.isArray(window.VOCAB_WORDS)) {
    elements.start.disabled = true;
    elements.start.textContent = "题库加载失败，请刷新重试";
  }
})();
