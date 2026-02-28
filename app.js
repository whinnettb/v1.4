// Teaching-first prototype (matching removed)
// Hints-first, guided retries, mastery gate, bright chime on correct.

document.addEventListener('DOMContentLoaded', () => {
  const $ = (sel) => document.querySelector(sel);

  // Demo launch context
  const qp = new URLSearchParams(location.search);
  const launch = {
    user: qp.get('user') || 'demo-student',
    course: qp.get('course') || 'demo-course',
    resource_link: qp.get('resource_link') || 'checkpoint-1-cell-division',
    attempt: Number(qp.get('attempt') || 1),
  };

  // --- Sound (Web Audio) ---
  let __audioCtx = null;
  function getAudioCtx(){
    if (!__audioCtx) __audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    return __audioCtx;
  }
  function playChime(){
    try {
      const ctx = getAudioCtx();
      if (ctx.state === 'suspended') ctx.resume();
      const now = ctx.currentTime;
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.gain.exponentialRampToValueAtTime(0.22, now + 0.01);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      master.connect(ctx.destination);
      [880, 1318.51].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i*0.06);
        gain.gain.setValueAtTime(0.0001, now + i*0.06);
        gain.gain.exponentialRampToValueAtTime(0.18, now + i*0.06 + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i*0.06 + 0.14);
        osc.connect(gain);
        gain.connect(master);
        osc.start(now + i*0.06);
        osc.stop(now + i*0.06 + 0.16);
      });
    } catch(e) {}
  }

  // Content: teaching-first items
  const questions = [
    {
      id: 'q1',
      prompt: 'Mitosis is the process that cells _______.',
      options: [
        {k:'a', label:'divide to make two identical cells', desc:'Used for growth and repair'},
        {k:'b', label:'move from place to place', desc:'Movement is not cell division'},
        {k:'c', label:'make gametes (sperm/eggs)', desc:'That is meiosis'},
        {k:'d', label:'change into a different species', desc:'That relates to evolution'}
      ],
      correct: 'a',
      hintSteps: [
        'Think “growth and repair”. One cell becomes two identical cells.',
        'Key phrase: “two identical daughter cells”.',
        'Memory hook: mitosis = make more (same).'
      ],
      example: 'Example: A cut heals because skin cells do mitosis to make more skin cells.',
      explanation: 'Mitosis produces two genetically identical daughter cells used for growth and repair.'
    },
    {
      id: 'q2',
      prompt: 'Which process makes gametes (sperm/eggs) with half the chromosomes?',
      options: [
        {k:'a', label:'Mitosis', desc:'Keeps chromosome number the same'},
        {k:'b', label:'Meiosis', desc:'Halves chromosome number'},
        {k:'c', label:'Fertilisation', desc:'Combines two gametes'},
        {k:'d', label:'Mutation', desc:'Changes DNA sequence'}
      ],
      correct: 'b',
      hintSteps: [
        'Gametes need half so fertilisation restores the full set.',
        'If chromosome number is reduced, it’s meiosis.',
        'Memory hook: meiosis = for sex cells (halve + variation).'
      ],
      example: 'Example: Human gametes have 23 chromosomes so a zygote returns to 46.',
      explanation: 'Meiosis produces haploid gametes by halving chromosome number.'
    },
    {
      id: 'q3',
      prompt: 'A human skin cell has 46 chromosomes. After mitosis, each daughter cell has…',
      options: [
        {k:'a', label:'23 chromosomes', desc:'Half (meiosis outcome)'},
        {k:'b', label:'46 chromosomes', desc:'Same number as the original'},
        {k:'c', label:'92 chromosomes', desc:'DNA duplicates, but final number stays the same'},
        {k:'d', label:'0 chromosomes', desc:'Not possible for a living cell'}
      ],
      correct: 'b',
      hintSteps: [
        'Mitosis makes identical body cells → chromosome number stays the same.',
        'DNA duplicates first, then splits evenly.',
        'So each new cell ends with 46.'
      ],
      example: 'Example: Muscle cells made by mitosis still have 46 chromosomes.',
      explanation: 'Mitosis maintains chromosome number; each daughter cell has 46.'
    },
    {
      id: 'q4',
      prompt: 'Meiosis results in…',
      options: [
        {k:'a', label:'two identical diploid cells', desc:'That is mitosis'},
        {k:'b', label:'four genetically different haploid cells', desc:'Gametes with variation'},
        {k:'c', label:'one cell only', desc:'Not the goal of meiosis'},
        {k:'d', label:'no change in chromosome number', desc:'Meiosis halves the number'}
      ],
      correct: 'b',
      hintSteps: [
        'Meiosis is for making gametes and increasing variation.',
        'Core pattern: 1 cell → 4 haploid cells.',
        'Think “four different”.'
      ],
      example: 'Example: From one precursor cell, meiosis produces 4 sperm cells (simplified).',
      explanation: 'Meiosis produces four haploid cells and increases variation.'
    },
    {
      id: 'q5',
      prompt: 'Which statement best captures the difference between mitosis and meiosis?',
      options: [
        {k:'a', label:'Mitosis makes 4 haploid cells; meiosis makes 2 identical diploid cells', desc:'This is swapped'},
        {k:'b', label:'Mitosis makes 2 identical diploid cells; meiosis makes 4 different haploid cells', desc:'Correct core summary'},
        {k:'c', label:'Both processes halve chromosome number', desc:'Only meiosis halves'},
        {k:'d', label:'Neither process copies DNA first', desc:'DNA is copied before both'}
      ],
      correct: 'b',
      hintSteps: [
        'Think “2 same” versus “4 different”.',
        'Diploid body cells vs haploid gametes.',
        'Mitosis: 2 identical diploid. Meiosis: 4 different haploid.'
      ],
      example: 'Example: Skin cells (mitosis) vs sperm/egg cells (meiosis).',
      explanation: 'Mitosis = 2 identical diploid; meiosis = 4 different haploid.'
    }
  ];

  // --- State ---
  let idx = 0;
  let streak = 0;
  let firstTryCorrect = 0;
  let hintsUsed = 0;
  let perQ = {};
  let hintTier = 0;
  let startTime = null;

  // --- UI elements ---
  const startCard = $('#startCard');
  const lessonCard = $('#lessonCard');
  const endCard = $('#endCard');

  const promptEl = $('#prompt');
  const contentEl = $('#content');
  const feedbackEl = $('#feedback');
  const hintBox = $('#hintBox');
  const tinyNote = $('#tinyNote');

  const progressBar = $('#progressBar');
  const streakEl = $('#streak');

  const btnStart = $('#btnStart');
  const btnTry = $('#btnTry');
  const btnMoreHint = $('#btnMoreHint');
  const btnExample = $('#btnExample');
  const btnExplain = $('#btnExplain');
  const btnRestart = $('#btnRestart');
  const btnExport = $('#btnExport');

  // quick self-check to avoid silent failures
  const required = [startCard, lessonCard, endCard, promptEl, contentEl, feedbackEl, hintBox, tinyNote,
                    progressBar, streakEl, btnStart, btnTry, btnMoreHint, btnExample, btnExplain, btnRestart, btnExport];
  if (required.some(x => !x)) {
    const missing = required.map((x,i)=>x?null:i).filter(x=>x!==null);
    document.body.innerHTML = '<div style="padding:16px;font-family:system-ui;color:#fff">App failed to start: missing required elements. Please re-download/extract the folder and try again.</div>';
    console.error('Missing required UI elements at indexes:', missing);
    return;
  }

  function setMeta(){
    $('#launchMeta').textContent = `User: ${launch.user} • Course: ${launch.course} • Link: ${launch.resource_link}`;
  }

  function setFeedback(kind, msg){
    feedbackEl.className = `feedback ${kind||''}`;
    feedbackEl.textContent = msg || '';
  }

  function resetForQuestion(q){
    hintTier = 0;
    setFeedback('', '');
    if (!perQ[q.id]) perQ[q.id] = {attempts:0, hints:0, firstTry:null};
    hintBox.textContent = (q.hintSteps && q.hintSteps.length) ? q.hintSteps[0] : '';
    tinyNote.textContent = 'Read the hint, then choose an answer.';
    btnTry.disabled = false;
    btnTry.textContent = 'Try';
  }

  function renderMCQ(q){
    const form = document.createElement('form');
    form.id = 'form';
    q.options.forEach(opt => {
      const row = document.createElement('label');
      row.className = 'option';
      row.innerHTML = `
        <input type="radio" name="ans" value="${opt.k}">
        <div>
          <div class="label">${opt.label}</div>
          <div class="desc">${opt.desc || ''}</div>
        </div>
      `;
      form.appendChild(row);
    });
    contentEl.appendChild(form);
  }

  function render(){
    const q = questions[idx];
    progressBar.style.width = Math.round((idx / questions.length) * 100) + '%';
    streakEl.textContent = String(streak);
    promptEl.textContent = q.prompt;
    contentEl.innerHTML = '';
    resetForQuestion(q);
    renderMCQ(q);
  }

  function moreHint(){
    const q = questions[idx];
    if (!q.hintSteps || q.hintSteps.length === 0) return;
    hintTier = Math.min(hintTier + 1, q.hintSteps.length - 1);
    hintBox.textContent = q.hintSteps[hintTier];
    hintsUsed += 1;
    perQ[q.id].hints += 1;
    setFeedback('warn', 'Hint upgraded. Try again.');
  }

  function showExample(){
    const q = questions[idx];
    if (!q.example) return;
    hintsUsed += 1;
    perQ[q.id].hints += 1;
    hintBox.textContent = q.example;
    setFeedback('warn', 'Example shown. Now try the question.');
  }

  function explain(){
    const q = questions[idx];
    if (!q.explanation) return;
    setFeedback('warn', 'Explanation: ' + q.explanation);
  }

  function removeOneDistractor(q){
    // reduce cognitive load after repeated errors: disable one incorrect option (never the correct one)
    const radios = Array.from(document.querySelectorAll('input[name="ans"]'));
    const wrong = radios.filter(r => r.value !== q.correct && !r.disabled);
    if (!wrong.length) return;
    const toDisable = wrong[wrong.length - 1];
    const row = toDisable.closest('.option');
    toDisable.disabled = true;
    if (row) row.style.opacity = '0.35';
  }

  function tryAnswer(){
    const q = questions[idx];
    const choice = document.querySelector('input[name="ans"]:checked');
    if (!choice){
      setFeedback('warn', 'Pick an answer first.');
      return;
    }

    perQ[q.id].attempts += 1;
    const correct = (choice.value === q.correct);

    if (perQ[q.id].attempts === 1){
      perQ[q.id].firstTry = correct;
      if (correct) firstTryCorrect += 1;
    }

    if (correct){
      playChime();
      setFeedback('good', 'Correct! ' + (q.explanation || ''));
      streak += 1;
      streakEl.textContent = String(streak);
      btnTry.disabled = true;
      setTimeout(next, 750);
    } else {
      streak = 0;
      streakEl.textContent = String(streak);
      if (q.hintSteps && hintTier < q.hintSteps.length - 1){
        hintTier += 1;
        hintBox.textContent = q.hintSteps[hintTier];
      }
      if (perQ[q.id].attempts == 2) removeOneDistractor(q);
      setFeedback('bad', 'Not quite — read the updated hint and try again.');
    }
  }

  function next(){
    idx += 1;
    if (idx >= questions.length){
      finish();
      return;
    }
    render();
  }

  function computeResults(){
    const total = questions.length;
    const accuracy = firstTryCorrect / total;
    const penalty = Math.min(hintsUsed * 1, 25);
    const score = Math.max(Math.round(accuracy * 100 - penalty), 0);
    const durationSec = startTime ? Math.round((Date.now() - startTime) / 1000) : null;
    return {
      checkpoint: 'Checkpoint 1 — Cell Division (Teaching draft, clean)',
      ac_codes: ['AC9S10U01'],
      launch,
      total_items: total,
      first_try_correct: firstTryCorrect,
      first_try_accuracy: Number((accuracy * 100).toFixed(1)),
      hints_used: hintsUsed,
      penalty_points: penalty,
      checkpoint_score: score,
      duration_seconds: durationSec,
      per_question: perQ,
      completed_at: new Date().toISOString(),
    };
  }

  function finish(){
    progressBar.style.width = '100%';
    const res = computeResults();
    lessonCard.hidden = true;
    endCard.hidden = false;
    $('#scoreValue').textContent = res.checkpoint_score + '%';
    $('#accuracyValue').textContent = res.first_try_accuracy + '%';
    $('#hintsValue').textContent = String(res.hints_used);
    $('#recordJson').textContent = JSON.stringify(res, null, 2);
    window.__checkpointResult = res;
  }

  function exportJSON(){
    const res = window.__checkpointResult;
    const blob = new Blob([JSON.stringify(res, null, 2)], {type:'application/json'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${(launch.resource_link||'checkpoint1')}_teaching_results.json`;
    a.click();
    $('#exportNote').textContent = 'Downloaded results JSON.';
  }

  function start(){
    // user gesture unlocks audio
    try{ const ctx=getAudioCtx(); if(ctx.state==='suspended') ctx.resume(); }catch(e){}

    startTime = Date.now();
    startCard.hidden = true;
    endCard.hidden = true;
    lessonCard.hidden = false;

    idx = 0;
    streak = 0;
    firstTryCorrect = 0;
    hintsUsed = 0;
    perQ = {};

    render();
  }

  function restart(){
    endCard.hidden = true;
    lessonCard.hidden = true;
    startCard.hidden = false;
    $('#exportNote').textContent = '';
  }

  // wire events
  btnStart.addEventListener('click', start);
  btnTry.addEventListener('click', tryAnswer);
  btnMoreHint.addEventListener('click', moreHint);
  btnExample.addEventListener('click', showExample);
  btnExplain.addEventListener('click', explain);
  btnRestart.addEventListener('click', restart);
  btnExport.addEventListener('click', exportJSON);

  setMeta();
});
