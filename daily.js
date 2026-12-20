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

  // Level 2, printed p.64 and pp.144–150. Pair each colour with the two
  // objects used in the lesson. Keep both forms separate in spaced review.
  const colours = [
    ['red','#eb303b',"'ahmar",'أحمر','hamraa','حمراء'],
    ['blue','#1765ed',"'azraq",'أزرق','zarqaa','زرقاء'],
    ['green','#189847',"'akhdar",'أخضر','khadraa','خضراء'],
    ['yellow','#ffdc19',"'asfar",'أصفر','safraa','صفراء'],
    ['black','#16191f',"'aswad",'أسود','sawdaa','سوداء'],
    ['white','#ffffff',"'abyad",'أبيض','baydaa','بيضاء'],
    ['purple','#803dc2','banafsajii','بنفسجي','banafsajiyya','بنفسجية'],
    ['orange','#ff8219','burtuqaalii','برتقالي','burtuqaaliyya','برتقالية'],
    ['pink','#ff8bc2','zahrii','زهري','zahriyya','زهرية'],
    ['grey','#959da7','ramaadii','رمادي','ramaadiyya','رمادية'],
    ['brown','#864525','bunnii','بنّي','bunniyya','بنّية'],
    ['gold','#d6a11d','zahabii','ذهبي','zahabiyya','ذهبية'],
  ];
  // Level 2 glossary, printed pp.139–140, 144–150 and 152.
  const moreWords = [
    ['price','price','si3r','سعر'],['money','money','fluus','فلوس'],['dirham','dirham','dirham','درهم'],
    ['shop','shop','mahall','محلّ'],['howMuch','How much?','bi-kam','بكم؟'],['manyThanks','Thank you very much','shukran jaziilan','شكراً جزيلاً'],
    ['shirt','shirt','qamiis','قميص'],['suit','suit','badla','بدلة'],['display','shop window','vitrina','فترينا'],
    ['parents','parents',"'ahl",'أهل'],['children','children',"'awlaad",'أولاد'],['relatives','relatives',"'aqaarib",'أقارب'],
    ['grandpa','grandfather','jadd','جدّ'],['grandma','grandmother','jadda','جدّة'],['siblings','brothers & sisters',"'ikhwa",'إخوة'],
    ['project','project','mashruu3','مشروع'],['appointment','appointment','maw3id','موعد'],['contract','contract','3aqd','عقد'],
    ['clinic','clinic','3iyaada','عيادة'],['hospital','hospital','mustashfaa','مستشفى'],['pharmacy','pharmacy','saydaliyya','صيدلية'],
    ['medicine','medicine','dawaa','دواء'],['pain','pain','waja3','وجع'],['head','head','raas','راس'],
    ['colour','colour','lawn','لون'],['light','light shade','faatih','فاتح'],['dark','dark shade','ghaamiq','غامق'],
    ['film','film','film','فيلم'],['sports','sports','riyaada','رياضة'],['news','news',"'akhbaar",'أخبار'],
  ];
  const groups={numbers:'Numbers',colours:'Colours',words:'Everyday words'};
  function catalogue() {
    const c = state.courseData;
    library = new Map();
    function put(id, source, en=source.en, verb=false) {
      const bare = text => verb ? text.replace(/^\S+\s+/, '') : text;
      library.set(id,{en,word:bare(source.translit),script:bare(source.ar)});
    }
    for (const x of [...state.glossaryData.vocabulary,...state.glossaryData.expressions,...c.phrases]) put(x.id,x);
    for (const n of c.numbers) put('n'+n.value,n,String(n.value));
    for (const n of generatedNumberAnswers(c)) {
      put('n'+n.en,n);
      const [unit,tens]=n.translit.split(' w ');
      item('n'+n.en).parts=[unit,' w ',tens];
    }
    // Only the exact higher values listed on pp.137 and 150.
    for(const [n,translit,ar] of [
      [200,'miitayn','ميتين'],[300,'thalaath-miyya','ثلاثمية'],[400,'arba3-miyya','أربعمية'],[500,'khams-miyya','خمسمية'],
      [1000,"'alf",'ألف'],[2000,"'alfayn",'ألفين'],[3000,"thalaath 'aalaaf",'ثلاثة آلاف'],
      [4000,"'arba3t 'aalaaf",'أربعة آلاف'],[5000,"khamst 'aalaaf",'خمسة آلاف'],
    ]) put('n'+n,{en:String(n),translit,ar});
    for(const [id,en,translit,ar] of moreWords) put(id,{en,translit,ar});
    for(const [name,fill,m,ma,f,fa] of colours) {
      for(const [object,translit,ar,other] of [['pen',m,ma,'car'],['car',f,fa,'pen']]) {
        const id=object+'-'+name;
        put(id,{en:name+' · '+object,translit,ar});
        Object.assign(item(id),{fill,object,name,other:other+'-'+name});
      }
    }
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
    let group;
    function pack(icon,title,ids,breaks='- - -',bonus) {
      const words=ids.split(' ');
      const pieces=breaks.split(' ');
      words.forEach((id,i)=>{
        const x=item(id);
        if (!x) return;
        const parts=pieces[i].split('|');
        if (parts.join('')===x.word && parts.length>1 && !library.get(id).parts) x.parts=parts;
      });
      if (words.every(id=>item(id))) packs.push({icon,title,words,bonus,group});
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
    // Append only. Saved rounds refer to pack positions.
    pack('🕰️','Quarter past, half past, quarter to','2:15 2:30 2:45','- - -');
    group='colours';
    for(const object of ['pen','car']) {
      for(let i=0;i<colours.length;i+=3) {
        const names=colours.slice(i,i+3).map(c=>c[0]);
        pack(object==='pen'?'🖊️':'🚗',(object==='pen'?'Pen':'Car')+' · '+names.join(', '),names.map(name=>object+'-'+name).join(' '));
      }
    }
    pack('🎨','Light & dark','colour light dark','lawn faa|tih ghaa|miq');
    group='words';
    pack('🛍️','At the shop','shop howMuch manyThanks','ma|hall bi-|kam -');
    pack('💵','Paying in dirhams','money price dirham','fluus si3r dir|ham');
    pack('👔','In the window','shirt suit display','qa|miis bad|la vi|tri|na');
    pack('👨‍👩‍👧','My family','parents children relatives',"'ahl 'aw|laad 'a|qaa|rib");
    pack('🌳','Family tree','grandpa grandma siblings',"jadd jad|da 'ikh|wa");
    pack('📆','Work plans','project appointment contract','mash|ruu3 maw|3id 3aqd');
    pack('🏥','Finding care','clinic hospital pharmacy','3i|yaa|da mus|tash|faa say|da|liy|ya');
    pack('🩺','At the doctor’s','head pain medicine','raas wa|ja3 da|waa');
    pack('🎬','After work','sports film news',"ri|yaa|da film 'akh|baar");
    pack('📍','Giving directions','g3-183 g3-184 g3-202','janb khalf qid|daam');
    pack('🚆','At the station','g3-191 g3-203 g3-233','ma|hat|ta qi|taar tay|yaa|ra');
    pack('🚪','Inside a building','g2-126 g2-128 g2-113','mad|khal ma|marr ham|mam');
    pack('🤲','What I have','g3-148 g3-146 g3-149','3in|dii 3in|dak 3in|dik');
    pack('💬','Quick replies','e1-09 e2-04 g3-198','tab|3an - mum|kin');
    pack('🧭','Around town','g1-045 g3-151 g1-052','kha|rii|ta 3in|waan ma|dii|na');
    pack('📝','Study, know & like','study/I know/I like/I',"'ad|rus 'a3|rif 'a|ḥibb");
    pack('🌅','Getting ready','get-up/I take/I go-out/I',"'a|quum 'aa|khud 'aṭ|la3");
    pack('🚶','On my way','ongoing-going/man ongoing-coming/man ongoing-walking/man','raa|yih jaa|yii maa|shii');
    pack('📖','In my notebook','g1-027 g1-072 g1-046','daf|tar saf|ha kil|ma');
    pack('👍','A little or a lot','g2-219 g2-119 g3-186','shu|way ktiir kull');
    group='numbers';
    for(const p of packs) if(p.words.every(id=>/^n\d+$/.test(id))) p.group=group;
    pack('🔢','Zero, one & two','n0 n1 n2');
    pack('🔢','13 – 15','n13 n14 n15',"tha|lat|ta3sh 'ar|ba3|ta3sh khams|ta3sh");
    pack('🔢','16 – 18','n16 n17 n18','sit|ta3sh sa|ba3|ta3sh tha|maan|ta3sh');
    pack('🔢','19, 20 & 21','n19 n20 n21','ti|sa3|ta3sh 3ish|riin -');
    pack('💵','20, 30 & 40','n20 n30 n40',"3ish|riin tha|laa|thiin 'arb|3iin");
    pack('💵','50, 60 & 70','n50 n60 n70','kham|siin sit|tiin sab|3iin');
    pack('💵','80, 90 & 100','n80 n90 n100','tha|maa|niin tis|3iin miy|ya');
    pack('💵','100, 200 & 300','n100 n200 n300');
    pack('💵','300, 400 & 500','n300 n400 n500');
    pack('💵','1,000 to 3,000','n1000 n2000 n3000');
    pack('💵','3,000 to 5,000','n3000 n4000 n5000');
    for(let tens=20;tens<100;tens+=10) for(let n=tens+1;n<tens+10;n+=3) {
      pack('🔢',n+' – '+(n+2),'n'+n+' n'+(n+1)+' n'+(n+2));
    }
    // Same three targets across the illustrated shop visit. The red pen
    // example and its location come from the worked example on p.64.
    group='shop';
    pack('🛍️','A shop in Abu Dhabi','pen-red howMuch n25');
    put('red-pen',{en:'The pen is red',translit:"'il-qalam 'ahmar",ar:'القلم أحمر'});
    put('pen-table',{en:'The pen on the table is red',translit:"'il qalam 'illii 3alat-taawla 'ahmar",ar:'القلم اللي على الطاولة أحمر'});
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

  // Visual cues are shared by the word cards and picture quiz. Shapes stay
  // legible at rest when the device requests reduced motion.
  const art = {
    'g1-054':`<g class="wave"><path fill="#ffb96a" d="M75 76 52 54Q44 45 53 41L69 50 57 20Q56 13 63 13L79 43 76 10Q79 3 85 8L91 41 94 14Q100 8 104 15L104 45 112 28Q120 23 122 32L118 61Q115 75 104 82L104 89H75Z"/>
      <path d="M69 50Q88 54 86 69"/></g><path d="M41 17Q30 26 33 39M49 24Q42 30 44 34M130 47Q132 57 126 63"/>`,
    'g1-077':`<g class="pulse"><path fill="#fa806d" d="M86 80C63 64 35 49 46 25Q63 4 86 26Q109 4 126 25C137 49 109 64 86 80Z"/></g>
      <path d="M32 13V29M24 21H40M143 60V78M134 69H152" stroke="#de8535"/>`,
    'g2-094':`<path fill="#fff" d="M25 38Q25 12 50 12H125Q150 12 150 38V46Q150 70 125 70H73L48 86V70Q25 70 25 46Z"/>
      <g class="pulse" fill="#146b64"><circle cx="67" cy="42" r="4"/><circle cx="87" cy="42" r="4"/><circle cx="107" cy="42" r="4"/></g>`,
    'g2-127':`<rect x="25" y="59" width="122" height="9" rx="2" fill="#ffc56f"/><path d="M33 70V86M139 70V86M77 48V58M61 58H93"/>
      <rect x="40" y="12" width="75" height="36" rx="4" fill="#93dacf"/><path d="M52 25H74M52 34H91" stroke="white"/>
      <path fill="#ff8666" d="M123 58V40H138V58Z"/><path d="M138 43Q152 45 138 54"/>`,
    'g3-170':`<path fill="#ffedc3" d="M44 41H128V84H44Z"/><path fill="#ef876e" d="M30 45L86 6 142 45Z"/>
      <path d="M75 83V55H96V83" fill="#1c827b"/><path d="M54 57H65V67H54ZM106 57H117V67H106Z" fill="#88cac6"/>`,
    'g1-047':`<path fill="#feb868" d="M25 20H147V83Q104 74 86 84Q53 74 25 83Z"/>
      <path fill="white" d="M86 23Q105 8 140 13V73Q108 67 86 81Q64 67 32 73V13Q67 8 86 23V81"/>
      <path stroke="#4a938a" d="M43 30L73 34M43 42L73 46M43 54L62 57M99 34L128 30M99 46L128 42"/>`,
    'g3-213':`<g class="ride"><path fill="#ff9b68" d="M25 68V48L44 44 61 22H108L125 44 146 50V68Z"/>
      <path fill="#d8f1ed" d="M54 43L66 28H105L115 43ZM84 28V43"/><path d="M135 54H143" stroke="white"/>
      <circle cx="51" cy="68" r="11" fill="#fff"/><circle cx="120" cy="68" r="11" fill="#fff"/></g>`,
    'g3-166':`<g class="ride"><rect fill="#ffd171" x="21" y="13" width="130" height="56" rx="9"/>
      <path d="M31 23H111V45H31ZM121 23H151V45H121ZM51 23V45M71 23V45M91 23V45" fill="#d1f1fb"/>
      <circle cx="46" cy="69" r="10" fill="white"/><circle cx="125" cy="69" r="10" fill="white"/></g>`,
    'g3-192':`<path fill="#fff" d="M20 80V54H91V80ZM102 80L96 38H120L116 80ZM88 38L84 24H133L129 38Z"/>
      <path d="M32 65H78M107 24V12"/><path class="takeoff" d="M22 31L35 36 67 19 73 12 63 12 51 18 29 12 23 16 40 25 33 30 24 25Z" fill="#ff9f69"/>`,
  };
  function pen(fill) {
    return `<g class="pop"><path fill="${fill}" d="M29 64L121 13Q137 7 142 24L48 77 23 79Z"/>
      <path fill="#ffdc9c" d="M29 64L48 77 23 79Z"/><path d="M106 21L119 37M84 22L119 3 125 11"/>
      <path stroke="#fff" opacity=".6" d="M51 60L101 32"/></g>`;
  }
  function priceTag(n) {
    return `<g class="pop"><path fill="#ffdf93" d="M9 45L32 12H154V78H32Z"/><circle cx="32" cy="45" r="5" fill="white"/>
      <text x="96" y="58" stroke="none" fill="#14393e" font-size="39" font-weight="750" text-anchor="middle">${n}</text></g>`;
  }
  function picture(id) {
    let shape=art[id];
    const colour=item(id);
    if(colour?.fill) shape=colour.object==='pen'?pen(colour.fill):art['g3-213'].replace('#ff9b68',colour.fill);
    if(id==='g1-067') shape=pen('#28bba8');
    if(id==='g1-092') shape='<path fill="#fff" d="M50 7H108L125 24V85H50Z"/><path d="M108 7V24H125M64 36H109M64 49H109M64 62H92"/>';
    if(id==='g1-060') shape='<path fill="#ffcd52" fill-rule="evenodd" d="M62 11A34 34 0 1 0 94 56H111V70H124V56H133V65H146V36H94A34 34 0 0 0 62 11ZM52 35A10 10 0 1 1 52 55A10 10 0 1 1 52 35"/>';
    if (['go/I','return/I','walk/I'].includes(id)) {
      const person=`<circle cx="86" cy="22" r="9" fill="#ffbf72"/>
        <path d="M83 37L77 55" stroke="#11796d" stroke-width="13"/>
        <path class="stride" d="M78 55L94 65 99 81M78 55L68 75 53 75" stroke-width="6"/>
        <path d="M66 54L71 41 81 38 93 50 106 47" stroke-width="5"/>`;
      shape=id==='walk/I' ? `<path d="M33 83H138M24 47H49M32 56H49" stroke="#609c92"/>${person}` :
        `<path fill="#ffcf81" d="M10 45L36 23 62 45H57V80H15V45Z"/><path fill="white" d="M28 80V57H43V80"/>
        <g class="${id==='go/I'?'outward':'homeward'}"><path d="M76 49H154M${id==='go/I'?'140 35L154 49 140 63':'90 35L76 49 90 63'}" stroke="#11796d" stroke-width="7"/></g>`;
    }
    if(/^n\d+$/.test(id)) {
      const n=Number(id.slice(1));
      const cols=n<=6?3:4, rows=Math.ceil(n/cols);
      shape=n===0||n>12?priceTag(n):Array.from({length:n},(_,i)=>{
        const x=86+(i%cols-(Math.min(n,cols)-1)/2)*29;
        const y=46+(Math.floor(i/cols)-(rows-1)/2)*27;
        return `<circle class="pop" style="animation-delay:${i*65}ms" cx="${x}" cy="${y}" r="10" fill="${i%2?'#ffbc60':'#4cc3af'}"/>`;
      }).join('');
    }
    if(['2:15','2:30','2:45'].includes(id)) {
      const minute=Number(id.slice(2));
      shape=`<circle cx="86" cy="46" r="41" fill="#fff"/>
        ${Array.from({length:12},(_,i)=>`<path transform="rotate(${i*30} 86 46)" d="M86 11v4"/>`).join('')}
        <path transform="rotate(${60+minute/2} 86 46)" d="M86 46V24" stroke-width="6"/>
        <g transform="rotate(${minute*6} 86 46)"><path class="minute" style="--start:-${minute*6}deg" stroke="#d95836" stroke-width="4" d="M86 46V15"/></g>
        <circle cx="86" cy="46" r="3" fill="#183c43"/>`;
    }
    if(['open/I','close/I','enter/I'].includes(id)) {
      const closed=id==='close/I';
      shape=`<path d="M51 85V8H119V85H51Z" fill="#fff6d5"/>
        <g class="${closed?'closing':'opening'}"><rect x="52" y="9" width="${closed?66:19}" height="75" fill="#60beac"/>
        <circle cx="${closed?107:64}" cy="49" r="3" fill="#ffce68"/></g>
        ${id==='enter/I'?'<path class="enter" d="M85 72V29M73 41L85 29 97 41" stroke="#135958" stroke-width="6"/>':''}`;
    }
    if(!shape) return '';
    return `<svg class="da-art" aria-hidden="true" viewBox="0 0 172 92">
      <ellipse cx="86" cy="84" rx="65" ry="5" fill="#135958" opacity=".12"/>
      <g stroke="#183f45" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none">${shape}</g></svg>`;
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
  function reviewIndex(due) {
    return packs.findIndex(p=>p.words.includes(due[0]));
  }
  function recommend() {
    const ids = packs.map((_,i)=>i);
    const unseen = ids.filter(i=>!history.rounds[i]);
    // Alternate consolidation and discovery when there is a backlog. A hard
    // word follows the learner across topics without blocking new material.
    const due=dueWords();
    if (due.length>3 && !history.lastReview && reviewIndex(due)>=0) return reviewIndex(due);
    // Mix new topics into the daily path without renumbering saved sets.
    if (unseen.length) {
      const cycle=[undefined,undefined,'colours','numbers','words',undefined,'words','numbers'];
      const preferred=cycle[Object.keys(history.rounds).length%cycle.length];
      return unseen.find(i=>packs[i].group===preferred) ?? unseen[0];
    }
    if (due.length && reviewIndex(due)>=0) return reviewIndex(due);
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
    const lead=pending?'Your place is saved':due.length?'Start with a short review':set.words.map(id=>item(id).word).join('  ·  ');
    display(`
      <div class="da-row da-brand"><div><strong>Yalla<span>.</span></strong><div>Spoken Arabic</div></div>
        ${btn('classic','All courses ↗','link')}</div>
      <article class="da-hero">
        <div class="da-kicker">${pending?'Continue':due.length?'Review + practice':'Three words · 3 min'}</div>
        <h1>${set.title}</h1><p>${esc(lead)}</p>
        ${skyline}
        ${btn(pending?'resume':'daily',practice+arrow,'start')}
      </article>
      <div class="da-paths">
        ${btn('group:numbers','<strong>123</strong>Numbers','path')}
        ${btn('group:colours','<strong class="da-palette"><i></i><i></i><i></i></strong>Colours','path')}
        ${btn('group:words','<strong>↔</strong>Words','path')}
      </div>
      ${btn('set:'+packs.findIndex(p=>p.group==='shop'),'<span>🛍️</span> A shop in Abu Dhabi '+arrow,'visual')}
      <div class="da-row da-shortcuts">
        ${btn('quick','<b>Quick match</b><span>3 pairs · 1 min</span>','tile')}
        ${btn('drills','<b>Class drills</b><span>Verbs, time & more</span>','tile')}
      </div>
      ${btn('visual','<span>☀</span> Picture play · pick a scene '+arrow,'visual')}
      ${canSpeak('ar')?btn('listen','▶ &nbsp; Listen & pick · 3 words','sound'):''}
      <div class="da-row da-head"><h2>My progress</h2>${btn('progress','Details ›','link')}</div>
      <div class="da-stats">
        <div><strong>${streak()}</strong>Day streak</div>
        <div><strong>${today().length}</strong>Practised today</div>
        <div><strong>${due.length}</strong>Due today</div>
      </div>
      <h2>Mini conversations</h2>
      <div class="da-scenes">${topicRows(true)}</div>
      <h2>More topics</h2>
      <div class="da-scenes">${topicRows(false)}</div>
    `);
  }
  function browse(group) {
    const ids=new Set(packs.filter(p=>p.group===group).flatMap(p=>p.words));
    const count=[...ids].filter(id=>stat(id).level>=3).length;
    const note={
      numbers:'Count dots, read price tags and build numbers. Pick a range to start.',
      colours:'The colour can change with the object. Try a pen (qalam), then a car (sayyaara).',
      words:'Pick a situation. Practise three words or short replies at a time.',
    };
    let rows=topicRows(false,group);
    if(group==='numbers') {
      const ranges=['0 – 21','Tens to 100','21 – 39','41 – 59','61 – 79','81 – 99','Hundreds & thousands'];
      const range=p=>{
        const n=Number(p.words[0].slice(1));
        return n<20?0:n>=100?6:n%10===0?1:1+Math.floor(n/20);
      };
      rows=ranges.map((label,i)=>`<details class="da-range" ${i===0?'open':''}>
        <summary>${label}</summary>${topicRows(false,group,p=>range(p)===i)}</details>`).join('');
    }
    display(`${btn('home','← Today','link')}<h1>${groups[group]}</h1><p>${note[group]}</p>
      <div class="da-kicker">${count} of ${ids.size} strong</div>${meter(count,ids.size)}
      <div class="da-scenes">${rows}</div>`);
  }
  function topicRows(conversations,group,include=()=>true) {
    return packs.map((p,i)=>{
      if(p.group!==group || Boolean(p.reply)!==conversations || !include(p)) return '';
      const known=p.words.filter(id=>stat(id).level>=3).length;
      const sub=known===3?'All three strong ✓':history.rounds[i]?known+' of 3 strong':p.reply?'3 expressions':group==='numbers'?'3 numbers':'3 words';
      const chips=item(p.words[0]).fill?'<div class="da-palette">'+p.words.map(id=>`<i style="background:${item(id).fill}"></i>`).join('')+'</div>':'';
      return btn('set:'+i,`<span aria-hidden="true">${p.icon}</span><span><b>${p.title}</b>${chips}<small>${sub}</small></span>${arrow}`,'scene');
    }).join('');
  }
  function progress() {
    const ids=Object.keys(history.words).filter(id=>item(id));
    const due=dueWords();
    display(`${btn('home','← Today','link')}
      <h1>Your word collection</h1>
      <div class="da-panel"><h2>${ids.filter(id=>stat(id).level>=3).length} strong · ${ids.length} practised</h2>
      <p>First learn the word, then recognise it on two later days before seeing the answer. Missed words come back for review.</p>
      <p>${history.reviewed?.[day()]?.length || 0} right before a reminder today</p>
      <p>One missed day keeps your streak alive.</p></div>
      ${due.length?btn('review','Review up to three '+arrow,'primary'):''}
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

  function challengePool(id,pool) {
    // Bring back the exact mix-up, even when the word appears in another set.
    const rival=history.mixups?.[id];
    const contrast=item(id).other;
    if(contrast) {
      // Offer both forms of two different colours. Neither the shared stem
      // nor knowing the object alone gives away the correct choice.
      const second=[rival,...choices(pool)].find(k=>item(k)?.fill && item(k).name!==item(id).name);
      if(second) return [id,contrast,second,item(second).other];
    }
    const candidates=[id,item(rival)?rival:null,contrast,...pool].filter(Boolean);
    return [...new Set(candidates)].slice(0,3);
  }
  function start(index,mode,warmup=false) {
    const words=packs[index].words;
    const shop=packs[index].group==='shop' && mode==='daily';
    const tasks=[];
    if(warmup || mode==='review') {
      for(const id of dueWords().slice(0,3)) {
        const source=packs.find(p=>p.words.includes(id));
        if(source) tasks.push({kind:'review',id,pool:source.words});
      }
      if(!tasks.length && mode==='review') return home();
    }
    if(mode!=='review') tasks.push({kind:'meet'});
    if(shop) {
      tasks.push(
        {kind:'shop',stage:1,id:'pen-red',pool:['pen-red','car-red','pen-blue']},
        {kind:'shop',stage:2,id:'pen-red',pool:['pen-red','car-red','pen-green']},
        {kind:'shop',stage:3,id:'howMuch',pool:['howMuch','manyThanks','e2-05']},
        {kind:'shop',stage:4,id:'n25',pool:['n25','n52','n35']}
      );
    } else if(mode!=='listen' && mode!=='review' && mode!=='picture') {
      const left=choices(words),right=choices(words);
      if(left.every((id,i)=>id===right[i])) right.push(right.shift());
      tasks.push({kind:'match',left,right,matched:[]});
    }
    if(!shop && mode!=='quick' && mode!=='review') {
      for (const id of choices(words)) tasks.push({kind:mode==='listen'?'listen':mode==='picture'?'picture':'pick',id});
      if(mode==='daily') {
        const order=choices(words);
        for (const id of order) {
          const keypad=packs[index].group==='numbers' && id===order[2];
          tasks.push({kind:keypad?'digits':item(id).parts?'build':'meaning',id});
        }
      }
    }
    session={version:1,date:day(),mode,index,tasks,pos:0,missed:[],helped:[],hits:[],chain:0,warmup};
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
    if(t.id) {
      const pool=t.pool || set.words;
      const contrast=t.retry || t.kind==='review' || (item(t.id).fill && ['pick','picture'].includes(t.kind));
      t.options=choices(contrast?challengePool(t.id,pool):pool);
    }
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
        const pool=s.tasks.find(task=>task.pool && task.id===id)?.pool;
        s.tasks.push({kind:'pick',id,retry:true,pool});
      }
      const ready=set.words.every(id=>!s.missed.includes(id) && !s.helped.includes(id));
      if(ready && set.bonus) {
        const [line,id]=set.bonus;
        s.tasks.push({kind:'gap',id,line});
      }
      if(ready && set.reply) {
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
  function mistake(id,rival) {
    if(rival) {
      history.mixups ||= {};
      history.mixups[id]=rival;
    }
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
    const reviews=s.tasks.filter(t=>t.kind==='review');
    const ids=new Set(reviews.map(t=>t.id));
    if(s.mode!=='review') set.words.forEach(id=>ids.add(id));
    const checks=reviews.filter(t=>!t.assisted).map(t=>t.id);
    for(const id of checks) {
      if(history.mixups && !s.missed.includes(id)) delete history.mixups[id];
    }
    history.reviewed ||= {};
    history.reviewed[day()]=[...new Set([...(history.reviewed[day()] || []),...checks])];
    let strengthened=0;
    for(const id of ids) {
      practised.add(id);
      const card=history.words[id] ||= {level:0,misses:0,due:day()+1};
      if(s.missed.includes(id) || s.helped.includes(id)) {
        card.misses++;
        card.level=Math.min(card.level,1);
        card.lastMiss=day();
        card.due=day()+1;
      } else if((checks.includes(id) || (s.mode==='daily' && !card.level && s.hits.includes(id))) && card.lastWin!==day() && card.lastMiss!==day()) {
        card.lastWin=day();
        card.level=Math.min(3,card.level+1);
        card.due=day()+[0,1,3,7][card.level];
        strengthened++;
      }
    }
    history.played[day()]=[...practised];
    if(s.mode==='daily') {
      history.lastReview=!!history.rounds[s.index];
      history.rounds[s.index]=Date.now();
      delete history.game;
    }
    save();
    if(s.mode==='review') return display(`<div class="da-kicker">Review complete</div>
      <h1>${checks.length} of ${reviews.length} right before a reminder</h1>
      ${deck({words:[...ids]},true)}
      ${btn('home','Back to today','primary')}`);
    const extra=s.missed.length||s.helped.length;
    const score= set.words.filter(id=>!s.missed.includes(id)&&!s.helped.includes(id)).length;
    const inGroup=groups[set.group];
    const sameTopic=inGroup && !s.warmup;
    const nextIndex=sameTopic?packs.findIndex((p,i)=>i>s.index && p.group===set.group && !history.rounds[i]):recommend();
    display(`<div class="da-kicker">${set.icon} &nbsp; ${set.title}</div>
      <h1>${s.mode==='quick'?'All three matched!':s.mode==='listen'?'Listening complete!':s.mode==='picture'?'Picture round complete!':'Set complete!'}</h1>
      ${reviews.length?`<p>Review · ${checks.length} of ${reviews.length} right before a reminder.</p>`:''}
      <p>${score} of 3 in this set without a slip or hint. ${extra?'The tricky ones come back for review.':strengthened?'You strengthened '+strengthened+(strengthened===1?' word.':' words.'):'Keep going when you’re ready.'}</p>
      ${deck(set,true)}
      ${s.mode==='daily' && nextIndex>=0?btn(sameTopic?'set:'+nextIndex:'daily','Next · '+packs[nextIndex].title+arrow,'primary'):''}
      ${inGroup?btn('group:'+set.group,'All '+inGroup.toLowerCase(),'sound'):''}
      ${s.mode==='daily'?outside(set):''}
      ${s.mode==='picture'?btn('visual','More pictures '+arrow,'primary'):''}
      ${btn('repeat','Play this set again','sound')}
      ${btn('home','Back to today','link')}`);
  }
  function outside(set) {
    const id=set.words[0],word=item(id);
    let activity='Look for a chance to use “'+esc(word.word)+'” ('+esc(word.en)+') today.';
    if(set.group==='numbers') activity='Look for '+set.words.map(k=>item(k).en).join(' or ')+' on a price tag or a sign today.';
    if(word.fill) activity='Spot a '+word.name+' '+word.object+' today. Its colour is '+esc(word.word)+'.';
    if(set.group==='shop' || id==='shop') activity='Next time you’re shopping, try “bi-kam?” to ask the price.';
    return `<div class="da-task"><b>Out and about · optional</b>${activity}
      ${history.outside===day()?'<b>✓ Done today</b>':btn('outside','I did it','sound')}</div>`;
  }
  function deck(set,results=false) {
    return `<div class="da-deck">${set.words.map((id,i)=>{
      const revisit=results && (session.missed.includes(id)||session.helped.includes(id));
      return `<div class="da-word color-${i}">
        <div><div class="da-english">${esc(item(id).en)}</div>${latin(id)}${script(id)}
        ${revisit?'<small>Revisit tomorrow</small>':''}</div><div class="da-media">${picture(id)}${sound(id)}</div></div>`;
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
        mistake(t.leftId,t.rightId);
        mistake(t.rightId,t.leftId);
      }
      t.leftId=t.rightId=null;
    }
  }
  function numberPad(t) {
    const value=item(t.id).en;
    const filled=t.digits || '';
    const slots=[...value].map((_,i)=>filled[i]??'–').join(' ');
    return `<div class="da-cue da-price"><small>Tap the number</small>${latin(t.id)}${sound(t.id)}
      <b class="da-digits" aria-live="polite">${slots}</b>
      ${t.error?'<small role="status">'+t.error+'</small>':btn('hint','Help me','link')}</div>
      <div class="da-pad">${[1,2,3,4,5,6,7,8,9,0].map(n=>btn('digit:'+n,n,'option')).join('')}</div>`;
  }
  function digit(t,n) {
    const value=item(t.id).en;
    t.digits ||= '';
    t.error='';
    if(n!==value[t.digits.length]) {
      t.assisted=true;
      mistake(t.id);
      t.error='Next digit · '+value[t.digits.length];
      return;
    }
    t.digits+=n;
    if(t.digits===value) solved(t,t.id);
  }
  function tileGame(t) {
    const parts=item(t.id).parts;
    const chip=i=>btn('tile:'+i,esc(t.tiles[i]),'chip');
    return `<h1>${esc(item(t.id).en)}</h1>
      <p>${/^n\d+$/.test(t.id)?'Build the number.'+(parts.includes(' w ') && !stat(t.id).level?' Units first, then w, then tens.':''):'Tap the pieces to make one word.'}</p>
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
      t.error=t.kind==='digits'?'Next digit · '+item(t.id).en[t.digits?.length||0]:
        t.kind==='build'?'Next piece · '+esc(item(t.id).parts[t.picked.length]):
        esc(item(t.id).en)+' · '+esc(item(t.id).word);
    }
  }
  function shopScene(stage) {
    const prompt=['','You spot a pen. Which word means red here?','The pen on the table is red.','Ask the shopkeeper how much it costs.','Read the price in dirhams.'];
    return `<small>Abu Dhabi · At the counter</small>
      <svg class="da-shop" viewBox="0 0 320 124" aria-hidden="true">
        <rect width="320" height="124" rx="18" fill="#d8f2ed"/>
        <path d="M0 90V51H33V27H52V80H75V42H96V78H264V32H295V53H320V90Z" fill="#b4dfda"/>
        <path fill="#fbca86" d="M0 79H320V114Q320 124 309 124H11Q0 124 0 114Z"/>
        <path d="M0 106H320" stroke="#e69c61" stroke-width="5"/>
        <g stroke="#14393e" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
          <g transform="translate(157 0)">
            <path fill="#198881" d="M33 78Q37 51 76 51T119 78Z"/>
            <circle cx="76" cy="35" r="27" fill="#e8a379"/>
            <path fill="#253c43" d="M49 33Q42 4 75 5T104 33L89 19Q75 30 49 33Z"/>
            <path d="M66 37v2m19-2v2M69 47q6 6 13 0" fill="none"/>
          </g>
          <g transform="translate(8 48) scale(.76) rotate(19 90 60)">${pen(item('pen-red').fill)}</g>
          ${stage===3?'<path class="pop" fill="white" d="M129 9H190V47H171L163 58 158 47H129Z"/><text x="152" y="37" font-size="26" stroke-width="1">?</text>':''}
          ${stage===4?'<g transform="translate(62 0) scale(.8)">'+priceTag(25)+'</g>':''}
        </g>
      </svg><b>${prompt[stage]}</b>${stage===2?`<b class="da-latin">${esc(item('pen-table').word.replace(item('pen-red').word,'___'))}</b>`:''}`;
  }
  function question(t) {
    const english=t.kind==='meaning'||t.kind==='listen';
    let title=`<small>Choose the Arabic word</small><h1>${esc(item(t.id).en)}</h1>`;
    if(t.kind==='review') title=`<small>From an earlier round</small><h1>${esc(item(t.id).en)}</h1><small>Choose the Arabic word</small>`;
    if(t.kind==='picture') title=`<small>Which one do you see?</small>${picture(t.id)}
      ${btn('clue','English clue','link')}`;
    if(t.kind==='shop') title=shopScene(t.stage);
    if(['pick','review'].includes(t.kind) && picture(t.id)) {
      const x=item(t.id);
      const hide=stat(t.id).level>=1 && !t.assisted && !t.retry;
      title=`<small>${t.kind==='review'?'Quick review · ':''}${x.fill?'Choose the colour for this '+x.object:'Choose the Arabic word'}</small>
        ${picture(t.id)}${hide?btn('clue','English clue','link'):'<h1>'+esc(x.en)+'</h1>'}`;
    }
    if(t.kind==='review' && history.mixups?.[t.id]) title='<small>Practise a past mix-up</small>'+title;
    if(t.kind==='meaning') title=`<small>Choose the meaning</small><h1>${esc(item(t.id).word)}</h1>${script(t.id)}${sound(t.id)}`;
    if(t.kind==='listen') title=`<h1>What did you hear?</h1>${sound(t.id)}`;
    if(t.kind==='reply') title=`<small>They say</small>${latin(t.cue)}${sound(t.cue)}<b>${esc(t.prompt)}</b>`;
    if(t.kind==='gap') {
      const gap=item(t.line).word.split(' ').map(w=>w.replace(/[?!]/g,'')===item(t.id).word?w.replace(item(t.id).word,'___'):w).join(' ');
      title=`<small>Bonus · one missing word</small><h1>${esc(item(t.line).en)}</h1><b class="da-latin">${esc(gap)}</b>`;
    }
    return `<div class="da-cue">${title}</div><div class="da-choices ${t.options.length===4?'da-four':''}">${t.options.map(id=>{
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
    mistake(t.id,id);
    (t.wrong ||= []).push(id);
    t.error=esc(item(id).word)+' means “'+esc(item(id).en)+'”. Try again.';
  }
  function render() {
    const s=session,t=s.tasks[s.pos],set=packs[s.index];
    const nav=`<div class="da-row">${btn('home','← Home','link')}<b>${t.kind==='review'?'Quick review':t.kind==='digits'?'Numbers':set.icon+' &nbsp;'+set.title}</b></div>`;
    const total=s.tasks.filter(task=>task.kind!=='meet').length;
    const current=s.tasks.slice(0,s.pos+1).filter(task=>task.kind!=='meet').length;
    const step=t.kind==='meet'?'Meet your three words':t.retry?'One more go':t.line||t.cue?'Optional bonus':'Round '+current+' of '+total;
    let body='',actions='';
    if(t.kind==='meet') {
      body=deck(set);
      actions=btn('next',(s.mode==='listen'?'Listen & pick':s.mode==='picture'?'Play with pictures':set.group==='shop'?'Enter the shop':'Match the pairs')+arrow,'primary');
    } else if(t.done && t.kind!=='match') {
      const id=t.stage===1?'red-pen':t.stage===2?'pen-table':t.line || t.id;
      body=`<div class="da-success"><div class="da-kicker">${t.assisted?'Got it ✓':s.chain>1 && !t.retry && !t.line?s.chain+' in a row!':'That’s right ✓'}</div>
        ${picture(t.stage?t.id:id)}<h1>${esc(item(id).en)}</h1>${latin(id)}${script(id)}${sound(id)}
        ${item(t.id).other && !t.stage?'<small>'+esc(item(item(t.id).other).en)+' · '+esc(item(item(t.id).other).word)+'</small>':''}</div>`;
    } else if(t.kind==='match') body=match(t);
    else if(t.kind==='digits') body=numberPad(t);
    else body=t.kind==='build'?tileGame(t):question(t);
    const extra=s.mode==='daily' && !s.extension && (s.missed.length || s.helped.length || set.bonus || set.reply);
    if(t.done) actions=btn('next',(s.pos===s.tasks.length-1 && !extra?'Finish':'Continue')+arrow,'primary');
    else if(!['meet','match','digits'].includes(t.kind)) actions=btn('hint','Help me','link')+(t.line||t.cue?btn('skip','Skip bonus','link'):'');
    display(nav+meter(current,total)+`
      <div class="da-row da-label"><b>${step}</b>${s.chain>=2?'<span>🔥 '+s.chain+'</span>':''}</div>
      ${body}
      <div role="status" aria-live="polite">${t.error && t.kind!=='digits'?'<div class="da-tip">'+t.error+'</div>':''}</div>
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
    if(action==='group') return browse(id);
    if(action==='outside') {
      history.outside=day();
      save();
      button.replaceWith('✓ Done today');
      return;
    }
    if(action==='resume') {session=history.game;return render();}
    if(action==='daily') return start(recommend(),'daily',true);
    if(action==='review') return dueWords().length?start(reviewIndex(dueWords()),'review'):home();
    if(action==='visual') {
      const groups=packs.map((p,i)=>({p,i})).filter(({p})=>p.group!=='shop' && p.words.every(picture) && !p.reply);
      return display(`${btn('home','← Home','link')}<h1>Picture play</h1>
        <p>Meet three words, then match each scene to its Arabic word.</p>
        <div class="da-scenes">${groups.map(({p,i})=>btn('picture:'+i,`
          ${picture(p.words[0])}<b>${p.title}</b>${arrow}`,'scene')).join('')}</div>`);
    }
    if(action==='picture') return start(Number(id),'picture');
    if(action==='set') return start(Number(id),'daily');
    if(action==='repeat') return start(session.index,session.mode);
    if(action==='quick'||action==='listen') return start(recommend(),action);
    if(action==='next') return next();
    if(!t || t.done) return;
    if(action==='skip' && (t.line||t.cue)) return finish();
    if(action==='hint') showHint(t);
    if(action==='clue') {
      t.assisted=true;
      flag(t.id,session.helped);
      t.error=esc(item(t.id).en);
    }
    if(action==='left'||action==='right') selectPair(t,action,id);
    if(action==='tile') selectTile(t,Number(id));
    if(action==='digit' && t.kind==='digits') digit(t,id);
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
