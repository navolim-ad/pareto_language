// Keep legacy recall history intact. These games measure guided practice separately.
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

  let history, library, packs, session;
  const item = id => library.get(id);
  const stat = id => history.words[id] || {};
  const today = () => history.played[day()] || [];
  const choices = list => shuffle(list.slice());
  const sound = id => canSpeak('ar') ? btn('play:'+id,'▶ Listen','audio') : '';
  const latin = id => `<b class="da-latin">${esc(item(id).word)}</b>`;
  const script = id => `<span class="da-ar" dir="rtl" lang="ar">${esc(item(id).script)}</span>`;
  function load() {
    try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; }
  }
  function save() {
    try { localStorage.setItem(key, JSON.stringify(history)); }
    catch { showToast('Your progress could not be saved on this device.'); }
  }

  function catalogue() {
    const c = state.courseData;
    library = new Map();
    function put(id, source, en=source.en, verb=false) {
      const bare = text => verb ? text.replace(/^\S+\s+/, '') : text;
      library.set(id,{en,word:bare(source.translit),script:bare(source.ar)});
    }
    for (const x of [...state.glossaryData.vocabulary,...state.glossaryData.expressions,...c.phrases]) put(x.id,x);
    for (const n of c.numbers) put('n'+n.value,n,String(n.value));
    for (const d of c.weekdays) put(d.en,d);
    for (const t of c.times) put(t.digital,t,t.digital);
    const who = {'you (man)':'m','you (woman)':'f','you (plural)':'all','man speaking':'man','woman speaking':'woman'};
    for (const v of c.verbs) for (const form of v.forms) {
      const person=who[form.person] || form.person;
      let en=form.en.charAt(0).toUpperCase()+form.en.slice(1);
      if (person==='m'||person==='f') en+=person==='m'?' · to a man':' · to a woman';
      put(v.id+'/'+person,form,en,true);
    }
    // Only offer a short gap when the target is present in the actual course line.
    // Breaks are visual puzzle tiles. Joining the tiles must give the exact course spelling.
    packs = [];
    function pack(icon,title,ids,breaks,bonus) {
      const words=ids.split(' ');
      const pieces=breaks.split(' ');
      words.forEach((id,i)=>{
        const x=item(id);
        if (!x) return;
        const parts=pieces[i].split('|');
        if (parts.join('')===x.word && parts.length>1 && !library.get(id).parts) x.parts=parts;
      });
      if (words.every(id=>item(id))) packs.push({icon,title,words,bonus});
    }
    pack('👋','Hello & thanks','g1-054 g1-077 g2-094','mar|ha|baa shuk|ran 3af|wan');
    pack('💬','Yes, no & okay','g1-062 g1-049 g2-222','na|3am laa tay|yib');
    pack('📍','Where, what & who','g1-093 g1-078 g1-058','wayn shuu miin',['where-work','g1-093']);
    pack('🏢','Around the office','g2-127 g3-170 g1-047','mak|tab bayt ktaab',['work-office','g2-127']);
    pack('🚶','I go, walk & return','go/I walk/I return/I',"'a|ruuh 'am|shii 'ar|ja3");
    pack('✏️','Work & study','work/I learn/I speak/I',"'ash|tghil 'at|3al|lam 'at|kal|lam",['learn-arabic','learn/I']);
    pack('☀️','Time of day','g3-159 g3-162 g3-161','il-|hiin il-|yawm il-|ma|saa');
    pack('🔢','One to three','n1 n2 n3','waa|hid thnayn tha|laa|tha');
    pack('🗓️','Class days & Friday','Tuesday Thursday Friday','ith-|tha|laa|tha il-|kha|miis il-|jum|3a');
    pack('🌍','Where I’m from','g1-059 g1-025 g1-038','min ba|lad ism',['from-serbia','g1-059']);
    pack('🚕','Getting around','g3-213 g3-166 g3-192','say|yaa|ra baas ma|taar');
    pack('🧭','Here & there','g1-034 g1-035 g3-187','hi|naa hi|naak ma3');
    pack('📖','Reading & writing','write/I read/I see/I',"'ak|tub 'aq|raa 'a|shuuf");
    pack('🖊️','On my desk','g1-067 g1-092 g1-060','qa|lam wa|ra|qa muf|taah');
    pack('🕓','Four to six','n4 n5 n6',"'ar|ba3a kham|sa sit|ta");
    pack('🧑‍💻','He or she works','work/I work/he work/she',"'ash|tghil yi|shtghil ti|shtghil");
    pack('💼','Talking to a colleague','work/m work/f work/I',"ti|shtghil ti|shtghl|ii 'ash|tghil",['where-work','work/m']);
    pack('📚','At class','g2-122 g2-215 g3-190','lu|gha saff mad|ra|sa');
    pack('🏠','Where we live','live/I live/m live/f',"'as|kun tis|kun tis|ku|nii",['live-where','live/m']);
    pack('🛣️','Seven to nine','n7 n8 n9','sab|3a tha|maa|niya tis|3a',['9:00','n9']);
    pack('🔑','Open & close','open/I close/I enter/I',"'af|taḥ 'a|sak|kir 'ad|khul");
    pack('👥','We, you all & they','open/we open/all open/they','ni|ftaḥ ti|fta|ḥu yi|fta|ḥu');
    pack('🎒','Learning together','learn/I learn/he learn/she',"'at|3al|lam yi|t3al|lam ti|t3al|lam");
    pack('⌚','Before & after','g3-201 g3-163 g3-164','qa|bil ba3d ba3|dayn');
    pack('🏙️','My neighbourhood','g3-214 g3-230 g3-172','shaa|ri3 shaq|qa bi|naa|ya');
    pack('🗣️','Speaking to someone','speak/I speak/m speak/f',"'at|kal|lam ti|tkal|lam ti|tkal|la|mii");
    pack('🌤️','Start of the week','Sunday Monday Wednesday','il-|a|had il-|ith|nayn il-|ar|bi|3aa');
    pack('🎯','Ten to twelve','n10 n11 n12','3a|sha|ra hda3sh thna3sh');
    pack('📋','At work','team g2-218 g3-231','fa|riiq sha|ri|ka shughl');
    pack('🛋️','Around the house','g1-048 g1-083 g1-033','kur|sii taaw|la hayt');
    pack('🧳','Go, come & live','go/I come/I live/I',"'a|ruuh 'aa|jii 'as|kun");
    pack('🕘','On the hour','n3 n4 n9',"tha|laa|tha 'ar|ba3a tis|3a",['9:00','n9']);
    pack('🌤️','Good morning','morning e2-09 g1-077','- - shuk|ran');
    pack('🌙','Good evening','evening e2-07 g1-077','- - shuk|ran');
    pack('🤝','How are you?','how g2-108 e2-05','- bi-|khayr -');
    pack('🗺️','Where are you from?','from-where from-serbia from-australia','- - -');
    const replies = {
      morning:['e2-09','Give the usual morning reply.'],
      evening:['e2-07','Give the usual evening reply.'],
      how:['g2-108','Tell them you’re fine.'],
      'from-where':['from-serbia','Tell them you’re from Serbia.'],
    };
    for (const set of packs) {
      set.reply=replies[set.words[0]];
      if (!set.bonus) continue;
      const [line,target]=set.bonus;
      if (!item(line)?.word.replace(/[?!]/g,'').split(' ').includes(item(target).word)) set.bonus=null;
    }
  }

  function streak() {
    const active = d => history.days?.[d] || history.played[d];
    let count=0,missed=0;
    for(let d=active(day())?day():day()-1; missed<2; d--) {
      if(active(d)) count++;
      else missed++;
    }
    return count;
  }
  function dueWords() {
    return Object.keys(history.words).filter(id=>item(id) && stat(id).due<=day())
      .sort((a,b)=>stat(a).due-stat(b).due || stat(b).misses-stat(a).misses);
  }
  function recommend() {
    const due=dueWords();
    const ids = packs.map((_,i)=>i);
    const unseen = ids.filter(i=>!history.rounds[i]);
    // Start from familiar material, including on class days. A missed item takes priority.
    if (due.length) {
      const relevant=ids.filter(i=>packs[i].words.includes(due[0]));
      if (relevant.length) return relevant.sort((a,b)=>packs[b].words.filter(id=>due.includes(id)).length-packs[a].words.filter(id=>due.includes(id)).length)[0];
    }
    if (unseen.length) return unseen[0];
    return ids.sort((a,b)=>history.rounds[a]-history.rounds[b])[0];
  }
  function display(html,scroll=true) {
    root.innerHTML='<div class="da-wrap">'+html+'</div>';
    if(root.classList.contains('hidden')) show('screen-daily');
    if(scroll) window.scrollTo(0,0);
  }
  function meter(n,total) {
    return `<div class="da-track" aria-hidden="true"><i style="width:${Math.round(n/total*100)}%"></i></div>`;
  }
  function home() {
    if(!available()) { renderHome();show('screen-home');return; }
    if(!library) catalogue();
    history={words:{},played:{},rounds:{},...load()};
    const pending=history.game?.date===day() && history.game.version===1 ? history.game : null;
    const index=pending?.index ?? recommend(), set=packs[index];
    const due=dueWords();
    const practice=pending?'Resume round':history.rounds[index]?'Play again':'Start playing';
    const lead=pending?'Your place is saved':set.words.map(id=>item(id).word).join('  ·  ');
    display(`
      <div class="da-row da-brand"><div><strong>Yalla<span>.</span></strong><div>Spoken Arabic</div></div>
        ${btn('classic','All courses ↗','link')}</div>
      <article class="da-hero">
        <div class="da-kicker">${pending?'Continue':due.length?'Ready to revisit':'Three words · 3 min'}</div>
        <h1>${set.title}</h1><p>${esc(lead)}</p>
        ${skyline}
        ${btn(pending?'resume':'daily',practice+arrow,'start')}
      </article>
      <div class="da-row da-shortcuts">
        ${btn('quick','<b>Quick match</b><span>3 pairs · 1 min</span>','tile')}
        ${btn('drills','<b>Class drills</b><span>Verbs, time & more</span>','tile')}
      </div>
      ${canSpeak('ar')?btn('listen','▶ &nbsp; Listen & pick · 3 words','sound'):''}
      <div class="da-row da-head"><h2>My progress</h2>${btn('progress','Details ›','link')}</div>
      <div class="da-stats">
        <div><strong>${streak()}</strong>Day streak</div>
        <div><strong>${today().length}</strong>Practised today</div>
        <div><strong>${due.length}</strong>Due today</div>
      </div>
      <h2>Pick a topic</h2>
      <div class="da-scenes">${topicRows(false)}</div>
      <h2>Mini conversations</h2>
      <div class="da-scenes">${topicRows(true)}</div>
    `);
  }
  function topicRows(conversations) {
    return packs.map((p,i)=>{
      if(Boolean(p.reply)!==conversations) return '';
      const known=p.words.filter(id=>stat(id).level>=3).length;
      const sub=known===3?'All three strong ✓':history.rounds[i]?known+' of 3 strong':p.reply?'3 expressions':'3 words';
      return btn('set:'+i,`<span aria-hidden="true">${p.icon}</span><span><b>${p.title}</b><small>${sub}</small></span>${arrow}`,'scene');
    }).join('');
  }
  function progress() {
    const ids=Object.keys(history.words).filter(id=>item(id));
    const due=dueWords();
    display(`${btn('home','← Today','link')}
      <h1>Your word collection</h1>
      <div class="da-panel"><h2>${ids.filter(id=>stat(id).level>=3).length} strong · ${ids.length} practised</h2>
      <p>A word gets stronger when you pick or build it correctly without help on different days. Missed words come back tomorrow.</p>
      <p>One missed day keeps your streak alive.</p></div>
      ${due.length?btn('daily','Review a set '+arrow,'primary'):''}
      <h2>Last seven days</h2>
      <div class="da-panel">${Array.from({length:7},(_,i)=>{
        const n=day()-i;
        const label=i?new Date(n*86400000).toLocaleDateString('en',{weekday:'long',timeZone:'UTC'}):'Today';
        return `<div class="da-row"><span>${label}</span><b>${history.played[n]?.length||0} words</b></div>`;
      }).join('')}</div>
      ${history.best?`<p>Previous recall mode · best day ${history.best} answers</p>`:''}
      <div class="da-panel">${ids.length?ids.sort((a,b)=>stat(a).due-stat(b).due).map(id=>
        `<div class="da-row"><span>${esc(item(id).en)}<small>${esc(item(id).word)}</small></span><b>${stat(id).level>=3?'Strong':stat(id).level+' / 3'}</b></div>`
      ).join(''):'Play your first set to start collecting words.'}</div>`);
  }

  function start(index,mode) {
    const words=packs[index].words;
    const tasks=[{kind:'meet'}];
    if(mode!=='listen') {
      const left=choices(words),right=choices(words);
      if(left.every((id,i)=>id===right[i])) right.push(right.shift());
      tasks.push({kind:'match',left,right,matched:[]});
    }
    if(mode!=='quick') {
      for (const id of choices(words)) tasks.push({kind:mode==='listen'?'listen':'pick',id});
      if(mode!=='listen') {
        for (const id of choices(words)) tasks.push({kind:item(id).parts?'build':'meaning',id});
      }
    }
    session={version:1,date:day(),mode,index,tasks,pos:0,missed:[],helped:[],hits:[],chain:0};
    prepare();
  }
  function storeGame() {
    if(session.mode==='daily') history.game=JSON.parse(JSON.stringify(session));
    save();
  }
  function prepare() {
    const s=session,t=s.tasks[s.pos],set=packs[s.index];
    if(t.kind==='build') {
      const original=item(t.id).parts;
      const spare=choices(set.words).flatMap(id=>item(id).parts || [item(id).word])
        .find(piece=>!original.includes(piece) && piece.length<=5);
      t.tiles=choices(spare?[...original,spare]:original);
      t.picked=[];
    }
    if(t.id) t.options=choices(set.words);
    storeGame();
    render();
  }
  function next() {
    const s=session,t=s.tasks[s.pos],set=packs[s.index];
    if(t.kind!=='meet' && !t.done) return;
    if(++s.pos<s.tasks.length) return prepare();
    if(s.mode==='daily' && !s.extension) {
      s.extension=true;
      for(const id of new Set([...s.missed,...s.helped])) {
        s.tasks.push({kind:'pick',id,retry:true});
      }
      if(!s.missed.length && !s.helped.length && set.bonus) {
        const [line,id]=set.bonus;
        s.tasks.push({kind:'gap',id,line});
      }
      if(!s.missed.length && !s.helped.length && set.reply) {
        const [id,prompt]=set.reply;
        s.tasks.push({kind:'reply',id,prompt,cue:set.words[0]});
      }
      if(s.pos<s.tasks.length) return prepare();
    }
    finish();
  }
  function flag(id,list) {
    if(!list.includes(id)) list.push(id);
  }
  function mistake(id) {
    flag(id,session.missed);
    session.chain=0;
  }
  function solved(t,id) {
    t.done=true;
    t.error='';
    if(!t.assisted && !t.retry && !t.line && !t.cue) {
      flag(id,session.hits);
      session.chain++;
    }
  }
  function finish() {
    const s=session,set=packs[s.index];
    const practised=new Set(today());
    let strengthened=0;
    for(const id of set.words) {
      practised.add(id);
      const card=history.words[id] ||= {level:0,misses:0,due:day()+1};
      if(s.missed.includes(id) || s.helped.includes(id)) {
        card.misses++;
        card.lastMiss=day();
        card.due=day()+1;
      } else if(s.mode==='daily' && s.hits.includes(id) && card.lastWin!==day() && card.lastMiss!==day()) {
        card.lastWin=day();
        card.level=Math.min(3,card.level+1);
        card.due=day()+[0,1,3,7][card.level];
        strengthened++;
      }
    }
    history.played[day()]=[...practised];
    if(s.mode==='daily') {
      history.rounds[s.index]=Date.now();
      delete history.game;
    }
    save();
    const extra=s.missed.length||s.helped.length;
    const score= set.words.filter(id=>!s.missed.includes(id)&&!s.helped.includes(id)).length;
    const nextIndex=recommend();
    display(`<div class="da-kicker">${set.icon} &nbsp; ${set.title}</div>
      <h1>${s.mode==='quick'?'All three matched!':s.mode==='listen'?'Listening complete!':'Set complete!'}</h1>
      <p>${score} of 3 without a slip or hint. ${extra?'The tricky ones come back tomorrow.':strengthened?'You strengthened '+strengthened+' of 3.':'Keep going when you’re ready.'}</p>
      ${deck(set,true)}
      ${s.mode==='daily'?btn('set:'+nextIndex,'Next · '+packs[nextIndex].title+arrow,'primary'):''}
      ${btn('repeat','Play this set again','sound')}
      ${btn('home','Back to today','link')}`);
  }
  function deck(set,results=false) {
    return `<div class="da-deck">${set.words.map((id,i)=>{
      const revisit=results && (session.missed.includes(id)||session.helped.includes(id));
      return `<div class="da-word color-${i}">
        <div><div class="da-english">${esc(item(id).en)}</div>${latin(id)}${script(id)}
        ${revisit?'<small>Revisit tomorrow</small>':''}</div>${sound(id)}</div>`;
    }).join('')}</div>`;
  }
  function match(t) {
    const column=side=>`<div class="da-column">${t[side].map(id=>{
      const selected=t[side+'Id']===id;
      const done=t.matched.includes(id);
      const text=side==='left'?esc(item(id).en):esc(item(id).word);
      return `<button class="da-pair ${done?'paired':selected?'selected':''}" data-do="${side}:${id}" aria-pressed="${selected}" ${done?'disabled':''}>${done?'✓ ':''}${text}</button>`;
    }).join('')}</div>`;
    return `<h1>Find the pairs</h1><p>Tap an English word and its Arabic match.</p>
      <div class="da-board">${column('left')}${column('right')}</div>
      <div class="da-row"><b>${t.matched.length} / 3 matched</b>${t.done?'':btn('hint','Show a pair','link')}</div>`;
  }
  function selectPair(t,side,id) {
    if(t.matched.includes(id)) return;
    t.error='';
    t[side+'Id']=t[side+'Id']===id?null:id;
    if(t.leftId && t.rightId) {
      if(t.leftId===t.rightId) {
        t.matched.push(t.leftId);
        t.done=t.matched.length===3;
      } else {
        t.error=esc(item(t.rightId).word)+' means “'+esc(item(t.rightId).en)+'”. Try again.';
        mistake(t.leftId);
        mistake(t.rightId);
      }
      t.leftId=t.rightId=null;
    }
  }
  function tileGame(t) {
    const parts=item(t.id).parts;
    const chip=i=>btn('tile:'+i,esc(t.tiles[i]),'chip');
    return `<h1>${esc(item(t.id).en)}</h1>
      <p>Tap the pieces to make one word.</p>
      <div class="da-slot">${parts.map((_,k)=>k<t.picked.length?chip(t.picked[k]):'<span class="da-blank">…</span>').join('')}</div>
      <div class="da-bank">${t.tiles.map((_,i)=>t.picked.includes(i)?'':chip(i)).join('')}</div>`;
  }
  function selectTile(t,i) {
    t.error='';
    const prev=t.picked.indexOf(i);
    if(prev!==-1) {t.picked.splice(prev);return;}
    const parts=item(t.id).parts;
    if(t.tiles[i]!==parts[t.picked.length]) {
      t.assisted=true;
      mistake(t.id);
      t.error='Try a different piece. The next is <b>'+esc(parts[t.picked.length])+'</b>.';
      return;
    }
    t.picked.push(i);
    if(t.picked.length===parts.length) solved(t,t.id);
  }
  function showHint(t) {
    if (t.kind==='match') {
      const id=t.leftId || t.rightId || t.left.find(k=>!t.matched.includes(k));
      flag(id,session.helped);
      t.leftId=id;
      t.rightId=null;
      t.error=esc(item(id).en)+' · '+esc(item(id).word);
    } else {
      t.assisted=true;
      flag(t.id,session.helped);
      t.error=t.kind==='build'?'Next piece · '+esc(item(t.id).parts[t.picked.length]):
        esc(item(t.id).en)+' · '+esc(item(t.id).word);
    }
  }
  function question(t) {
    const english=t.kind==='meaning'||t.kind==='listen';
    let title=`<small>Choose the Arabic word</small><h1>${esc(item(t.id).en)}</h1>`;
    if(t.kind==='meaning') title=`<small>Choose the meaning</small><h1>${esc(item(t.id).word)}</h1>${script(t.id)}${sound(t.id)}`;
    if(t.kind==='listen') title=`<h1>What did you hear?</h1>${sound(t.id)}`;
    if(t.kind==='reply') title=`<small>They say</small>${latin(t.cue)}${sound(t.cue)}<b>${esc(t.prompt)}</b>`;
    if(t.kind==='gap') {
      const gap=item(t.line).word.split(' ').map(w=>w.replace(/[?!]/g,'')===item(t.id).word?w.replace(item(t.id).word,'___'):w).join(' ');
      title=`<small>Bonus · one missing word</small><h1>${esc(item(t.line).en)}</h1><b class="da-latin">${esc(gap)}</b>`;
    }
    return `<div class="da-cue">${title}</div><div class="da-choices">${t.options.map(id=>{
      const wrong=t.wrong?.includes(id);
      const answer=english?esc(item(id).en):esc(item(id).word);
      return `<button data-do="pick:${id}" class="da-option" ${wrong?'disabled':''}>${answer}${wrong?' ×':''}</button>`;
    }).join('')}</div>`;
  }
  function pick(t,id) {
    if(t.kind==='listen' && !t.listened && !t.assisted) {
      t.error='Tap Listen first, or use a hint.';
      return;
    }
    if(id===t.id) return solved(t,id);
    t.assisted=true;
    mistake(t.id);
    (t.wrong ||= []).push(id);
    t.error=esc(item(id).word)+' means “'+esc(item(id).en)+'”. Try again.';
  }
  function render() {
    const s=session,t=s.tasks[s.pos],set=packs[s.index];
    const nav=`<div class="da-row">${btn('home','← Home','link')}<b>${set.icon} &nbsp;${set.title}</b></div>`;
    const step=t.kind==='meet'?'Meet your three words':t.retry?'One more go':t.line||t.cue?'Optional bonus':'Round '+s.pos+' of '+(s.tasks.length-1);
    let body='',actions='';
    if(t.kind==='meet') {
      body=deck(set);
      actions=btn('next',(s.mode==='listen'?'Listen & pick':'Match the pairs')+arrow,'primary');
    } else if(t.done && t.kind!=='match') {
      const id=t.line || t.id;
      body=`<div class="da-success"><div class="da-kicker">${t.assisted?'Got it ✓':s.chain>1 && !t.retry && !t.line?s.chain+' in a row!':'That’s right ✓'}</div>
        <h1>${esc(item(id).en)}</h1>${latin(id)}${script(id)}${sound(id)}</div>`;
    } else if(t.kind==='match') body=match(t);
    else body=t.kind==='build'?tileGame(t):question(t);
    const extra=s.mode==='daily' && !s.extension && (s.missed.length || s.helped.length || set.bonus || set.reply);
    if(t.done) actions=btn('next',(s.pos===s.tasks.length-1 && !extra?'Finish':'Continue')+arrow,'primary');
    else if(t.kind!=='meet' && t.kind!=='match') actions=btn('hint','Help me','link')+(t.line||t.cue?btn('skip','Skip bonus','link'):'');
    display(nav+meter(s.pos,s.tasks.length-1)+`
      <div class="da-row da-label"><b>${step}</b>${s.chain>=2?'<span>🔥 '+s.chain+'</span>':''}</div>
      ${body}
      <div role="status" aria-live="polite">${t.error?'<div class="da-tip">'+t.error+'</div>':''}</div>
      <div class="da-controls">${actions}</div>`,true);
  }
  function handle(event) {
    const button=event.target.closest('[data-do]');
    if(!button || button.disabled) return;
    const [action,...args]=button.dataset.do.split(':');
    const id=args.join(':');
    const t=session?.tasks[session.pos];
    if(action==='play') {
      if(t?.kind==='listen' && !t.done) t.listened=true;
      speak(item(id).script,'ar',{onError:e=>{
        if(['interrupted','canceled'].includes(e.error)) return;
        if(t?.kind==='listen' && session.tasks[session.pos]===t && !t.done && !root.classList.contains('hidden')) {
          t.assisted=true;
          t.error='Audio unavailable. Match this word · '+esc(item(id).word);
          flag(id,session.helped);
          render();
        } else showToast('Arabic audio is unavailable on this device.');
      }});
      return;
    }
    if (window.speechSynthesis?.speaking) speechSynthesis.cancel();
    if(action==='home') return home();
    if(action==='classic') {renderHome();show('screen-home');window.scrollTo(0,0);return;}
    if(action==='drills') {openCourseScreen();window.scrollTo(0,0);return;}
    if(action==='progress') return progress();
    if(action==='resume') {session=history.game;return render();}
    if(action==='daily') return start(recommend(),'daily');
    if(action==='set') return start(Number(id),'daily');
    if(action==='repeat') return start(session.index,session.mode);
    if(action==='quick'||action==='listen') return start(recommend(),action);
    if(action==='next') return next();
    if(!t || t.done) return;
    if(action==='skip' && (t.line||t.cue)) return finish();
    if(action==='hint') showHint(t);
    if(action==='left'||action==='right') selectPair(t,action,id);
    if(action==='tile') selectTile(t,Number(id));
    if(action==='pick') pick(t,id);
    storeGame();
    render();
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
