// Entrenador de oído relativo - script.js
(() => {
  // Intervalos disponibles
  const INTERVALS = [
    {name: 'Segunda menor (m2)', semis: 1},
    {name: 'Segunda mayor (M2)', semis: 2},
    {name: 'Tercera menor (m3)', semis: 3},
    {name: 'Tercera mayor (M3)', semis: 4},
    {name: 'Cuarta justa (P4)', semis: 5},
    {name: 'Trítono', semis: 6},
    {name: 'Quinta justa (P5)', semis: 7},
    {name: 'Sexta menor (m6)', semis: 8},
    {name: 'Sexta mayor (M6)', semis: 9},
    {name: 'Séptima menor (m7)', semis: 10},
    {name: 'Séptima mayor (M7)', semis: 11},
    {name: 'Octava (P8)', semis: 12},
  ];

  // DOM
  const intervalContainer = document.getElementById('intervalButtons');
  const btnNew = document.getElementById('btnNew');
  const btnPlayBoth = document.getElementById('btnPlayBoth');
  const btnPlayRef = document.getElementById('btnPlayRef');
  const btnPlayTarget = document.getElementById('btnPlayTarget');
  const btnReveal = document.getElementById('btnReveal');
  const feedback = document.getElementById('feedback');
  const scoreEl = document.getElementById('score');
  const waveformSel = document.getElementById('waveform');
  const refMode = document.getElementById('refMode');
  const rootNoteSel = document.getElementById('rootNote');
  const rootOctaveSel = document.getElementById('rootOctave');
  const ascendingChk = document.getElementById('ascending');
  const delayInput = document.getElementById('delay');

  // Audio
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const ctx = new AudioCtx();

  let current = {
    rootMidi: null,
    targetMidi: null,
    semis: null,
    ascending: true
  };

  let score = {hits:0, tries:0};

  // Helpers
  function midiToFreq(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }
  function noteNameToMidi(name, octave){
    const notes = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
    const idx = notes.indexOf(name);
    if(idx < 0) return 60;
    return idx + (parseInt(octave,10) + 1) * 12;
  }

  function playTone(freq, time=0.8){
    const now = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = waveformSel.value || 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.2, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + time);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(now);
    o.stop(now + time + 0.02);
  }

  function schedulePlay(rootMidi, targetMidi, onlyRef=false, onlyTarget=false){
    const delay = Math.max(0, parseInt(delayInput.value,10) || 600) / 1000;
    if(onlyRef){
      playTone(midiToFreq(rootMidi));
      return;
    }
    if(onlyTarget){
      playTone(midiToFreq(targetMidi));
      return;
    }
    // Play reference then target
    playTone(midiToFreq(rootMidi));
    const when = ctx.currentTime + delay;
    setTimeout(()=> playTone(midiToFreq(targetMidi)), delay*1000);
  }

  // UI generation
  function buildIntervalButtons(){
    intervalContainer.innerHTML = '';
    INTERVALS.forEach((it, i) => {
      const b = document.createElement('button');
      b.className = 'interval-button';
      b.innerHTML = `<strong>${it.name}</strong><div style="font-size:12px; color:var(--muted)">${it.semis} semitonos</div>`;
      b.onclick = () => chooseInterval(i);
      intervalContainer.appendChild(b);
    });
  }

  function newInterval(){
    feedback.textContent = '';
    // pick semitone
    const idx = Math.floor(Math.random()*INTERVALS.length);
    const interval = INTERVALS[idx];
    const ascending = ascendingChk.checked;
    current.semis = interval.semis;
    current.ascending = ascending;

    // choose root
    if(refMode.value === 'random'){
      // midi between C3 (48) and C6 (84) but keep target playable
      const root = Math.floor(Math.random() * (72-48+1)) + 48; // 48..72
      current.rootMidi = root;
    } else {
      current.rootMidi = noteNameToMidi(rootNoteSel.value, rootOctaveSel.value);
    }
    current.targetMidi = current.rootMidi + (ascending ? interval.semis : -interval.semis);
    // Normalize UI
    Array.from(intervalContainer.children).forEach(n => { n.classList.remove('correct','wrong'); n.disabled = false; n.style.opacity = 1; });
    // Autoplay both for first cue
    schedulePlay(current.rootMidi, current.targetMidi);
  }

  function chooseInterval(index){
    const chosen = INTERVALS[index];
    score.tries++;
    const correct = chosen.semis === Math.abs(current.targetMidi - current.rootMidi);
    if(correct) score.hits++;
    updateScore();
    // Visual feedback
    Array.from(intervalContainer.children).forEach((b, i) => {
      b.disabled = true;
      if(i === index){
        b.classList.add(correct ? 'correct' : 'wrong');
      } else {
        b.style.opacity = 0.6;
      }
    });
    feedback.textContent = correct ? `Correcto — ${chosen.name}` : `Incorrecto — era ${INTERVALS.find(it=>it.semis===Math.abs(current.targetMidi-current.rootMidi)).name}`;
  }

  function reveal(){
    const semis = Math.abs(current.targetMidi - current.rootMidi);
    const it = INTERVALS.find(i => i.semis === semis);
    if(it){
      feedback.textContent = `Respuesta: ${it.name} (${semis} semitonos)`;
      // highlight correct
      Array.from(intervalContainer.children).forEach((b,i)=>{
        b.disabled = true;
        const sem = INTERVALS[i].semis;
        if(sem === semis) b.classList.add('correct'); else b.style.opacity = 0.6;
      });
    } else {
      feedback.textContent = `Respuesta: ${semis} semitonos`;
    }
  }

  function updateScore(){
    scoreEl.textContent = `Aciertos: ${score.hits} | Intentos: ${score.tries}`;
  }

  // Event wiring
  btnNew.onclick = newInterval;
  btnPlayBoth.onclick = () => schedulePlay(current.rootMidi, current.targetMidi);
  btnPlayRef.onclick = () => schedulePlay(current.rootMidi, current.targetMidi, true, false);
  btnPlayTarget.onclick = () => schedulePlay(current.rootMidi, current.targetMidi, false, true);
  btnReveal.onclick = reveal;

  refMode.onchange = () => {
    const fixed = refMode.value === 'fixed';
    document.getElementById('rootLabel').style.display = fixed ? 'inline-block' : 'none';
    document.getElementById('octaveLabel').style.display = fixed ? 'inline-block' : 'none';
  };
  refMode.dispatchEvent(new Event('change'));

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if(e.key === 'n' || e.key === 'N') { newInterval(); }
    if(e.key === 'r' || e.key === 'R') { btnPlayBoth.click(); }
    // number row quick picks (1..9,0 -> first 10, q/w for rest)
    const map = {'1':0,'2':1,'3':2,'4':3,'5':4,'6':5,'7':6,'8':7,'9':8,'0':9,'q':10,'w':11};
    if(map.hasOwnProperty(e.key) && intervalContainer.children[map[e.key]]){
      intervalContainer.children[map[e.key]].click();
    }
  });

  // Init
  buildIntervalButtons();
  newInterval();
  updateScore();

  // Ensure audio context resumes on user interaction (autoplay policy)
  ['click','keydown','touchstart'].forEach(ev=>{
    window.addEventListener(ev, () => {
      if(ctx.state === 'suspended') ctx.resume();
    }, {once:true});
  });

})();