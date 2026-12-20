// Daily spoken Arabic. Course IDs stay stable so the original drills remain usable.
const DailyArabic = (() => {
  const root = document.getElementById('screen-daily');
  const key = 'pareto:spoken-daily:en-ar';
  const available = () => !!state.courseData && !!state.glossaryData && state.settings?.source === 'en' && state.settings.target === 'ar';
  const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"','&quot;');
  const btn = (action, text, style = 'plain') =>
    `<button type="button" data-do="${action}" class="da-${style}">${text}</button>`;
  const arrow = '<span aria-hidden="true">→</span>';
  const day = () => {
    const now = new Date();
    return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
  };
  const weekday = n => new Date(n * 86400000).getUTCDay();
  let history, library, scenes, session;
  function load() {
    try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; }
  }
  function save() {
    try { localStorage.setItem(key, JSON.stringify(history)); }
    catch { showToast('This device could not save your practice.'); }
  }

  function catalogue() {
    const c = state.courseData;
    library = new Map();
    const put = (id, item, type, oldKey) => library.set(id, { ...item, id, type, oldKey });
    c.phrases.forEach(p => put(p.id, p, 'phrase', 'phrase:' + p.id));
    c.times.forEach((t,i) => put(t.digital, {...t, en:t.digital + ' · ' + t.en}, 'time', 'time:' + i));
    c.weekdays.forEach((w,i) => put(w.en, w, 'day', 'weekday:' + i));
    c.numbers.forEach(n => put('n'+n.value, {...n, en:String(n.value)}, 'number', 'number:'+n.value));
    const people = {'you (man)':'m','you (woman)':'f','you (plural)':'all','man speaking':'man','woman speaking':'woman'};
    for (const verb of c.verbs) verb.forms.forEach((f,i) => {
      const who = people[f.person] || f.person;
      let en = f.en[0].toUpperCase() + f.en.slice(1);
      if (who==='m' || who==='f') en += who==='m' ? ' · to a man' : ' · to a woman';
      if (who==='man' || who==='woman') en += ' · ' + f.person;
      put(verb.id + '/' + who, {...f, en, verb:verb.id}, 'verb', 'verb:'+verb.id+':'+i);
    });
    for (const entry of state.glossaryData?.vocabulary || []) {
      put(entry.id, entry, 'word', 'vocab:' + entry.id);
    }
    for (const entry of state.glossaryData?.expressions || []) {
      put(entry.id, entry, 'phrase', 'expression:' + entry.id);
    }
    // A cue can reference an existing Arabic recording prompt or an English situation.
    scenes = [
      {title:'A morning at the office', focus:['work/I','work/she','work/he','g2-127','g3-231','9:00','go/I'],
        turns:[['morning','e2-09'],['where-work','work-office'],['When do you go to the office?','go-nine']]},
      {title:'Meet a new neighbour', focus:['live/I','live/m','live/f','g1-025','g1-093','g3-170'],
        turns:[['hello','hello-reply'],['from-where','from-serbia'],['live-where','live-ad']]},
      {title:'Getting to Arabic class', focus:['learn/I','learn/he','learn/she','Tuesday','Thursday','8:30','g2-122'],
        turns:[['What language are you learning?','learn-arabic'],['What time do you go on Tuesdays?','go-tuesday'],['And on Thursdays?','go-thursday']]},
      {title:'Plans after work', focus:['return/I','return/he','return/she','Friday','3:00 pm','4:00 pm','walk/I','g3-163'],
        turns:[['When do you usually get home?','return-four'],['What about Fridays?','friday-three'],['Where do you sometimes walk?','walk-corniche']]},
      {title:'Languages and home', focus:['speak/I','speak/m','speak/f','g2-123','g1-025','g3-159'],
        turns:[['from-where','from-australia'],['Which languages do you speak?','speak-english'],['What are you learning now?','learn-arabic']]},
      {title:'An evening on the Corniche', focus:['walk/I','ongoing-walking/man','ongoing-walking/woman','g3-161','g3-187','g3-214'],
        turns:[['evening','e2-07'],['how','fine'],['Where do you go for a walk?','walk-corniche']]},
    ];
    for (const scene of scenes) {
      scene.focus = scene.focus.filter(id => library.has(id));
      scene.turns = scene.turns.filter(([,id]) => library.has(id));
    }
  }

  function streak() {
    let count = 0, missed = 0;
    for (let d = history.days[day()] ? day() : day()-1; missed < 2; d--) {
      if (history.days[d]) count++;
      else missed++;
    }
    return count;
  }
  function due() {
    const cards = history.cards;
    return Object.keys(cards).filter(id => library.has(id) && cards[id].due <= day())
      .sort((a,b) => cards[a].due - cards[b].due || cards[b].misses - cards[a].misses);
  }
  function focusToday() {
    const wd = weekday(day());
    if (wd===1 || wd===3) return 2;
    if (wd===5) return 3;
    const week = Math.floor((day()+4)/7);
    return [0,1,4,5][(week + [0,2,4,6].indexOf(wd)) % 4];
  }
  function label() {
    return ['Sunday challenge','Tuesday class prep','Today’s practice','Thursday class prep',
      'Today’s practice','Today’s practice','Today’s practice'][weekday(day())];
  }
  function legacyReview() {
    const missed = loadCourseProgress().mistakes;
    const sprint = loadSprintProgress().cards;
    return [...library.values()].filter(x => {
      if (history.cards[x.id]) return false;
      const prior = sprint['sprint:'+x.oldKey];
      return missed[x.oldKey] || (prior?.misses && prior.due <= Date.now() && prior.level < 3);
    }).map(x=>x.id);
  }
  function plan(index, mode) {
    const scene = scenes[index];
    const tasks = [];
    const used = new Set(scene.turns.map(([,id])=>id));
    function add(ids, limit) {
      for (const id of ids) {
        if (tasks.length >= limit) break;
        if (used.has(id) || !library.has(id)) continue;
        used.add(id);
        tasks.push({id});
      }
    }
    const review = [...due(), ...legacyReview()];
    if (mode==='listen') {
      const lines = [...library.values()].filter(x=>['time','day','phrase'].includes(x.type) && !x.id.startsWith('extra-'));
      return shuffle(lines).slice(0,5).map(x=>({id:x.id, listening:true}));
    }
    if (mode==='quick') {
      add(review, 2);
      add(scene.focus, 2);
      tasks.push({id:scene.turns.at(-1)[1], cue:scene.turns.at(-1)[0]});
      return tasks;
    }
    if (mode==='daily') {
      const sunday = weekday(day())===0;
      add(review, sunday ? 7 : 4);
      if (sunday) add(shuffle(Object.keys(history.cards)), 6);
      const focus = scene.focus.slice().sort((a,b) => (history.cards[a]?.due || 0) - (history.cards[b]?.due || 0));
      if (weekday(day())===3) focus.unshift('Thursday','8:30');
      add(focus, 6);
      // Revisit a closely related verb and alternate class vocabulary and times.
      const extras = [...library.values()].filter(x=>!history.cards[x.id] && x.type==='verb');
      const group = shuffle(extras).find(x=>x.verb==='open' && COURSE_PLURAL_PEOPLE.has(x.person)) || extras[0];
      if (group) add([group.id],7);
      add(shuffle([...library.keys()].filter(id => !history.cards[id] && ['time','day','number','word'].includes(library.get(id).type))),8);
      add(shuffle([...library.keys()]),8);
      // Build after the conversation so the word bank cannot prime first recall.
      const line = scene.turns[weekday(day())===3 ? 2 : 1][1];
      for (const [cue,id] of scene.turns) tasks.push({id, cue});
      tasks.push({id:line,build:true});
      return tasks;
    }
    for (const [cue,id] of scene.turns) tasks.push({id, cue});
    return tasks;
  }
  function start(mode,index=focusToday()) {
    session = {mode,index,tasks:plan(index,mode),pos:0,results:[], retried:[],hint:0,shown:false};
    nextTask();
  }
  function rememberSession() {
    if (session.mode==='daily') history.pending = {...session,day:day()};
    save();
  }
  function nextTask() {
    session.hint = 0;
    session.shown = false;
    session.selected = [];
    const task = session.tasks[session.pos];
    if (task.build) {
      const words = library.get(task.id).translit.split(' ');
      const decoys = ['maktab','bayt','tis3a',"'aruuh","'askun"].filter(w=>!words.includes(w));
      session.tokens = shuffle([...words,...shuffle(decoys).slice(0,2)]);
    }
    rememberSession();
    renderTask();
  }
  function grade(grade) {
    const {tasks,pos,results,retried} = session;
    const task = tasks[pos], id = task.id;
    const unaided = grade==='yes' && !session.hint && !task.build;
    const first = !task.retry && !task.build;
    // Listening comprehension is tracked separately from producing Arabic.
    if (task.listening) {
      results.push({id,first,unaided});
      if (!unaided && !retried.includes(id)) {
        retried.push(id);
        tasks.push({...task,retry:true});
      }
      session.pos++;
      return session.pos < tasks.length ? nextTask() : finish();
    }
    const card = history.cards[id] ||= {wins:0,misses:0,due:day()};
    const eligible = first && card.lastMiss !== day() && card.lastWin !== day();
    const recovered = unaided && card.lastMiss < day() && card.lastMiss >= (card.lastWin ?? -1);
    if (unaided && first && card.lastWin !== day() && card.lastMiss !== day()) {
      card.wins = Math.min(3,card.wins+1);
      card.lastWin = day();
      card.due = day()+[0,1,3,7][card.wins];
    } else if (!unaided && (!task.build || grade!=='built')) {
      if (card.lastMiss !== day()) card.wins = Math.max(0,card.wins-1);
      card.lastMiss = day();
      card.misses++;
      card.due = day()+1;
      if (!retried.includes(id) && session.mode!=='chat' && !tasks.slice(pos+1).some(t=>t.id===id)) {
        retried.push(id);
        tasks.push({id, retry:true, cue:task.cue});
      }
    }
    results.push({id,first,unaided,recovered,eligible});
    session.pos++;
    if (session.pos < tasks.length) nextTask();
    else finish();
  }
  function display(content, scroll = true) {
    root.innerHTML = '<div class="da-wrap">'+content+'</div>';
    if (root.classList.contains('hidden')) show('screen-daily');
    if (scroll) window.scrollTo(0,0);
  }
  function meter(value, total) {
    return `<div class="da-track" aria-hidden="true"><i style="width:${Math.round(value/total*100)}%"></i></div>`;
  }
  function home() {
    if (!available()) { renderHome(); show('screen-home'); return; }
    if (!library) catalogue();
    history = {cards:{},days:{},best:0, ...load()};
    const pending = history.pending?.day===day() ? history.pending : null;
    const done = history.completed === day();
    const scene = scenes[pending?.index ?? focusToday()];
    const waiting = due().length;
    const count = streak();
    const last = history.days[day()];
    const practice = pending ? 'Resume · '+(pending.pos+1)+' of '+pending.tasks.length : done ? 'Practise again' : 'Start practice';
    display(`
      <div class="da-row da-brand"><div><strong>Yalla<span>.</span></strong><div>Spoken Arabic</div></div>
        ${btn('classic','All courses ↗','link')}</div>
      <article class="da-hero">
        <div class="da-kicker">${done && !pending ? 'Daily goal reached ✓' : label()}</div>
        <h1>${scene.title}</h1>
        <p>${pending ? 'Your place is saved' : 'About 8 min · 12 prompts'}</p>
        ${skyline}
        ${btn(pending?'resume':'daily',practice+arrow,'start')}
      </article>
      <div class="da-row da-shortcuts">
        ${btn('quick','<b>Quick round</b><span>2 min · 3 prompts</span>','tile')}
        ${btn('drills','<b>Class drills</b><span>Verbs, time & more</span>','tile')}
      </div>
      ${canSpeak('ar') ? btn('listen','▶ &nbsp; Listen and understand · 5 clips','sound') : ''}
      <div class="da-row da-head"><h2>My progress</h2>${btn('progress','Details ›','link')}</div>
      <div class="da-stats">
        <div><strong>${count}</strong>Day streak</div>
        <div><strong>${last?.length || 0}</strong>Recalled today</div>
        <div><strong>${waiting}</strong>Due today</div>
      </div>
      <h2>Conversations</h2>
      <div class="da-scenes">${scenes.map((s,i)=>{
        const known = s.turns.filter(([,id])=>history.cards[id]?.wins>=3).length;
        const tried = s.turns.filter(([,id])=>history.cards[id]?.wins).length;
        return btn('chat-'+i,`<div><b>${s.title}</b><small>${known===s.turns.length?'Mastered ✓': tried+' of '+s.turns.length+' replies recalled'}</small></div>${arrow}`,'scene');
      }).join('')}</div>
    `);
  }
  function progress() {
    const entries = Object.entries(history.cards).filter(([id]) => library.has(id));
    const mastered = entries.filter(([,c])=> c.wins>=3);
    const reviews = due();
    display(`${btn('home','← Today','link')}
      <h1>What’s sticking?</h1>
      <div class="da-panel"><h2>${mastered.length} mastered</h2>
        <p>Recall a reply or word without hints on three different days. Reviews come back after 1, 3 and 7 days.</p>
        <p>Best day · ${history.best} different answers recalled</p>
        <p>One missed day keeps your streak alive.</p>
      </div>
      <h2>Last seven days</h2>
      <div class="da-panel">${Array.from({length:7},(_,i)=>{
        const n = day()-i;
        const name = i===0 ? 'Today' : new Date(n*86400000).toLocaleDateString('en',{weekday:'long',timeZone:'UTC'});
        return `<div class="da-row"><span>${name}</span><b>${history.days[n]?.length || 0} recalled</b></div>`;
      }).join('')}</div>
      <h2>Ready to revisit · ${reviews.length}</h2>
      ${reviews.length ? btn('review','Review up to 8 '+arrow,'primary') : '<p>No reviews due yet.</p>'}
      <div class="da-panel">${entries.length ? entries.sort((a,b)=>a[1].due-b[1].due).map(([id,c])=>
        `<div class="da-row"><span>${esc(library.get(id).en)}</span><b>${c.wins>=3?'Mastered':c.wins+' / 3'}</b></div>`).join('') : 'Finish a round to see your first answers here.'}</div>`);
  }
  function audio(id, title) {
    if (!canSpeak('ar')) return '';
    return btn('play-'+id,'<span aria-hidden="true">▶</span> '+title,'audio');
  }
  function line(x) {
    return `<b class="da-latin">${esc(x.translit)}</b><div class="da-ar" lang="ar" dir="rtl">${esc(x.ar)}</div>`;
  }
  function renderTask(scroll=true) {
    const s=session, task=s.tasks[s.pos], item=library.get(task.id), cue=library.get(task.cue);
    const scene=scenes[s.index];
    const title = task.retry?'Try it again':task.listening?'Listen in Arabic':task.build?'Build the reply':task.cue?'Your turn':item.type==='verb'?'Recall the verb':'From memory';
    const prompt = task.listening ? `<h1>What did you hear?</h1>${audio(item.id,'Play Arabic')}` : task.cue ?
      `<div class="da-speech"><small>They say</small>${cue?line(cue)+audio(cue.id,'Listen'):esc(task.cue)}</div>
      ${s.shown || s.hint ? '<div class="da-reply">You · '+esc(item.en)+'</div>' : ''}` :
      `<h1>${esc(item.en)}</h1>`;
    let panel='', actions='';
    if (s.shown) {
      const built = task.build && s.selected.map(i=>s.tokens[i]).join(' ')===item.translit;
      panel = `<div class="da-answer"><small>${task.build?(built?'In the right order ✓':'Compare your reply'):task.cue?'One possible reply':'Course answer'}</small>
        ${task.build && !built ? '<p>'+esc(s.selected.map(i=>s.tokens[i]).join(' '))+'</p>':''}
        ${task.listening?esc(item.en):''}${line(item)}${audio(item.id,'Listen')}</div>`;
      actions = task.build ? btn(built?'built':'again','Continue '+arrow,'primary') :
        `<div class="da-guide">${s.hint?'With a hint · '+(task.listening?'try again':'back tomorrow'):'How did it go?'}</div>
        <div class="da-grades">${btn('again','Missed it','rose')}${btn('almost','Almost','sand')}${btn('yes',s.hint?'Got it':'Knew it','green')}</div>`;
    } else if (task.build) {
      const chip = i=>btn('token-'+i,esc(s.tokens[i]),'chip');
      panel=`<div class="da-slot">${s.selected.map(chip).join('') || 'Tap words in order'}</div>
        <div class="da-bank">${s.tokens.map((_,i)=>s.selected.includes(i)?'':chip(i)).join('')}</div>`;
      actions=btn('check','Check my reply','primary')+btn('skip','Show answer','link');
    } else {
      const text = item.type==='verb' ? item.translit.replace(/^\S+\s+/,'') : item.translit;
      const words = text.split(' ');
      const hint = s.hint===1 ? text.slice(0,Math.min(2,text.length-1))+'…' :
        words.map(w=>w.length>2?w.slice(0,Math.ceil(w.length/2))+'…':w).join(' ');
      panel = s.hint ? `<div class="da-hint"><small>Hint ${s.hint} of 2</small>${task.listening && s.hint===2 ? esc(item.translit) : esc(hint)}</div>` :
        `<div class="da-think">${task.cue?'Think of your reply in Arabic.':'Try it in your head first.'}</div>`;
      actions = btn('show',task.cue?'See a reply':'Reveal answer','primary')+(s.hint<2?btn('hint',s.hint?'Another hint':'Give me a hint','link'):'');
    }
    display(`
      <div class="da-row">${btn('home','← Home','link')}<b>${s.pos+1} / ${s.tasks.length}</b></div>
      ${meter(s.pos+1,s.tasks.length)}
      <div class="da-kicker">${s.mode==='review'?'Review':s.mode==='listen'?'Listening practice':scene.title}</div>
      <div class="da-task" aria-live="polite"><small>${title}</small>${prompt}${panel}</div>
      <div class="da-actions">${actions}</div>`,scroll);
    if (s.shown) root.querySelector('.da-actions').scrollIntoView({block:'nearest'});
  }

  function finish() {
    const wins = session.results.filter(r=>r.first && r.unaided);
    const today = new Set(history.days[day()] || []);
    if (session.mode!=='listen') wins.filter(r=>r.eligible).forEach(r=>today.add(r.id));
    history.days[day()] = [...today];
    const record = today.size>history.best && history.best>0;
    history.best = Math.max(history.best,today.size);
    if (session.mode==='daily') {
      delete history.pending;
      history.completed=day();
    }
    save();
    const first = session.results.filter(r=>r.first);
    if (session.mode==='listen') return display(`
      <div class="da-kicker">Listening complete ✓</div>
      <h1>${wins.length} of ${first.length} understood on your first try</h1>
      ${meter(wins.length,first.length)}
      <p>Listening counts towards your streak. Recall scores stay separate.</p>
      ${btn('home','Back to today '+arrow,'primary')}`);
    const recovered = wins.filter(r=>r.recovered).length;
    const revisits = new Set(session.results.filter(r=>history.cards[r.id]?.lastMiss===day()).map(r=>r.id)).size;
    const phrase = library.get(first.at(-1).id);
    display(`<div class="da-kicker">${record?'New personal best':'Round complete ✓'}</div>
      <h1>${wins.length} of ${first.length} recalled without help</h1>
      ${meter(wins.length,first.length)}
      <p>${recovered ? recovered+' came back to you after a previous miss. ' : ''}${revisits ? revisits+' to revisit tomorrow.' : 'You remembered every first attempt.'}</p>
      <div class="da-answer"><small>Take this with you</small>${line(phrase)}
        <p>${esc(phrase.en)}</p>${audio(phrase.id,'Listen again')}</div>
      <div class="da-actions">${btn('home','Back to today '+arrow,'primary')}${btn('progress','See progress','link')}</div>`);
  }

  function handle(event) {
    const button = event.target.closest('[data-do]');
    if (!button) return;
    const action = button.dataset.do;
    if (action.startsWith('play-')) {
      const item=library.get(action.slice(5));
      speak(item.ar,'ar',{onError:e=>{
        if (!['interrupted','canceled'].includes(e.error)) showToast('Arabic audio is unavailable on this device.');
      }});
      return;
    }
    if (window.speechSynthesis?.speaking) speechSynthesis.cancel();
    if (action==='home') return home();
    if (action==='progress') return progress();
    if (action==='classic') { renderHome(); show('screen-home'); window.scrollTo(0,0); return; }
    if (action==='drills') { openCourseScreen(); window.scrollTo(0,0); return; }
    if (action==='resume') { session=history.pending; renderTask(); return; }
    if (action==='review') {
      const tasks=due().slice(0,8).map(id=>({id}));
      if (!tasks.length) return home();
      session={mode:'review',index:0,tasks,pos:0,results:[],retried:[]};
      return nextTask();
    }
    if (action==='daily'||action==='quick'||action==='listen') return start(action);
    if (action.startsWith('chat-')) return start('chat',Number(action.slice(5)));
    if (action==='hint') session.hint++;
    if (action==='show' || action==='skip' || action==='check') {
      if (action==='check' && !session.selected.length) return showToast('Tap a word to start.');
      session.shown=true;
    }
    if (action.startsWith('token-')) {
      const i=Number(action.slice(6));
      if (session.selected.includes(i)) session.selected=session.selected.filter(n=>n!==i);
      else session.selected.push(i);
    }
    if (['yes','almost','again','built'].includes(action) && session.shown) return grade(action);
    rememberSession();
    renderTask(!action.startsWith('token-'));
  }

  function init() {
    root.addEventListener('click',handle);
    for (const id of ['course-daily','resume-daily']) document.getElementById(id).onclick=home;
  }

  // Original waterfront illustration for the daily card.
  const skyline = `<svg viewBox="0 0 360 124" class="da-sky" aria-hidden="true">
    <circle cx="269" cy="55" r="41" fill="#ffbe72"/>
    <path d="M0 94Q80 37 174 78T360 72V124H0Z" fill="#50aca3"/>
    <path fill="#287875" d="M0 91V67H27V51H40V81H66V31L90 24V69H112V58H146V85H220V74H248V64H273V83H322V54H360V110H0Z"/>
    <g fill="#103e47"><path d="M98 99Q105 41 96 6L125 21Q138 66 130 99M133 99Q153 37 136 1L162 14Q176 48 164 99M166 99Q187 60 177 32L198 44Q202 66 191 99"/>
    <path d="M0 101V87H23V76H51V86H73V65H94V96H196V85H233V77H250V95H282V72H306V50H315V42H325V51H336V75H360V105Z"/></g>
    <path stroke="#8ad5c5" d="M112 20Q123 54 115 81M151 16Q163 53 149 89M188 44L184 70" fill="none" stroke-width="2"/>
    <path d="M0 95Q98 88 176 98T360 91V124H0Z" fill="#19747a"/>
    <path stroke="#81d7be" d="M12 106h41m11 4h36m72-7h46m81 7h42m-191 8h39m-152-1h26" stroke-linecap="round" stroke-width="2"/>
    <path d="M239 101h39l-8 6h-25zM258 99V66l-17 33zM261 99V76l12 23z" fill="#ffe6b2"/>
    <path d="M210 20q6-3 11 3 3-7 10-7m-28 17q5-2 9 2 3-6 7-6" fill="none" stroke="#ffe2ac" stroke-width="2" stroke-linecap="round"/>
  </svg>`;
  return {init,home,available};
})();
