// Tests for the 2,500-word CET-6 bank + dynamic distractor engine.
// Run: node -e "global.window=globalThis; require('./js/words.js'); require('./js/test-engine.js'); require('./tests/engine.test.js')"
(function () {
  "use strict";
  const words = window.VOCAB_WORDS;
  const E = window.VocabEngine;
  let passed = 0;
  let failed = 0;
  function check(name, cond, detail) {
    if (cond) { passed += 1; console.log("PASS", name); }
    else { failed += 1; console.error("FAIL", name, detail || ""); }
  }

  check("bank has 2500 words", words.length === 2500, `got ${words.length}`);

  const v = E.validateWordBank(words);
  check("word bank validates", v.valid, v.errors.join("; "));

  // band sizes
  const counts = {};
  words.forEach((w) => { counts[w.band] = (counts[w.band] || 0) + 1; });
  const expected = [313, 313, 313, 313, 312, 312, 312, 312];
  for (let b = 1; b <= 8; b += 1) {
    check(`band ${b} size`, counts[b] === expected[b - 1], `got ${counts[b]}`);
  }

  // no duplicate lemmas
  const lemmas = new Set();
  let dup = false;
  words.forEach((w) => { const l = w.word.toLowerCase(); if (lemmas.has(l)) dup = true; lemmas.add(l); });
  check("no duplicate words", !dup);

  // every word has non-empty answer + pos
  check("all have answer+pos", words.every((w) => w.answer && w.answer.trim() && w.pos));

  // original 480 id mapping preserved (progress compatibility)
  const byId = {};
  words.forEach((w) => { byId[w.id] = w; });
  check("abandon keeps id c01-001", byId["c01-001"] && byId["c01-001"].word === "abandon");
  check("tension keeps id c08-060", byId["c08-060"] && byId["c08-060"].word === "tension");

  // progress: mastering an old id reduces remaining
  const prog = { "c01-001": { attempts: 3, correct: 3 } };
  check("mastered c01-001 -> remaining 2499", E.countRemaining(words, prog) === 2499);

  // deterministic rng
  let seed = 98765;
  const rng = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const qs = E.createTest(words, rng, {});
  check("creates 48 questions", qs.length === 48, `got ${qs.length}`);

  const ansByWord = {};
  words.forEach((w) => { ansByWord[w.word.toLowerCase()] = w.answer; });
  let optBad = 0;
  let maxSpread = 0;
  qs.forEach((q) => {
    if (q.options.length !== 4 || new Set(q.options).size !== 4) optBad += 1;
    const correct = ansByWord[q.word.toLowerCase()];
    if (q.options[q.correctIndex] !== correct) optBad += 1;
    const ls = q.options.map((o) => o.length);
    maxSpread = Math.max(maxSpread, Math.max(...ls) - Math.min(...ls));
  });
  check("all questions have 4 distinct options & correct index", optBad === 0, `bad=${optBad}`);
  check("option length spread small (<=3)", maxSpread <= 3, `maxSpread=${maxSpread}`);

  // dynamic distractors: same coarse POS as the answer (allow fallback to other)
  const pool = E.buildDistractorPool(words);
  let samePos = 0;
  qs.forEach((q) => {
    const key = E.coarsePos(q.pos);
    const group = pool.get(key) || [];
    const correct = ansByWord[q.word.toLowerCase()];
    q.options.forEach((o) => {
      if (o === correct) return;
      if (group.some((g) => g.answer === o)) samePos += 1;
    });
  });
  check("most distractors share answer POS", samePos >= qs.length * 2, `samePos=${samePos} of ${qs.length * 3}`);

  // repeatability with same seed yields same questions
  seed = 98765;
  const rng2 = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const qs2 = E.createTest(words, rng2, {});
  check("same seed reproduces questions", JSON.stringify(qs) === JSON.stringify(qs2));

  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
})();
