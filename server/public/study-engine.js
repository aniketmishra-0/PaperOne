
    /* ---------- CRISP LUCIDE-STYLE INLINE SVG ICONS ---------- */
    const ICONS = {
      sun: (s=14, c='var(--accent)') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`,
      moon: (s=13, c='var(--accent)') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`,
      mail: (s=18, c='currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="16" x="2" y="4" rx="3"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`,
      lock: (s=18, c='currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2.5"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
      user: (s=18, c='currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>`,
      eye: (s=16, c='currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`,
      eyeOff: (s=16, c='currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>`,
      arrowR: (s=20, c='currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>`,
      arrowL: (s=18, c='currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5m6 6-6-6 6-6"/></svg>`,
      chevD: (s=13, c='currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`,
      chevR: (s=16, c='currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>`,
      home: (s=19, c='currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>`,
      book: (s=19, c='currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>`,
      openBook: (s=19, c='currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>`,
      clipboard: (s=19, c='currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/></svg>`,
      zap: (s=19, c='currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
      live: (s=19, c='currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="15" height="10" rx="2"/><path d="m17 10 5-3v10l-5-3"/></svg>`,
      chat: (s=19, c='currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
      play: (s=14, c='currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${c}" stroke="none"><polygon points="6 4 20 12 6 20 6 4"/></svg>`,
      pause: (s=18, c='currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${c}" stroke="none"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>`,
      search: (s=16, c='currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`,
      timer: (s=14, c='currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/></svg>`,
      grid: (s=17, c='currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>`,
      flag: (s=14, c='currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/></svg>`,
      check: (s=16, c='currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>`,
      bookmark: (s=17, c='currentColor', filled=false) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${filled?c:'none'}" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m19 21-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`,
      logout: (s=17, c='currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>`,
      close: (s=18, c='currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>`,
      thumb: (s=14, c='currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/></svg>`,
      star: (s=13, c='var(--accent)') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${c}" stroke="${c}" stroke-width="1.5"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
      pdf: (s=18, c='var(--accent)') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><path d="M8 13h8M8 17h5"/></svg>`,
      trophy: (s=18, c='var(--accent)') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>`,
      upload: (s=18, c='var(--accent)') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>`,
      trash: (s=16, c='currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>`,
      img: (s=16, c='currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>`,
      download: (s=15, c='currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>`,
      share: (s=16, c='currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 10.7 6.6-4.4m-6.6 7.4 6.6 4.4"/></svg>`,
      plus: (s=17, c='currentColor') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`
    };

    /* ---------- RICH DATA ---------- */
    const EXAMS = window.paperCatalog.exams;
    const BATCHES = window.paperCatalog.courses;
    const ALL_TESTS = [...window.paperCatalog.papers];
    const oldIds={'jee-live-08':'test-jee-live','neet-grand-05':'test-neet-grand','jee-pyq-2025':'test-pyq-2025','ssc-tier1-14':'test-ssc-full','jee-sec-electro':'test-sectional-phy','upsc-polity-03':'test-upsc-polity'};
    const FLASHCARDS = [
      { subj: 'Physics', topic: 'Electrostatics', front: 'Gauss’s Law in integral form', formula: '∮ E · dA = q_in / ε₀', back: 'Total electric flux through any closed surface equals enclosed charge divided by ε₀.' },
      { subj: 'Chemistry', topic: 'Physical Chem', front: 'Nernst Equation at 298 K', formula: 'E = E° − (0.0591 / n) log₁₀ Q', back: 'Relates cell potential under non-standard conditions to standard potential and quotient Q.' },
      { subj: 'Maths', topic: 'Calculus', front: 'Integration by Parts (ILATE)', formula: '∫ u dv = uv − ∫ v du', back: 'Pick u in priority order: Inverse, Logarithmic, Algebraic, Trigonometric, Exponential.' },
      { subj: 'Quant', topic: 'Interest', front: '2-Year CI − SI Shortcut', formula: 'CI − SI = P × (R / 100)²', back: 'Solves SSC CGL & Banking difference problems in 3 seconds.' },
    ];

    const DOUBTS = [];

    const NOTES = [
      { id:'n1', title:'Electrostatics · Sample notes', subj:'Physics', pgs:2, sz:'3.3 KB', saved:true },
      { id:'n2', title:'Organic reactions · Sample notes', subj:'Chemistry', pgs:2, sz:'3.3 KB', saved:false },
      { id:'n3', title:'Calculus · Sample notes', subj:'Maths', pgs:2, sz:'3.3 KB', saved:false },
      { id:'n4', title:'Indian polity · Sample notes', subj:'Polity', pgs:2, sz:'3.4 KB', saved:false },
    ];

    /* ---------- SAFE STORAGE (never throws in sandboxed iframes / WebViews) ---------- */
    const _memStore = {};
    function safeGet(k, fb = null) {
      k=student.scoped(k);
      try { const v = window.localStorage.getItem(k); return v !== null ? v : (k in _memStore ? _memStore[k] : fb); } catch { return k in _memStore ? _memStore[k] : fb; }
    }
    function safeSet(k, v) {
      k=student.scoped(k);
      const s = String(v); _memStore[k] = s;
      try { window.localStorage.setItem(k, s); } catch {}
    }
    function safeRemove(k) {
      k=student.scoped(k);
      delete _memStore[k];
      try { window.localStorage.removeItem(k); } catch {}
    }
    function safeScrollTop() { try { window.scrollTo(0, 0); } catch {} }

    /* ---------- STATE ---------- */
    let themeMode = safeGet('softprep_theme_mode', 'system'); // 'system' | 'light' | 'dark'
    function getSysDark() {
      try { return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches); } catch { return false; }
    }
    let isDark = themeMode === 'dark' || (themeMode === 'system' && getSysDark());
    let userName = 'Student', userEmail = '';
    let selectedExam = 'jee';

    let hasChosenCohort = safeGet('softprep_cohort_done', '0') === '1';
    let hapticsEnabled = safeGet('softprep_haptics', '1') !== '0';
    let remindersEnabled = safeGet('softprep_reminders', '1') !== '0';
    let activeTab = 'loading';
    let isHindi = safeGet('softprep_lang', 'en') === 'hi';
    let hasPassPro = false;
    let studentPlan = 'free';
    let passBilling = 'yearly';
    let passSelectedCheckout = null;
    window.syncPassState = function(info) {
      if (!info) return;
      studentPlan = (info.plan === 'pro' || info.plan === 'max') ? info.plan : 'free';
      hasPassPro = studentPlan !== 'free';
      if (activeTab === 'home' || activeTab === 'profile') {
        try { renderTab(); } catch {}
      }
    };
    let pollChoice = null;
    let notesFilter = 'all';
    const EXAM_DAYS = Object.fromEntries(EXAMS.map(t=>[t.id,t.daysLeft]));
    const dailyTasks = [
      ['Watch a lecture', 'एक लेक्चर देखें'],
      ['Solve today’s DPP', 'आज की DPP हल करें'],
      ['Revise one topic', 'एक टॉपिक दोहराएँ'],
    ];
    function todayChecks() {
      if(student.user)return dailyTasks.reduce((bits,_,i)=>student.progress['task:'+student.day()+':'+selectedExam+':'+i]?bits|(1<<i):bits,0);
      const today = new Date().toDateString();
      const key = 'softprep_tasks_' + selectedExam;
      if (safeGet(key + '_day') !== today) {
        safeSet(key + '_day', today);
        safeSet(key, 0);
      }
      return Number(safeGet(key, 0));
    }
    function toggleTask(index) {
      const next=todayChecks() ^ (1 << index);
      safeSet('softprep_tasks_' + selectedExam,next);
      student.set('task:'+student.day()+':'+selectedExam+':'+index,!!(next&(1<<index)));
      haptic('select');
      renderTab();
    }
    function escapeText(value) {
      const el = document.createElement('span');
      el.textContent = value;
      return el.innerHTML.replaceAll('"','&quot;').replaceAll("'",'&#39;');
    }
    function examTests(exam = selectedExam) {
      return listedPapers().filter(t => t.exam === exam);
    }
    function openExamTests() {
      testCat = 'all';
      testMineOnly = false;
      testFreeOnly = false;
      testSectionFilter = '';
      onlyExamTests = true;
      testStatus='all'; testQuery='';
      setTab('tests');
    }
    let batchFromHome = false;
    for (const note of NOTES) {
      note.saved = safeGet('softprep_note_' + note.id, String(note.saved)) === 'true';
    }
    const pdfDb = new Promise((resolve,reject)=>{
      const request=indexedDB.open('paperone-batch-pdfs',1);
      request.onupgradeneeded=()=>{
        request.result.createObjectStore('metadata',{keyPath:'id'});
        request.result.createObjectStore('files');
      };
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    async function pdfStorage(action,id,meta,bytes){
      const db=await pdfDb;
      return new Promise((resolve,reject)=>{
        const tx=db.transaction(['metadata','files'],action==='list'||action==='read'?'readonly':'readwrite');
        const items=tx.objectStore('metadata'),files=tx.objectStore('files');
        let result;
        if(action==='list')result=items.getAll();
        if(action==='read')result=files.get(id);
        if(action==='save'){ items.put(meta); files.put(bytes,id); }
        if(action==='remove'){ items.delete(id); files.delete(id); }
        tx.oncomplete=()=>resolve(result?.result);
        tx.onabort=()=>reject(tx.error);
      });
    }
    const pdfLink=id=>'/api/materials/'+id+'/file';
    const samples=NOTES.slice();
    const profileEmail=()=>userEmail.trim().toLowerCase();
    const studySession='paperone.study.v2';
    let lease={codes:{},ids:[]},expiryTimer;
    try{
      const previous=JSON.parse(sessionStorage.getItem(studySession));
      if(previous?.email && previous.codes && Array.isArray(previous.ids)){
        lease=previous;
        // Recheck the signed-in owner before showing any purchased material.
      }
    }catch{}
    document.addEventListener('visibilitychange',()=>{
      if(!document.hidden && Object.keys(lease.codes).length){
        checkViewer();
        refreshPdfs();
      }
    });
    function clearStudyAccess(){
      if(purchaseSession)paymentRequest('logout',{}).catch(()=>{});
      purchaseSession=null;
      sessionStorage.removeItem('paperone.checkout');
      pdfSync++;
      clearTimeout(expiryTimer);
      lease={codes:{},ids:[]};
      sessionStorage.removeItem(studySession);
      for(const b of BATCHES)if(!b.free)b.enrolled=false;
      NOTES.splice(0,NOTES.length,...samples);
      document.querySelectorAll('.paper-reader').forEach(el=>el.close());
      if(document.getElementById('study-notes'))filterStudyLibrary();
    }
    function canReadPaid(batch,id){
      const now=Date.now();
      return lease.email===profileEmail()&&!!lease.codes[batch]&&now>=lease.now-60000&&
        now<lease.until&&lease.until-lease.now<=86400000&&(!id||lease.ids.includes(id));
    }
    function studyHeaders(codes=lease.codes){
      return {...paymentHeaders(),'x-study-email':encodeURIComponent(profileEmail()),'x-study-access':Object.values(codes).join(',')};
    }
    function checkViewer(){
      for(const b of BATCHES)if(!b.free)b.enrolled=canReadPaid(b.id);
      for(const el of document.querySelectorAll('.paper-reader[data-batch]')){
        if(!canReadPaid(el.dataset.batch,el.dataset.pdf))el.close();
      }
    }
    async function protectFile(m,bytes,reading=false){
      if(m.batchId==='sprint-free')return bytes;
      if(!canReadPaid(m.batchId,m.id)||!crypto.subtle)throw Error('Verify purchase first');
      const enc=new TextEncoder();
      const raw=await crypto.subtle.digest('SHA-256',enc.encode(lease.codes[m.batchId]));
      const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
      const iv=reading?bytes.iv:crypto.getRandomValues(new Uint8Array(12));
      const params={name:'AES-GCM',iv,additionalData:enc.encode(profileEmail()+'|'+m.id)};
      if(reading)return crypto.subtle.decrypt(params,key,bytes.ciphertext);
      return {iv,ciphertext:await crypto.subtle.encrypt(params,key,bytes)};
    }
    let purchaseSession;
    try{purchaseSession=JSON.parse(sessionStorage.getItem('paperone.checkout'));}catch{}
    function paymentHeaders(){
      return purchaseSession?.email===profileEmail()?{authorization:'Bearer '+purchaseSession.token}:{};
    }
    async function paymentRequest(path,data){
      const res=await fetch('/api/payments/'+path,{method:'POST',cache:'no-store',redirect:'error',
        headers:{...paymentHeaders(),'content-type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(18000)});
      const result=await res.json();
      if(res.status===401&&path!=='session'){
        purchaseSession=null;
        sessionStorage.removeItem('paperone.checkout');
      }
      if(!res.ok)throw Error(result.error||'Please check your purchase status.');
      return result;
    }
    function checkoutScript(){
      if(window.Razorpay)return Promise.resolve();
      return new Promise((resolve,reject)=>{
        const script=document.createElement('script');
        script.src='https://checkout.razorpay.com/v1/checkout.js';
        script.onload=resolve;
        script.onerror=()=>reject(Error('Could not load Razorpay. Check your connection.'));
        document.head.appendChild(script);
      });
    }
    async function buyBatch(batch){
      if(!profileEmail())return editProfile(()=>buyBatch(batch));
      const email=profileEmail();
      if(lease.email && lease.email!==email)clearStudyAccess();
      openModal(`<form id="purchase-checkout" class="space-y-4">
        <div class="flex justify-between items-center">
          <h3 class="text-lg font-extrabold">Batch checkout</h3>
          <button type="button" onclick="closeModal()" aria-label="Close checkout">✕</button></div>
        <div class="soft-well p-4 rounded-2xl">
          <strong>${escapeText(batch.title)}</strong>
          <p class="text-sm sub-text my-2">Classes, practice and offline PDFs</p>
          <strong>₹${batch.price} · One-time payment</strong>
        </div>
        <p class="text-sm break-all">${escapeText(email)}</p>
        <div data-auth hidden><p class="text-sm sub-text">First purchase? Create a password here. Use it to restore purchases on another device.</p>
          <input name="password" type="password" aria-label="Purchase password" maxlength="128" autocomplete="current-password" placeholder="Purchase password · 10+ characters" class="soft-well rounded-2xl w-full px-4 py-3 my-2"></div>
        <p role="status" class="text-sm sub-text">Checking checkout…</p>
        <button type="submit" disabled class="primary-action w-full">Pay ₹${batch.price} with Razorpay</button>
        <button type="button" disabled data-restore class="w-full soft-raised rounded-full p-3 font-bold">Restore purchase</button>
        <button type="button" data-manual class="w-full text-sm sub-text">Have an institute code?</button>
      </form>`);
      const form=document.getElementById('purchase-checkout');
      const info=form.querySelector('[role=status]'),auth=form.querySelector('[data-auth]');
      form.querySelector('[data-manual]').onclick=()=>requestStudyCode(batch);
      const restore=form.querySelector('[data-restore]'),pay=form.querySelector('[type=submit]');
      const config=await fetch('/api/payments/config',{cache:'no-store'}).then(r=>r.json()).catch(()=>null);
      if(!config?.enabled){info.textContent='Online payments are not available yet.';return;}
      if(config.mode==='live'&&location.protocol!=='https:'){info.textContent='Use the secure PaperOne site to pay.';return;}
      const status=(text,busy=false)=>{
        info.textContent=(config.mode==='test'?'TEST MODE · ':'')+text;
        pay.disabled=restore.disabled=busy;
        auth.hidden=!!paymentHeaders().authorization;
      };
      status('');
      async function check(){
        await refreshPdfs();
        if(!canReadPaid(batch.id))return false;
        if(form.isConnected)closeModal();
        toast('Purchase verified · Batch unlocked');
        renderTab();
        return true;
      }
      async function complete(result){
        status('Confirming payment…',true);
        try{
          if(result)await paymentRequest('verify',{orderId:result.razorpay_order_id,paymentId:result.razorpay_payment_id,signature:result.razorpay_signature});
          for(let i=0;i<(result?4:1);i++){
            if(await check())return;
            if(i===0)await paymentRequest('status',{batchId:batch.id});
            if(result)await new Promise(r=>setTimeout(r,1800));
          }
        }catch{}
        if(!await check())status('Payment not confirmed. If debited, use Restore purchase before paying again.');
      }
      async function start(recover){
        if(email!==profileEmail()||pay.disabled)return;
        status('Checking purchases…',true);
        try{
          if(!paymentHeaders().authorization){
            const password=form.elements.password.value;
            if(password.length<10)throw Error('Use a purchase password with 10 or more characters.');
            const {token}=await paymentRequest('session',{email,password,create:!recover});
            if(email!==profileEmail())return;
            purchaseSession={email,token};
            sessionStorage.setItem('paperone.checkout',JSON.stringify(purchaseSession));
            form.elements.password.value='';
          }
          if(await check()||!form.isConnected)return;
          const data=await paymentRequest(recover?'status':'order',{batchId:batch.id});
          if(recover||data.state!=='pending'){
            if(await check())return;
            return status(data.state==='none'?'No payment found.':data.state==='existing'?'Already purchased. Contact your institute before paying again.':'Check your payment status before retrying.');
          }
          if(data.amount!==batch.price*100||data.currency!=='INR'||config.mode!==data.mode)throw Error('Price changed. Refresh this batch before paying.');
          await checkoutScript();
          if(!form.isConnected||profileEmail()!==email)return;
          const checkout=new window.Razorpay({
            key:data.keyId,order_id:data.orderId,amount:data.amount,currency:data.currency,
            name:'PaperOne',description:data.title,prefill:{email},theme:{color:'#191919'},
            handler:result=>complete(result.razorpay_order_id===data.orderId?result:null),
            modal:{ondismiss:()=>complete(null)}
          });
          status('Complete your payment in Razorpay.',true);
          checkout.open();
        }catch(e){status(e.message||'Checkout unavailable. Try restoring your purchase.');}
      }
      restore.onclick=()=>start(true);
      form.onsubmit=e=>{e.preventDefault();start(false);};
    }

    function requestStudyCode(batch){
      if(!profileEmail())return editProfile(()=>requestStudyCode(batch));
      openModal(`<form id="verify-purchase" class="space-y-4">
        <h3 class="text-lg font-extrabold">Verify purchase</h3>
        <p class="text-sm sub-text">Enter the private code provided by your institute for ${escapeText(batch.title)}. Signed in as ${escapeText(profileEmail())}.</p>
        <input type="password" name="code" required autocomplete="off" aria-label="Batch code" placeholder="Batch code" class="soft-well rounded-2xl p-3 w-full main-text">
        <p role="status" class="text-sm"></p>
        <button type="submit" class="primary-action">Verify</button> <button type="button" onclick="closeModal()">Cancel</button>
      </form>`);
      const form=document.getElementById('verify-purchase');
      form.onsubmit=async e=>{
        e.preventDefault();
        const button=form.querySelector('button'),status=form.querySelector('[role=status]');
        const code=form.elements.code.value.trim();
        if(!/^[A-Za-z0-9_-]{32}$/.test(code)){status.textContent='Check your batch code.';return;}
        button.disabled=true;
        const verified=await refreshPdfs({[batch.id]:code});
        button.disabled=false;
        if(verified && canReadPaid(batch.id) && lease.codes[batch.id]===code){
          closeModal();toast('Purchase verified');renderTab();
        }else status.textContent='Check your purchase email, code and connection.';
      };
    }
    let pdfSync=0;
    async function refreshPdfs(extra={}){
      if(lease.email && lease.email!==profileEmail())clearStudyAccess();
      const generation=++pdfSync, email=profileEmail(), codes={...lease.codes,...extra};
      const saved=await pdfStorage('list').catch(()=>[]);
      for(const old of saved)if(old.batchId!=='sprint-free'&&!old.sealed)await pdfStorage('remove',old.id).catch(()=>{});
      const local=new Map(saved.filter(m=>m.batchId==='sprint-free'||(m.sealed&&m.owner===email)).map(m=>[m.id,m]));
      const rebuild=published=>{
        if(generation!==pdfSync||profileEmail()!==email)return;
        checkViewer();
        const combined=new Map([...local.values(),...published].map(m=>[m.id,m]));
        const entries=[];
        for(const m of combined.values()){
          const batch=BATCHES.find(b=>b.id===m.batchId);
          if(!batch || !/^[a-f0-9-]{36}$/.test(m.id)||(!batch.free&&!canReadPaid(batch.id,m.id)))continue;
          entries.push({id:m.id,material:m,title:escapeText(m.title),subj:escapeText(m.subject)+' · '+escapeText(batch.title),
            pgs:Number(m.pages),sz:Math.ceil(m.bytes/1024)+' KB',saved:local.has(m.id)});
        }
        NOTES.splice(0,NOTES.length,...entries,...samples);
        if(document.getElementById('study-notes'))filterStudyLibrary();
        if(!activeTest && !document.getElementById('app-view')?.classList.contains('hidden') && (activeBatchId || activeTab==='practice'||activeTab==='batches'))renderTab();
      };
      if(local.size)rebuild(NOTES.filter(n=>n.material).map(n=>n.material));
      try{
        const res=await fetch('/api/materials',{headers:studyHeaders(codes),cache:'no-store',signal:AbortSignal.timeout(5500)});
        if(!res.ok && ![401,403].includes(res.status))throw Error();
        const data=res.ok?await res.json():{};
        if(generation!==pdfSync||email!==profileEmail())return false;
        const materials=data.materials||[];
        if(paymentHeaders().authorization && data.unlocks)Object.assign(codes,data.unlocks);
        lease={email,now:data.now,until:data.offlineUntil,ids:materials.map(m=>m.id),
          codes:Object.fromEntries(Object.entries(codes).filter(([id])=>data.access?.includes(id)))};
        try{sessionStorage.setItem(studySession,JSON.stringify(lease));}catch{}
        rebuild(materials);
        return true;
      }catch{rebuild([]);return false;}
      finally{
        if(generation===pdfSync){
          clearTimeout(expiryTimer);
          if(lease.until>Date.now())expiryTimer=setTimeout(()=>{checkViewer();refreshPdfs();},Math.min(86400000,lease.until-Date.now()+5));
        }
      }
    }

    async function verifyPdf(material, bytes) {
      if (bytes?.byteLength !== material.bytes) throw Error('Incomplete PDF');
      if (crypto.subtle) {
        const digest = await crypto.subtle.digest('SHA-256', bytes);
        const hash = Array.from(new Uint8Array(digest), v => v.toString(16).padStart(2,'0')).join('');
        if (hash !== material.sha256) throw Error('PDF checksum mismatch');
      }
      return bytes;
    }

    async function downloadPdf(material, signal) {
      const response = await fetch(pdfLink(material.id), {
        headers: studyHeaders(), cache: 'no-store', redirect: 'error', signal
      });
      if (!response.ok) throw Error('PDF unavailable');
      return verifyPdf(material, await response.arrayBuffer());
    }

    // Keep the worker available even in browsers that disable service workers.
    // A failed worker import can otherwise poison PDF.js retries until reload.
    let readerRuntime;
    async function readerAsset(path) {
      const cache = await window.caches?.open('paperone-reader-v8').catch(() => null);
      const stored = await cache?.match(path);
      if (stored) return stored;
      const response = await fetch(path, {signal:AbortSignal.timeout(30000), redirect:'error'});
      if (!response.ok || !response.headers.get('content-type')?.includes('javascript')) {
        throw Error('Reader asset unavailable');
      }
      if (cache) await cache.put(path, response.clone()).catch(() => {});
      return response;
    }

    async function loadReader() {
      const [module, worker] = await Promise.all([
        readerAsset('/reader/pdf.min.mjs'), readerAsset('/reader/pdf.worker.min.mjs')
      ]);
      const url = URL.createObjectURL(await module.blob());
      try {
        const lib = await import(url);
        lib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(await worker.blob());
        return lib;
      } finally {
        URL.revokeObjectURL(url);
      }
    }

    function prepareReader() {
      readerRuntime ??= loadReader().catch(error => {
        readerRuntime = null;
        throw error;
      });
      return readerRuntime;
    }

    async function saveWebPdf(note,inLibrary){
      if(note.pending)return;
      note.pending=true;
      try{
        if(note.saved){
          if(!confirm('Remove this offline copy?'))return;
          await pdfStorage('remove',note.id);
        }else{
          toast('Saving PDF…');
          if(note.material.batchId!=='sprint-free'&&!crypto.subtle){toast('Use the app or HTTPS for offline access.');return;}
          await prepareReader();
          const bytes = await downloadPdf(note.material, AbortSignal.timeout(60000));
          const sealed=note.material.batchId!=='sprint-free';
          const protectedBytes=await protectFile(note.material,bytes);
          await pdfStorage('save',note.id,{...note.material,sealed,owner:profileEmail()},protectedBytes);
        }
        note.saved=!note.saved;
        toast(note.saved?'Saved on this device':'Download removed');
        if(inLibrary && document.getElementById('study-notes')) filterStudyLibrary();
        else renderTab();
        await refreshPdfs();
      }catch{toast('Check your connection and available storage.');}
      finally{note.pending=false;}
    }

    function toggleNote(id, inLibrary = false) {
      const note = NOTES.find(n => n.id === id);
      if(note?.material)return saveWebPdf(note,inLibrary);
      note.saved = !note.saved;
      safeSet('softprep_note_' + id, note.saved);
      student.set('note:'+id.replace('n','n-'),note.saved);
      if (inLibrary) filterStudyLibrary();
      else renderTab();
    }
    function noteList(notes, inLibrary = false) {
      if (!notes.length) {
        return `<div class="soft-well rounded-[22px] p-6 text-center sub-text text-[13px]">${tr('No matching notes found','कोई नोट नहीं मिला')}</div>`;
      }
      return notes.map(n => `<div class="soft-card rounded-[22px] p-3 flex items-center gap-3 w-full">
        <button type="button" class="flex flex-1 min-w-0 items-center text-left gap-3 cursor-pointer" onclick="readPaper('${n.id}')">
          <span class="soft-well w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style="color:var(--brand,#5A4BDA)">${ICONS.pdf()}</span>
          <span class="min-w-0 flex-1">
            <strong class="text-[14px] main-text block truncate">${escapeText(n.title)}</strong>
            <span class="text-[12px] sub-text block truncate">${escapeText(n.subj)} · ${n.pgs} ${tr('pages','पेज')} · ${escapeText(n.sz)}</span>
          </span>
          <span class="library-view-btn shrink-0">${tr('View Now','देखें')}</span>
        </button>
        <button class="soft-btn-circle w-10 h-10 shrink-0 rounded-full grid place-items-center" aria-label="${n.material?(n.saved?'Remove download':'Save offline'):'Bookmark'}" onclick="toggleNote('${n.id}',${inLibrary})" aria-pressed="${n.saved}">
          ${n.material?(n.saved?'✓':'↓'):ICONS.bookmark(18,n.saved?'var(--brand,var(--accent))':'var(--muted)',n.saved)}
        </button></div>`).join('');
    }
    async function readPaper(id) {
      const note=NOTES.find(n=>n.id===id);
      if (!note) return;
      const viewer=document.createElement('dialog');
      viewer.className='paper-reader';
      if(note.material && note.material.batchId!=='sprint-free'){
        viewer.dataset.batch=note.material.batchId;
        viewer.dataset.pdf=id;
      }
      viewer.innerHTML=`<header><strong>${note.title}</strong>
        <button aria-label="Toggle page colour" data-theme>◐</button>
        <button aria-label="Close PDF" data-back>✕</button></header>
        <section aria-live="polite"><div class="reader-loading">Loading PDF…</div></section>
        <footer><button aria-label="Previous page" disabled data-prev>‹</button>
        <span></span><button aria-label="Next page" disabled data-next>›</button>
        <button aria-label="Zoom out" data-out>−</button><button aria-label="Zoom in" data-in>+</button></footer>`;
      document.body.append(viewer);
      const el=q=>viewer.querySelector(q);
      const body=el('section');
      let task,doc,rendering,index=1,zoom=1;
      body.classList.toggle('night',document.documentElement.classList.contains('theme-dark'));
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 60000);
      viewer.addEventListener('close', () => {
        controller.abort();
        rendering?.cancel();
        task?.destroy();
        viewer.remove();
      }, {once:true});
      function showError(message) {
        if (!viewer.open) return;
        const retry = document.createElement('button');
        retry.textContent = 'Retry';
        retry.style.cssText = 'width:auto;padding:0 18px;margin:12px;font-size:16px';
        retry.onclick = () => { viewer.close(); readPaper(id); };
        body.replaceChildren(message, retry);
      }
      viewer.showModal();
      el('[data-back]').onclick=()=>viewer.close();
      el('[data-theme]').onclick=()=>body.classList.toggle('night');
      const key='paperone_page_'+id;
      let generation=0;
      async function showPage() {
        if (!doc || !viewer.open) return;
        const current=++generation;
        rendering?.cancel();
        try {
          const page=await doc.getPage(index);
          if(current!==generation || !viewer.open) return;
          const canvas=document.createElement('canvas');
          const width=Math.min(760,body.clientWidth-16)*zoom;
          const base = page.getViewport({scale:1});
          const scale = Math.min(2, devicePixelRatio) * width / base.width;
          const viewport = page.getViewport({scale:Math.min(scale, Math.sqrt(8000000 / (base.width * base.height)))});
          canvas.width=Math.ceil(viewport.width);
          canvas.height=Math.ceil(viewport.height);
          canvas.style.width=width+'px';
          canvas.style.maxWidth='none';
          canvas.style.margin='0 auto';
          rendering=page.render({canvas, viewport});
          await rendering.promise;
          if(current!==generation || !viewer.open)return;
          body.replaceChildren(canvas);
          body.scrollTo(0,0);
          el('footer span').textContent=index+' / '+doc.numPages;
          el('[data-prev]').disabled=index<=1;
          el('[data-next]').disabled=index>=doc.numPages;
          el('[data-in]').disabled=zoom>=3;
          el('[data-out]').disabled=zoom<=1;
          safeSet(key,String(index));
        } catch(e) {
          if(current===generation && e.name!=='RenderingCancelledException') showError('Could not display this page.');
        }
      }
      el('[data-prev]').onclick=()=>{if(index>1){index--;showPage();}};
      el('[data-next]').onclick=()=>{if(doc&&index<doc.numPages){index++;showPage();}};
      el('[data-in]').onclick=()=>{zoom=Math.min(3,zoom+.5);showPage();};
      el('[data-out]').onclick=()=>{zoom=Math.max(1,zoom-.5);showPage();};
      try {
        const lib = await prepareReader();
        if(!viewer.open)return;
        if(viewer.dataset.batch){
          await refreshPdfs();
          if(!canReadPaid(viewer.dataset.batch,id)){viewer.close();toast('Verify batch access to read this PDF.');return;}
        }
        let data;
        if (note.material) {
          if (note.saved) {
            try {
              const stored = await pdfStorage('read', id);
              data = await verifyPdf(note.material, await protectFile(note.material, stored, true));
            } catch {
              // A missing or damaged offline copy should not block a verified online read.
              if (!viewer.open) return;
            }
          }
          if (!data) data = await downloadPdf(note.material, controller.signal);
        } else {
          const response = await fetch('/notes/n-' + id.slice(1) + '.pdf', {signal:controller.signal});
          if (!response.ok) throw Error('Note unavailable');
          data = await response.arrayBuffer();
        }
        if (!viewer.open) return;
        if (viewer.dataset.batch && !canReadPaid(viewer.dataset.batch,id)) {
          viewer.close();
          toast('Verify batch access to read this PDF.');
          return;
        }
        task = lib.getDocument({
          data, cMapUrl:location.origin + '/reader/cmaps/',
          standardFontDataUrl:location.origin + '/reader/standard_fonts/',
          wasmUrl:location.origin + '/reader/wasm/', isEvalSupported:false
        });
        doc=await task.promise;
        index=Math.min(doc.numPages,Math.max(1,parseInt(safeGet(key,'1'),10)||1));
        await showPage();
      } catch {
        showError('Could not open this PDF. Check your connection or batch access.');
      } finally {
        clearTimeout(timeout);
      }
    }
    let libQuery='', libSubj='All', libSavedOnly=false;
    function libraryCards(notes) {
      if (!notes.length) {
        return `<div class="library-card items-center text-center py-10" style="grid-column:1/-1">
          <div class="w-12 h-12 rounded-2xl grid place-items-center" style="background:var(--brand-soft);color:var(--brand)">${ICONS.pdf()}</div>
          <div>
            <h3 class="text-[15.5px] font-extrabold main-text">${tr('No study material found','कोई स्टडी मटेरियल नहीं मिला')}</h3>
            <p class="text-[13px] sub-text mt-1">${tr('Try clearing your search or switching subject filters.','खोज या विषय फ़िल्टर बदलकर देखें।')}</p>
          </div>
          <button type="button" class="library-chip-toggle" onclick="libQuery='';libSubj='All';libSavedOnly=false;const inp=document.getElementById('lib-search');if(inp)inp.value='';filterStudyLibrary()">${tr('Reset filters','फ़िल्टर हटाएँ')}</button>
        </div>`;
      }
      return notes.map(n => `<article class="library-card">
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-start gap-3 min-w-0 flex-1">
            <span class="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style="background:var(--brand-soft);color:var(--brand)">${ICONS.pdf()}</span>
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-1.5 mb-1.5">
                <span class="inline-block text-[11px] font-bold px-2 py-0.5 rounded-md" style="background:var(--recessed);color:var(--text-2)">${escapeText(n.subj || 'General')}</span>
                ${n.saved ? `<span class="inline-block text-[10.5px] font-bold px-2 py-0.5 rounded-md" style="background:var(--brand-soft);color:var(--brand)">${tr('Saved','सेव्ड')}</span>` : ''}
              </div>
              <h3 class="text-[15.5px] font-extrabold main-text leading-snug">${escapeText(n.title)}</h3>
            </div>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-2 text-[12.5px] sub-text">
          <span>${n.pgs} ${tr('pages','पेज')}</span>
          <span>·</span>
          <span>${escapeText(n.sz)}</span>
          ${n.tag ? `<span>·</span><span>${escapeText(n.tag)}</span>` : ''}
        </div>
        <div class="flex items-center justify-between gap-2.5 mt-auto pt-3 border-t" style="border-color:var(--divider)">
          <button type="button" class="library-view-btn flex-1 text-center" onclick="readPaper('${n.id}')">${tr('View Now','देखें')} →</button>
          <button type="button" class="soft-btn-circle w-10 h-10 shrink-0 rounded-full grid place-items-center" aria-label="${n.material?(n.saved?'Remove download':'Save offline'):'Bookmark'}" onclick="toggleNote('${n.id}',true)" aria-pressed="${n.saved}">
            ${n.material?(n.saved?'✓':'↓'):ICONS.bookmark(17,n.saved?'var(--brand)':'var(--muted)',n.saved)}
          </button>
        </div>
      </article>`).join('');
    }
    function filterStudyLibrary(q, subj, savedOnly) {
      if (q !== undefined) libQuery = q;
      if (subj !== undefined) libSubj = subj;
      if (savedOnly !== undefined) libSavedOnly = savedOnly;
      const box = document.getElementById('study-notes');
      const countEl = document.getElementById('lib-count');
      const pills = document.getElementById('lib-pills');
      const savedBtn = document.getElementById('lib-saved-btn');
      if (!box) return;
      const term = libQuery.trim().toLowerCase();
      const rows = NOTES.filter(n =>
        (!libSavedOnly || n.saved) &&
        (libSubj === 'All' || n.subj === libSubj) &&
        (!term || [n.title, n.subj, n.tag || ''].join(' ').toLowerCase().includes(term))
      );
      if (countEl) countEl.textContent = `${rows.length} ${tr(rows.length === 1 ? 'resource' : 'resources', 'संसाधन')}`;
      if (pills) {
        pills.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.subj === libSubj ? 'true' : 'false'));
      }
      if (savedBtn) {
        savedBtn.setAttribute('aria-pressed', String(libSavedOnly));
        savedBtn.textContent = tr('Saved only','केवल सेव्ड')+' · '+NOTES.filter(n=>n.saved).length;
      }
      box.innerHTML = libraryCards(rows);
    }
    function renderLibrary(body, title, sub) {
      setChromeVisible(true, true);
      refreshPdfs();
      title.textContent = tr('Study Library', 'स्टडी लाइब्रेरी');
      sub.textContent = tr('Notes, revision PDFs & daily current affairs', 'नोट्स, रिवीज़न PDF व डेली करंट अफेयर्स');
      const subjects = ['All', ...new Set(NOTES.map(n => n.subj).filter(Boolean))];
      const initialRows = NOTES.filter(n =>
        (!libSavedOnly || n.saved) &&
        (libSubj === 'All' || n.subj === libSubj) &&
        (!libQuery.trim() || [n.title, n.subj, n.tag || ''].join(' ').toLowerCase().includes(libQuery.trim().toLowerCase()))
      );
      body.innerHTML = `<div class="fade-up space-y-5">
        <div class="library-toolbar">
          <div class="library-search-wrap">
            <span class="library-search-icon">${ICONS.search ? ICONS.search(16) : '⌕'}</span>
            <input id="lib-search" type="search" class="library-search" value="${escapeText(libQuery)}" placeholder="${tr('Search PDF, topic or current affairs...','PDF, विषय या करंट अफेयर्स खोजें...')}" aria-label="${tr('Search notes','नोट्स खोजें')}" oninput="filterStudyLibrary(this.value)" />
          </div>
          <div class="flex items-center gap-2.5">
            <button id="lib-saved-btn" type="button" class="library-chip-toggle" aria-pressed="${libSavedOnly}" onclick="filterStudyLibrary(undefined,undefined,!libSavedOnly)">${tr('Saved only','केवल सेव्ड')} · ${NOTES.filter(n=>n.saved).length}</button>
            <span id="lib-count" class="text-[13px] font-semibold sub-text">${initialRows.length} ${tr(initialRows.length === 1 ? 'resource' : 'resources', 'संसाधन')}</span>
          </div>
        </div>
        ${subjects.length > 1 ? `<div id="lib-pills" class="result-filters">${subjects.map(s => `<button type="button" data-subj="${escapeText(s)}" class="result-filter" aria-pressed="${s === libSubj}" onclick="filterStudyLibrary(undefined, this.dataset.subj)">${s === 'All' ? tr('All subjects','सभी विषय') : escapeText(s)}</button>`).join('')}</div>` : ''}
        <div id="study-notes" class="library-grid">${libraryCards(initialRows)}</div>
      </div>`;
    }
    function openStudyLibrary() {
      libQuery = '';
      libSubj = 'All';
      setTab('library');
    }
    function openStudyTools(batchId, tab) {
      catalogScroll=window.scrollY;
      batchFromHome = activeTab === 'home';
      activeBatchId = batchId;
      lessonSubject = lessonChapter = '';
      batchTab = tab;
      setTab('batches');
      refreshPdfs();
    }
    function haptic(kind = 'select') {
      if (!hapticsEnabled) return;
      try {
        if (!navigator.vibrate || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return;
        const map = { select: 10, light: 12, medium: 22, success: [12, 32, 16], error: [28, 30, 28] };
        navigator.vibrate(map[kind] || 10);
      } catch {}
    }
    function examIcon(id, s=18, c='currentColor') {
      const k = String(id || '').toLowerCase();
      if (k === 'jee') return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/></svg>`;
      if (k === 'neet') return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3"/><path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4"/><circle cx="20" cy="10" r="2"/></svg>`;
      if (k === 'ssc') return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="22" x2="21" y2="22"/><line x1="6" y1="18" x2="6" y2="11"/><line x1="10" y1="18" x2="10" y2="11"/><line x1="14" y1="18" x2="14" y2="11"/><line x1="18" y1="18" x2="18" y2="11"/><polygon points="12 2 20 7 4 7"/><line x1="2" y1="18" x2="22" y2="18"/></svg>`;
      if (k === 'upsc') return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>`;
      if (k === 'banking' || k === 'bank') return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v4"/><path d="M10 9h4"/><path d="M10 12h4"/></svg>`;
      if (k === 'railway') return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="16" rx="2"/><path d="M4 11h16"/><path d="M12 3v8"/><path d="m8 19-2 3"/><path d="m18 22-2-3"/><circle cx="8" cy="15" r="1"/><circle cx="16" cy="15" r="1"/></svg>`;
      if (k === 'teaching') return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>`;
      return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>`;
    }
    function renderCohortView() {
      const list = document.getElementById('cohort-list');
      if (!list) return;
      const meta = Object.fromEntries(EXAMS.map(e=>[e.id,EXAM_DAYS[e.id]+' '+tr('days left','दिन बाकी')]));
      list.innerHTML = EXAMS.map(ex => {
        const on = ex.id === selectedExam;
        return `<button type="button" onclick="chooseCohort('${ex.id}')" class="po-cohort-card ${on ? 'is-selected' : ''}" aria-pressed="${on}">
          <div class="po-cohort-card-top">
            <span class="po-exam-icon-box">${examIcon(ex.id, 18)}</span>
            <span class="po-cohort-check">${on?ICONS.check(13,'currentColor'):''}</span>
          </div>
          <div class="po-cohort-name">${escapeText(ex.name)}</div>
          <div class="po-cohort-sub">${escapeText(ex.sub)}</div>
          <div class="po-cohort-meta">${meta[ex.id]||''}</div>
        </button>`;
      }).join('');
    }
    function chooseCohort(id,publish=true) {
      if(publish)student.set('exam',id);
      haptic('select');
      selectedExam = id;
      testCat = 'all';
      onlyExamTests = true;
      testStatus='all'; testQuery='';
      batchFilter = 'all';
      batchQuery = '';
      if(publish && student.user) safeSet('softprep_cohort', id);
      const pill = document.getElementById('exam-pill-label');
      const found = EXAMS.find(e => e.id === id);
      if (pill && found) pill.textContent = found.short;
      renderCohortView();
    }
    function confirmCohort() {
      haptic('success');
      hasChosenCohort = true;
      safeSet('softprep_cohort_done', '1');
      safeSet('softprep_cohort', selectedExam);
      if (student.user) {
        student.set('exam', selectedExam);
        student.sync(false);
      }
      if (location.search.includes('cohort=')) {
        history.replaceState(null, '', '/study/home');
      }
      document.getElementById('cohort-view')?.classList.add('hidden');
      document.getElementById('app-view').classList.remove('hidden');
      setTab('home');
      toast(`${(EXAMS.find(e=>e.id===selectedExam)||EXAMS[0]).name} ${tr('cohort saved','कोहोर्ट सेव हुआ')}`);
    }
    function resetOnboarding() {
      haptic('medium');
      hasChosenCohort = false;
      safeSet('softprep_cohort_done', '0');
      document.getElementById('app-view')?.classList.add('hidden');
      document.getElementById('cohort-view')?.classList.remove('hidden');
      renderCohortView();
      syncThemeIcons();
      toast('Choose your cohort again');
    }
    function tr(en, hi) { return isHindi ? hi : en; }
    function toggleLanguage() {
      haptic('select');
      isHindi = !isHindi;
      safeSet('softprep_lang', isHindi ? 'hi' : 'en');
      const btn = document.getElementById('lang-toggle-btn');
      if (btn) {
        btn.textContent = isHindi ? 'हिं' : 'EN';
        btn.classList.remove('theme-pop'); void btn.offsetWidth; btn.classList.add('theme-pop');
      }
      ['app-header', 'tab-content'].forEach(id => {
        const el = document.getElementById(id);
        if (el) { el.classList.remove('lang-swap'); void el.offsetWidth; el.classList.add('lang-swap'); }
      });
      toast(isHindi ? 'हिन्दी भाषा चालू' : 'English UI enabled');
      renderNav(activeTab);
      renderTab();
    }
    let _pom = { mode: 'focus', secs: 25 * 60, running: false, iv: null };
    function _pomFmt(s) { return String(Math.floor(s/60)).padStart(2,'0') + ':' + String(s%60).padStart(2,'0'); }
    function _pomUpdate() {
      const el = document.getElementById('pom-clock');
      const arc = document.getElementById('pom-arc');
      const tot = _pom.mode === 'focus' ? 25 * 60 : 5 * 60;
      if (el) el.textContent = _pomFmt(_pom.secs);
      if (arc) { const c = 2 * Math.PI * 34; arc.style.strokeDashoffset = c * (1 - (_pom.secs / tot)); }
    }
    function _pomToggle() {
      if (_pom.running) { clearInterval(_pom.iv); _pom.running = false; }
      else {
        _pom.running = true;
        _pom.iv = setInterval(() => {
          if (_pom.secs > 0) { _pom.secs--; _pomUpdate(); }
          else { clearInterval(_pom.iv); _pom.running = false; toast(_pom.mode==='focus'?'Focus done! Take a 5m break':'Break over! Back to study'); _pomRender(); }
        }, 1000);
      }
      _pomRender();
    }
    function _pomSetMode(m) { clearInterval(_pom.iv); _pom.running = false; _pom.mode = m; _pom.secs = m==='focus' ? 25*60 : 5*60; _pomRender(); }
    function _pomRender() {
      const tot = _pom.mode === 'focus' ? 25 * 60 : 5 * 60;
      const pct = _pom.secs / tot;
      const c = 2 * Math.PI * 34;
      openModal(`
        <div class="flex items-center justify-between mb-3">
          <div><h3 class="text-[18px] font-extrabold main-text">${tr('Pomodoro Focus Timer','फोकस टाइमर')}</h3><p class="text-[12px] muted-text">${tr('Distraction-free study sprints','बिना भटकाव के पढ़ाई करें')}</p></div>
          <button onclick="clearInterval(_pom.iv);_pom.running=false;closeModal();" class="soft-btn-circle w-8 h-8 rounded-full flex items-center justify-center main-text cursor-pointer">${ICONS.close(15)}</button>
        </div>
        <div class="soft-well h-[40px] rounded-full p-1 flex items-center mb-5">
          <button onclick="_pomSetMode('focus')" class="flex-1 h-full rounded-full text-[12px] cursor-pointer ${_pom.mode==='focus'?'soft-raised font-extrabold main-text':'muted-text font-semibold'}">${tr('25m Focus','25 मि. फोकस')}</button>
          <button onclick="_pomSetMode('break')" class="flex-1 h-full rounded-full text-[12px] cursor-pointer ${_pom.mode==='break'?'soft-raised font-extrabold main-text':'muted-text font-semibold'}">${tr('5m Break','5 मि. ब्रेक')}</button>
        </div>
        <div class="flex justify-center my-3">
          <div class="relative w-[144px] h-[144px] flex items-center justify-center">
            <div class="soft-well absolute inset-0 rounded-full"></div>
            <svg class="absolute inset-2 -rotate-90" viewBox="0 0 80 80">
              <circle cx="40" cy="40" r="34" fill="none" stroke="var(--divider)" stroke-width="5"/>
              <circle id="pom-arc" cx="40" cy="40" r="34" fill="none" stroke="${_pom.mode==='focus'?'var(--accent)':'var(--success)'}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c*(1-pct)}"/>
            </svg>
            <div class="soft-raised w-[96px] h-[96px] rounded-full flex flex-col items-center justify-center relative z-10">
              <span id="pom-clock" class="text-[22px] font-extrabold main-text tabular-nums">${_pomFmt(_pom.secs)}</span>
              <span class="text-[10px] font-bold muted-text uppercase">${_pom.mode}</span>
            </div>
          </div>
        </div>
        <div class="flex gap-2.5 mt-5">
          <button onclick="_pomSetMode(_pom.mode)" class="soft-raised px-5 py-3 rounded-full text-[13px] font-bold sub-text cursor-pointer">${tr('Reset','रीसेट')}</button>
          <button onclick="_pomToggle()" class="flex-1 py-3 rounded-full text-[13.5px] font-extrabold on-accent cursor-pointer" style="background:${_pom.mode==='focus'?'var(--accent)':'var(--success)'}">${_pom.running?tr('Pause','रोकें'):tr('Start Session','शुरू करें')}</button>
        </div>`);
    }
    function openFocusTimer() { _pomRender(); }

    let liveChatMsgs = [['Riya', 'Gauss law symmetry trick OP!'], ['Kabir', 'Option B = 2kq/a²']];
    let liveAnnouncement = safeGet('softprep_announcement', '');
    function loadMistakes() {
      if (!student.user) return [];
      try {
        const raw = JSON.parse(safeGet('softprep_mistakes', '[]'));
        return Array.isArray(raw) ? raw.slice(0, 120) : [];
      } catch { return []; }
    }
    function saveMistakes() {
      if (!student.user) return;
      try { safeSet('softprep_mistakes', JSON.stringify(mistakeBook.slice(0, 120))); } catch {}
    }
    let mistakeBook = loadMistakes(); // { q, subj, ansText, userPick, tag, exp }
    let savedMock = loadSavedMock();
    // Earlier demo papers used different questions. Never regrade a saved attempt against a different key.
    if(savedMock && Object.hasOwn(oldIds,savedMock.testId))savedMock=null;
    function loadSavedMock() { try { return JSON.parse(safeGet('softprep_saved_mock', 'null')); } catch { return null; } }
    function persistMock() {
      if (!activeTest) return;
      try {
        const snap = { testId: activeTest.test.id, order: activeTest.test.order, qIdx: activeTest.qIdx, answers: activeTest.answers, marked: activeTest.marked, questionSeconds: activeTest.questionSeconds || {}, secsLeft: activeTest.secsLeft, violations: activeTest.violations || 0 };
        safeSet('softprep_saved_mock', JSON.stringify(snap));
        savedMock = snap;
      } catch {}
    }
    function clearSavedMock() { safeRemove('softprep_saved_mock'); savedMock = null; }
    function openCustomTestModal() {
      window._cgSubj = 'All'; window._cgCount = 4;
      const subjects=['All', ...new Set(examTests().filter(t=>testAccess(t)==='open').flatMap(t=>t.qs.map(q=>q.subj)))];
      openModal(`
        <div class="flex items-center justify-between mb-3">
          <div><h3 class="text-[18px] font-extrabold main-text">Build Custom Test</h3><p class="text-[12px] muted-text">Pick subject & count for an instant mock</p></div>
          <button onclick="closeModal()" class="soft-btn-circle w-8 h-8 rounded-full flex items-center justify-center main-text cursor-pointer">${ICONS.close(15)}</button>
        </div>
        <div class="flex flex-wrap gap-2 mb-4" id="cg-s">
          ${subjects.map((s,i)=>`<button class="text-[12px] px-3 py-2 rounded-full ${i?'muted-text':'soft-raised main-text'}">${escapeText(s)}</button>`).join('')}
        </div>
        <div class="soft-well h-[40px] rounded-full p-1 flex items-center mb-4" id="cg-c">
          ${[3,4,6].map(n=>`<button onclick="window._cgCount=${n};document.querySelectorAll('#cg-c button').forEach(b=>b.className='flex-1 h-full rounded-full text-[12px] font-bold cursor-pointer '+(+b.dataset.n===${n}?'soft-raised main-text':'muted-text'));" data-n="${n}" class="flex-1 h-full rounded-full text-[12px] font-bold cursor-pointer ${n===4?'soft-raised main-text':'muted-text'}">${n} Qs</button>`).join('')}
        </div>
        <button onclick="const pool=examTests().filter(t=>testAccess(t)==='open').flatMap(t=>t.qs).filter(q=>window._cgSubj==='All'||q.subj===window._cgSubj).sort(()=>Math.random()-0.5).slice(0,window._cgCount||4);if(!pool.length){toast('No Qs for subject');return;}const id='gen-'+Date.now();ALL_TESTS.unshift({id,exam:selectedExam,cat:'sectional',catLabel:'CUSTOM',title:'Custom '+window._cgSubj+' Drill',diff:'Custom',attempts:'New',mins:pool.length*2,tag:window._cgSubj,marks:pool.reduce((sum,q)=>sum+(q.marks??4),0),isCustom:true,qs:pool});closeModal();openTestBriefing(id);" class="w-full py-3.5 rounded-full text-[13.5px] font-extrabold on-accent cursor-pointer" style="background:var(--accent)">Generate & Start →</button>`);
      const buttons=document.querySelectorAll('#cg-s button');
      buttons.forEach((btn,i)=>{
        btn.onclick=()=>{
          window._cgSubj=subjects[i];
          buttons.forEach(b=>{
            b.classList.toggle('soft-raised',b===btn);
            b.classList.toggle('main-text',b===btn);
            b.classList.toggle('muted-text',b!==btn);
          });
        };
      });
    }
    function openPassProModal(stepPlan = null) {
      const info = student.pass || { plan: studentPlan, pendingRequest: null, plans: null };
      const plans = info.plans || {
        free: { id: 'free', label: 'Free', monthly: 0, yearly: 0, oneAiDaily: 5 },
        pro: { id: 'pro', label: 'Pass Pro', monthly: 199, yearly: 999, oneAiDaily: 50 },
        max: { id: 'max', label: 'Pass Pro Max', monthly: 399, yearly: 1999, oneAiDaily: -1 },
      };
      const cur = (info.plan === 'pro' || info.plan === 'max') ? info.plan : studentPlan;
      const pending = info.pendingRequest || null;
      const planLabel = (id) => id === 'max' ? 'Pass Pro Max' : id === 'pro' ? 'Pass Pro' : tr('Free Plan','मुफ़्त प्लान');
      const isYearly = passBilling === 'yearly';
      const priceStr = (p) => p === 0 ? '₹0' : '₹' + p.toLocaleString('en-IN');

      // Step 2: Checkout / Upgrade Request form for a selected paid tier
      if (stepPlan === 'pro' || stepPlan === 'max') {
        passSelectedCheckout = stepPlan;
        const p = plans[stepPlan];
        const amt = isYearly ? p.yearly : p.monthly;
        const per = isYearly ? tr('/year','/वर्ष') : tr('/month','/माह');
        if (!student.user) {
          openModal(`<div class="space-y-4">
            <div class="flex items-start justify-between gap-3">
              <div>
                <span class="gm-brief-kicker" style="margin-bottom:6px">${tr('SIGN IN TO UPGRADE','अपग्रेड हेतु लॉगिन करें')}</span>
                <h3 class="text-[22px] font-extrabold main-text">${planLabel(stepPlan)} · ${priceStr(amt)}${per}</h3>
              </div>
              <button type="button" class="gm-rect-btn gm-sq" onclick="closeModal()" aria-label="Close">${ICONS.close(16)}</button>
            </div>
            <p class="text-[13.5px] sub-text leading-relaxed">${tr('Create or sign in to your PaperOne student account so your Pass and OneAI quota attach directly to your account across devices.','अपना PaperOne खाता लॉगिन या रजिस्टर करें ताकि आपका पास और OneAI कोटा सीधे आपके अकाउंट से जुड़ जाए।')}</p>
            <div class="flex gap-2 pt-1">
              <button type="button" class="po-plan-btn is-ghost" onclick="openPassProModal(null)">← ${tr('Back to plans','प्लान देखें')}</button>
              <button type="button" class="po-plan-btn" onclick="closeModal();editProfile()">${tr('Sign in / Register','लॉगिन / रजिस्टर करें')} →</button>
            </div>
          </div>`);
          return;
        }
        openModal(`<div class="space-y-4">
          <div class="flex items-start justify-between gap-3">
            <div>
              <span class="gm-brief-kicker" style="margin-bottom:6px">${tr('UPGRADE CHECKOUT','अपग्रेड अनुरोध')}</span>
              <h3 class="text-[22px] font-extrabold main-text">${planLabel(stepPlan)}</h3>
            </div>
            <button type="button" class="gm-rect-btn gm-sq" onclick="closeModal()" aria-label="Close">${ICONS.close(16)}</button>
          </div>
          <div class="po-req-box space-y-2">
            <div class="flex items-baseline justify-between gap-2">
              <strong class="text-[14px] main-text">${planLabel(stepPlan)} (${isYearly ? tr('Yearly · 365 days','वार्षिक · 365 दिन') : tr('Monthly · 30 days','मासिक · 30 दिन')})</strong>
              <span class="text-[22px] font-extrabold main-text">${priceStr(amt)}</span>
            </div>
            <div class="text-[12.5px] sub-text">${stepPlan === 'max'
              ? tr('Includes all 7 exam cohorts + OneAI Unlimited doubts & solutions.','सभी 7 परीक्षाओं के टेस्ट + OneAI Unlimited डाउट्स शामिल हैं।')
              : tr('Includes all Pro tests, PYQs, live rank & 50 OneAI doubts/day.','सभी Pro टेस्ट, PYQs, लाइव रैंक और 50 OneAI डाउट्स/दिन शामिल हैं।')}</div>
          </div>
          <div class="space-y-2">
            <label class="block text-[12px] font-bold uppercase tracking-wider muted-text">${tr('Billing cycle','बिलिंग अवधि')}</label>
            <div class="po-billing-toggle">
              <button type="button" class="${!isYearly?'is-active':''}" onclick="passBilling='monthly';openPassProModal('${stepPlan}')">${tr('Monthly','मासिक')}</button>
              <button type="button" class="${isYearly?'is-active':''}" onclick="passBilling='yearly';openPassProModal('${stepPlan}')">${tr('Yearly','वार्षिक')}<span class="po-billing-save">-58%</span></button>
            </div>
          </div>
          <div class="space-y-1.5">
            <label for="po-upgrade-note" class="block text-[12px] font-bold uppercase tracking-wider muted-text">${tr('Phone / UPI Ref (optional)','फ़ोन / UPI संदर्भ (वैकल्पिक)')}</label>
            <input id="po-upgrade-note" type="text" maxlength="140" value="${escapeText(student.progress?.phone || '')}" placeholder="${tr('e.g. +91 98XXXXXXXX or UPI UTR','जैसे +91 98XXXXXXXX या UPI UTR')}" class="w-full px-3 py-2.5 text-[13.5px] main-text" style="border:1px solid var(--border);background:var(--surface);border-radius:2px" />
          </div>
          <p id="po-upgrade-err" class="hidden text-[12.5px] font-semibold" style="color:#B42318"></p>
          <p class="text-[12px] sub-text leading-relaxed">${tr('Submitting saves a verified upgrade request with a unique reference ID. Your PaperOne administrator activates the pass directly on your account (no online card charge happens here).','सबमिट करने पर एक रेफरेंस ID के साथ आपका अपग्रेड अनुरोध सेव होगा। PaperOne एडमिन सीधे आपके अकाउंट पर पास सक्रिय करेंगे।')}</p>
          <div class="flex gap-2">
            <button type="button" class="po-plan-btn is-ghost" onclick="openPassProModal(null)">← ${tr('Back','वापस')}</button>
            <button type="button" id="po-upgrade-submit" class="po-plan-btn" onclick="submitUpgradeRequest('${stepPlan}')">${tr('Submit upgrade request','अपग्रेड अनुरोध भेजें')} →</button>
          </div>
        </div>`);
        return;
      }

      // Main 3-tier comparison modal
      const pendingBanner = pending ? `<div class="po-req-box flex flex-wrap items-center justify-between gap-3">
        <div class="min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="po-plan-tag">${tr('PENDING ACTIVATION','सक्रियण बाकी')}</span>
            <strong class="text-[13.5px] main-text">${planLabel(pending.plan)} · ${pending.billing === 'yearly' ? tr('Yearly','वार्षिक') : tr('Monthly','मासिक')} · ${priceStr(pending.amount)}</strong>
          </div>
          <div class="text-[12px] sub-text mt-1">${tr('Ref ID','रेफरेंस ID')}: <code style="font-weight:700">${escapeText(pending.refCode)}</code>${pending.note ? ' · ' + escapeText(pending.note) : ''}</div>
        </div>
        <button type="button" class="gm-rect-btn" style="min-height:34px;font-size:12px" onclick="cancelUpgradeRequest()">${tr('Cancel request','रद्द करें')}</button>
      </div>` : '';

      openModal(`<div class="space-y-5">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span class="gm-brief-kicker" style="margin-bottom:6px">PAPERONE PASS · 3 LEVELS</span>
            <h3 class="text-[24px] font-extrabold main-text tracking-tight">${tr('Choose your study pass','अपना स्टडी पास चुनें')}</h3>
            <p class="text-[13.5px] sub-text mt-1">${tr('Current plan','वर्तमान प्लान')}: <strong class="main-text">${planLabel(cur)}</strong>${info.expiresAt ? ' · ' + tr('Valid till','वैधता') + ' ' + new Date(info.expiresAt).toLocaleDateString('en-IN') : ''}</p>
          </div>
          <div class="flex items-center gap-2.5">
            <div class="po-billing-toggle">
              <button type="button" class="${!isYearly?'is-active':''}" onclick="passBilling='monthly';openPassProModal(null)">${tr('Monthly','मासिक')}</button>
              <button type="button" class="${isYearly?'is-active':''}" onclick="passBilling='yearly';openPassProModal(null)">${tr('Yearly','वार्षिक')}<span class="po-billing-save">-58%</span></button>
            </div>
            <button type="button" class="gm-rect-btn gm-sq" onclick="closeModal()" aria-label="Close">${ICONS.close(16)}</button>
          </div>
        </div>
        ${pendingBanner}
        <div class="po-plan-grid">
          <div class="po-plan-card">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-extrabold uppercase tracking-widest muted-text">LEVEL 01 · FREE</span>
              ${cur==='free'?`<span class="po-plan-tag">${tr('CURRENT','चालू')}</span>`:''}
            </div>
            <div>
              <div class="po-plan-price">₹0</div>
              <div class="text-[12px] sub-text mt-1.5">${tr('Forever free starter access','हमेशा मुफ़्त शुरुआती एक्सेस')}</div>
            </div>
            <hr class="po-plan-divider" />
            <ul class="po-plan-list">
              <li><span>✓</span><span>${tr('Selected free mock tests','चुनिंदा मुफ़्त मॉक टेस्ट')}</span></li>
              <li><span>✓</span><span>${tr('Free revision sprints & notes','मुफ़्त रिवीज़न स्प्रिंट व नोट्स')}</span></li>
              <li><span>✓</span><span><strong>OneAI</strong> · ${tr('5 doubts / day','5 डाउट / दिन')}</span></li>
              <li><span>✓</span><span>${tr('Basic score breakdown','बेसिक स्कोर विश्लेषण')}</span></li>
            </ul>
            <button type="button" class="po-plan-btn is-ghost" ${cur==='free'?'disabled':''} onclick="closeModal();openMyTests()">${cur==='free' ? tr('Current plan','वर्तमान प्लान') : tr('Included','शामिल है')}</button>
          </div>

          <div class="po-plan-card is-featured">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-extrabold uppercase tracking-widest main-text">LEVEL 02 · PASS PRO</span>
              <span class="po-plan-tag">${cur==='pro' ? tr('ACTIVE','सक्रिय') : tr('POPULAR','लोकप्रिय')}</span>
            </div>
            <div>
              <div class="flex items-baseline gap-1.5">
                <span class="po-plan-price">${priceStr(isYearly ? plans.pro.yearly : plans.pro.monthly)}</span>
                <span class="text-[12.5px] sub-text font-semibold">${isYearly ? tr('/year','/वर्ष') : tr('/month','/माह')}</span>
              </div>
              <div class="text-[12px] sub-text mt-1.5">${isYearly ? tr('Just ₹83/month billed yearly','सिर्फ ₹83/माह (वार्षिक)') : tr('Billed monthly · cancel anytime','मासिक बिलिंग · कभी भी बदलें')}</div>
            </div>
            <hr class="po-plan-divider" />
            <ul class="po-plan-list">
              <li><span>✓</span><span>${tr('All cohort Pro mock tests','कोहोर्ट के सभी Pro मॉक टेस्ट')}</span></li>
              <li><span>✓</span><span>${tr('Full PYQ archive & sectional drills','पूरा PYQ व सेक्शनल ड्रिल बैंक')}</span></li>
              <li><span>✓</span><span>${tr('Live leaderboard & percentile','लाइव रैंक और पर्सेंटाइल')}</span></li>
              <li><span>✓</span><span><strong>OneAI</strong> · ${tr('50 doubts / day','50 डाउट / दिन')}</span></li>
            </ul>
            <button type="button" class="po-plan-btn" ${cur==='pro'?'disabled':''} onclick="openPassProModal('pro')">${cur==='pro' ? tr('Active plan','सक्रिय प्लान') : (pending?.plan==='pro' ? tr('Update Pro request','Pro अनुरोध बदलें') : tr('Upgrade to Pass Pro','Pass Pro लें'))} →</button>
          </div>

          <div class="po-plan-card is-max">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-extrabold uppercase tracking-widest whitespace-nowrap" style="color:#E7E8EC">LEVEL 03 · MAX</span>
              <span class="po-plan-tag">${cur==='max' ? tr('ACTIVE','सक्रिय') : 'ONEAI UNLIMITED'}</span>
            </div>
            <div>
              <div class="flex items-baseline gap-1.5">
                <span class="po-plan-price">${priceStr(isYearly ? plans.max.yearly : plans.max.monthly)}</span>
                <span class="text-[12.5px] sub-text font-semibold">${isYearly ? tr('/year','/वर्ष') : tr('/month','/माह')}</span>
              </div>
              <div class="text-[12px] sub-text mt-1.5">${isYearly ? tr('Just ₹167/month · all 7 exams','सिर्फ ₹167/माह · सभी 7 परीक्षाएँ') : tr('Billed monthly · all 7 exams','मासिक बिलिंग · सभी 7 परीक्षाएँ')}</div>
            </div>
            <hr class="po-plan-divider" />
            <ul class="po-plan-list">
              <li><span>✓</span><span><strong>${tr('OneAI Unlimited','OneAI अनलिमिटेड')}</strong> · ${tr('no daily cap','कोई दैनिक सीमा नहीं')}</span></li>
              <li><span>✓</span><span>${tr('Everything in Pass Pro across all 7 exams','Pass Pro + सभी 7 परीक्षाओं का एक्सेस')}</span></li>
              <li><span>✓</span><span>${tr('Photo & step-by-step AI solutions','फ़ोटो और स्टेप-बाय-स्टेप AI समाधान')}</span></li>
              <li><span>✓</span><span>${tr('Smart Mistake drills & priority support','स्मार्ट मिस्टेक ड्रिल व प्रायोरिटी सपोर्ट')}</span></li>
            </ul>
            <button type="button" class="po-plan-btn" ${cur==='max'?'disabled':''} onclick="openPassProModal('max')">${cur==='max' ? tr('Active plan','सक्रिय प्लान') : (pending?.plan==='max' ? tr('Update Max request','Max अनुरोध बदलें') : tr('Upgrade to Pro Max','Pro Max लें'))} →</button>
          </div>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2 text-[12px] sub-text pt-1">
          <span>${tr('No auto-charge happens here — submit an upgrade request to get a ref ID and activate via PaperOne Admin.','यहाँ कोई ऑटो-पेमेंट नहीं कटता — अनुरोध भेजें, रेफरेंस ID पाएँ और PaperOne एडमिन से सक्रिय कराएँ।')}</span>
          <button type="button" class="font-bold main-text underline cursor-pointer bg-transparent border-0" onclick="closeModal();openMyTests()">${tr('Browse free tests','मुफ़्त टेस्ट देखें')}</button>
        </div>
      </div>`, 'wide');
    }
    async function submitUpgradeRequest(plan) {
      const btn = document.getElementById('po-upgrade-submit');
      const err = document.getElementById('po-upgrade-err');
      const note = document.getElementById('po-upgrade-note')?.value?.trim() || '';
      if (btn) { btn.disabled = true; btn.textContent = tr('Submitting…','भेजा जा रहा है…'); }
      if (err) { err.classList.add('hidden'); err.textContent = ''; }
      try {
        const updated = await student.requestUpgrade({ plan, billing: passBilling, note });
        toast(tr('Upgrade request saved · Ref ','अनुरोध सेव हुआ · Ref ') + (updated.pendingRequest?.refCode || ''));
        openPassProModal(null);
        renderTab();
      } catch (e) {
        if (err) { err.textContent = e.message || tr('Could not submit request.','अनुरोध भेजा नहीं जा सका।'); err.classList.remove('hidden'); }
        if (btn) { btn.disabled = false; btn.textContent = tr('Submit upgrade request','अपग्रेड अनुरोध भेजें') + ' →'; }
      }
    }
    async function cancelUpgradeRequest() {
      try {
        await student.cancelUpgrade();
        toast(tr('Upgrade request cancelled','अपग्रेड अनुरोध रद्द हुआ'));
        openPassProModal(null);
        renderTab();
      } catch (e) {
        toast(e.message || tr('Could not cancel request.','रद्द नहीं किया जा सका।'));
      }
    }
    function openAiDoubtSolver(initialPrompt) {
      if (window.OneAIWidget) {
        window.OneAIWidget.open(typeof initialPrompt === 'string' ? initialPrompt : undefined);
        return;
      }
      const existing = document.querySelector('script[src="/oneai-widget.js"]');
      if (existing) {
        existing.addEventListener('load', () => window.OneAIWidget?.open(initialPrompt), { once: true });
        return;
      }
      const s = document.createElement('script');
      s.src = '/oneai-widget.js';
      s.onload = () => window.OneAIWidget?.open(initialPrompt);
      document.body.appendChild(s);
    }
    let batchFilter = 'all', batchQuery = '';
    let lessonSubject = '', lessonChapter = '';
    let briefingScroll = 0;
    let activeBatchId = null, batchTab = 'lectures';
    let playerState = null; // { batchId, lecId, playing, pct, speed }
    let testCat = 'all', onlyExamTests = true;
    let activeTest = null; // { test, qIdx, answers, marked, secsLeft, timerId }
    let activeResult = null; // { test, score, total, cor, wrg, skip, answers, timeSec }
    let resultFilter = 'all', resultSubject = 'All';
    let attempts = Object.create(null);
    let practiceTab = 'cards', fcIdx = 0, fcFlip = false;

    /* ---------- UTILS ---------- */
    function toast(msg) {
      const el = document.getElementById('toast');
      el.textContent = msg;
      el.classList.remove('hidden');
      clearTimeout(toast._t);
      toast._t = setTimeout(() => el.classList.add('hidden'), 2100);
    }

    function openModal(html, mode = '') {
      const sheet = document.getElementById('modal-sheet');
      const bg = document.getElementById('modal-backdrop');
      const isDrawer = mode === 'drawer';
      const isWide = mode === 'wide';
      sheet.innerHTML = html;
      bg.scrollTop = 0;
      bg.classList.toggle('is-drawer', isDrawer);
      sheet.classList.toggle('po-drawer-sheet', isDrawer);
      sheet.classList.toggle('po-wide-sheet', isWide);
      sheet.style.animation = 'none';
      void sheet.offsetWidth;
      sheet.style.animation = isDrawer
        ? 'poDrawerIn 0.24s cubic-bezier(.22,1,.36,1) both'
        : 'poModalIn 0.2s cubic-bezier(.22,1,.36,1) both';
      bg.classList.remove('hidden');
      bg.style.display = 'flex';
    }
    function closeModal() {
      const bg = document.getElementById('modal-backdrop');
      const sheet = document.getElementById('modal-sheet');
      if (sheet.querySelector('#po-backup, #po-backup-code, #po-reset-form')) sheet.replaceChildren();
      if (activeTest?.paused) activeTest.paused = false;
      bg.classList.remove('is-drawer');
      bg.classList.add('hidden');
      sheet.classList.remove('po-drawer-sheet', 'po-wide-sheet');
      bg.style.display = 'none';
    }

    /* ---------- PAPERADMIN CATALOG AND EXAM POLICY ---------- */
    let proctorPolicy = { autoFullscreen: true, blockScreenshots: true, tabSwitchLimit: 3, watermark: true, disableCopy: true, shuffleQuestions: false };
    let preTest = null; // test object awaiting briefing confirmation
    let preTestAgreed = false;
    let playerTab = 'summary'; // 'summary' | 'poll' | 'chat'

    // Both the Flutter studio and the web CMS publish to this endpoint.
    function addPublishedTest(t) {
      if (!t?.id || syncedIds.has(t.id)) return;
      const questions = t.questions || t.qs;
      if (!Array.isArray(questions) || !questions.length) return;
      const qs = questions.map(q => {
        const kind = String(q.type || '').toLowerCase();
        const numeric = ['numeric','numerical','integer'].includes(kind);
        const multiple = ['multicorrect','multi_correct','multi'].includes(kind);
        return {
          ...q, type: numeric ? 'numeric' : multiple ? 'multiCorrect' : 'mcq',
          marks: Number(q.marks ?? 4), negativeMarks: Number(q.negativeMarks ?? 1),
          q: q.q ?? q.text, subj: q.subj ?? q.subject ?? 'General',
          opts: q.opts ?? q.options ?? [], ans: q.ans ?? q.correctIndex ?? 0,
          exp: q.exp ?? q.explanation ?? '', img: q.imageUrl || q.img,
          optImgs: q.optionImageUrls || q.optImgs, expImg: q.explanationImageUrl || q.expImg,
        };
      });
      const rawCategory=String(t.cat||t.category||'full').toLowerCase();
      const cat=({fullmock:'full',drill:'sectional'})[rawCategory]||rawCategory;
      const existing=ALL_TESTS.findIndex(item=>item.id===t.id);
      if(existing>=0)ALL_TESTS.splice(existing,1);
      syncedIds.add(t.id);
      ALL_TESTS.unshift({
        ...t, desc:String(t.description??t.desc??''), qs, cat, exam: t.exam || t.examId, catLabel: t.catLabel || (cat==='full'?'Full mock':cat.toUpperCase()),
        diff: t.diff || t.difficulty, mins: t.mins || t.durationMinutes || qs.length * 2,
        attempts: t.attempts || 'New', tag: t.tag || t.syllabusTag || 'Practice',
        marks: t.marks ?? t.totalMarks ?? qs.reduce((sum,q) => sum + (q.marks ?? 4), 0),
      });
    }
    let catalogSynced=false;
    const syncedIds=new Set();
    function syncFromAdminPortal() {
      if(catalogSynced)return;
      try {
        const p = JSON.parse(safeGet('softprep_proctor_policy', 'null'));
        if (p) proctorPolicy = { ...proctorPolicy, ...p };
        const ann = safeGet('softprep_announcement', null);
        if (ann !== null && ann.trim() !== '') liveAnnouncement = ann.trim();
        const extra = JSON.parse(safeGet('softprep_published_tests', '[]'));
        if (Array.isArray(extra)) {
          extra.slice().reverse().forEach(t => {
            addPublishedTest(t);
          });
        }
      } catch {}
    }

    function rememberExamOrigin() {
      if (activeResult && activeBatchId) return;
      briefingOrigin = activeTab;
      briefingScroll = window.scrollY;
    }
    let testSectionFilter = '', testFreeOnly = false, testMineOnly = false;
    function openMyTests() {
      testCat = 'all';
      testFreeOnly = false;
      testSectionFilter = '';
      testQuery = '';
      testMineOnly = true;
      setTab('tests');
    }
    function openMyBatches() {
      batchFilter = 'enrolled';
      batchQuery = '';
      setTab('batches');
    }
    function openAllBatches() {
      batchFilter = 'all';
      batchQuery = '';
      setTab('batches');
    }
    function renderInAppTests(body, title, sub) {
      const exam = EXAMS.find(e => e.id === selectedExam) || EXAMS[0];
      const allCohortTests = examTests();
      const sections = [...new Set(allCohortTests.map(t => (t.categorySection || '').trim()).filter(Boolean))].sort();
      title.textContent = testMineOnly ? `${exam.short} · ${tr('Your tests','आपके टेस्ट')}` : `${exam.short} ${tr('Tests','टेस्ट सीरीज़')}`;
      sub.textContent = testMineOnly
        ? `${exam.name} · ${tr('Your attempted, saved & unlocked tests','आपके दिए गए, सेव्ड व अनलॉक टेस्ट')}`
        : `${exam.name} · ${allCohortTests.length} ${tr(allCohortTests.length === 1 ? 'test' : 'tests', 'टेस्ट')}`;
      const cats = [
        ['all', tr('All','सभी')],
        ['full', tr('Full mock','मॉक')],
        ['live', tr('Live','लाइव')],
        ['sectional', tr('Drill','अभ्यास')],
        ['pyq', 'PYQ'],
      ];
      body.innerHTML = `<div class="po-tests-wrap">
        <div class="po-tests-bar">
          <div class="po-tests-search">
            ${ICONS.search(16,'var(--muted)')}
            <input id="po-test-search" type="search" value="${escapeText(testQuery)}" placeholder="${tr('Search mock tests or topics...','मॉक टेस्ट या विषय खोजें...')}" oninput="testQuery=this.value;updateInAppTestsGrid()" />
          </div>
          <div class="po-tests-cats">
            <button type="button" class="po-chip-btn ${testMineOnly?'is-active':''}" onclick="testMineOnly=!testMineOnly;renderTab()">${tr('My tests','मेरे टेस्ट')}</button>
            ${cats.map(([id,lbl]) => `<button type="button" class="po-chip-btn ${!testMineOnly&&testCat===id?'is-active':''}" onclick="testMineOnly=false;testCat='${id}';renderTab()">${lbl}</button>`).join('')}
            <button type="button" class="po-chip-btn ${testFreeOnly?'is-active':''}" onclick="testFreeOnly=!testFreeOnly;renderTab()">${tr('Free only','केवल मुफ़्त')}</button>
          </div>
        </div>
        ${sections.length ? `<div class="po-tests-sections">
          <button type="button" class="po-chip-btn ${!testSectionFilter?'is-active':''}" onclick="testSectionFilter='';renderTab()">${tr('All sections','सभी सेक्शन')}</button>
          ${sections.map(sec => `<button type="button" class="po-chip-btn ${testSectionFilter===sec?'is-active':''}" onclick="testSectionFilter='${escapeText(sec)}';renderTab()">${escapeText(sec)}</button>`).join('')}
        </div>` : ''}
        <div id="po-tests-count" class="po-tests-count"></div>
        <div id="po-tests-grid" class="po-tests-grid"></div>
      </div>`;
      updateInAppTestsGrid();
    }
    function updateInAppTestsGrid() {
      const grid = document.getElementById('po-tests-grid');
      const countEl = document.getElementById('po-tests-count');
      if (!grid) return;
      const q = (testQuery || '').trim().toLowerCase();
      const rows = examTests().filter(t => {
        if (testMineOnly && !(attempts[t.id] || savedMock?.testId === t.id || !t.isPro || hasPassPro)) return false;
        if (!testMineOnly && testCat !== 'all' && t.cat !== testCat) return false;
        if (testFreeOnly && t.isPro) return false;
        if (testSectionFilter && (t.categorySection || '').trim() !== testSectionFilter) return false;
        if (!q) return true;
        return [t.title, t.tag || '', t.desc || '', t.syllabus || '', t.categorySection || '', t.template || '', ...t.qs.map(x => x.subj || '')].join(' ').toLowerCase().includes(q);
      });
      if (countEl) countEl.textContent = `${rows.length} ${tr(rows.length === 1 ? 'test available' : 'tests available', 'टेस्ट उपलब्ध')}`;
      grid.innerHTML = rows.length
        ? rows.map(t => testCard(t)).join('')
        : `<div class="soft-card p-8 text-center" style="grid-column:1/-1"><p class="font-bold main-text">${tr('No matching tests for your cohort','कोई टेस्ट नहीं मिला')}</p><button type="button" class="gm-rect-btn mt-3" onclick="testCat='all';testFreeOnly=false;testSectionFilter='';testQuery='';renderTab()">${tr('Clear filters','फ़िल्टर हटाएँ')}</button></div>`;
    }

    function buildNotifications() {
      const items = [];
      if (liveAnnouncement) {
        items.push({ id: 'ann:' + liveAnnouncement.slice(0, 40), kind: tr('Notice','सूचना'), title: liveAnnouncement, action: "closeNotifications()" });
      }
      const next = examTests().find(t => t.qs.length && !attempts[t.id] && (!t.isPro || hasPassPro));
      if (next) {
        items.push({ id: 'mock:' + next.id, kind: tr('Recommended mock','सुझाया गया टेस्ट'), title: `${next.title} (${next.qs.length} Qs · ${next.mins} min)`, action: `closeNotifications();briefingOrigin='home';openTestBriefing('${next.id}')` });
      }
      const checks = todayChecks();
      const left = dailyTasks.filter((_, i) => !(checks & (1 << i))).length;
      if (left > 0) {
        items.push({ id: 'plan:' + new Date().toISOString().slice(0, 10) + ':' + left, kind: tr('Daily plan','आज की योजना'), title: `${left} ${tr(left===1?'task remaining today':'tasks remaining today','कार्य बाकी')}`, action: "closeNotifications();setTab('home')" });
      }
      const latestAttempt = Object.values(attempts)[0];
      if (latestAttempt) {
        items.push({ id: 'res:' + latestAttempt.test.id + ':' + latestAttempt.score, kind: tr('Latest result','ताज़ा परिणाम'), title: `${latestAttempt.test.title} · ${latestAttempt.score}/${latestAttempt.total}`, action: `closeNotifications();viewAnalysis('${latestAttempt.test.id}')` });
      }
      return items;
    }
    function notifSeenSet() {
      const serverIds = Array.isArray(student.progress?.notifRead) ? student.progress.notifRead : [];
      try { return new Set([...JSON.parse(safeGet('paperone_notif_read', '[]')), ...serverIds]); } catch { return new Set(serverIds); }
    }
    function syncNotifications() {
      const dot = document.getElementById('po-notif-dot');
      if (!dot) return;
      const items = buildNotifications();
      const seen = notifSeenSet();
      const unread = items.filter(i => !seen.has(i.id)).length;
      dot.classList.toggle('hidden', unread === 0);
    }
    function markAllNotificationsRead() {
      const ids = buildNotifications().map(i => i.id).slice(0, 80);
      safeSet('paperone_notif_read', JSON.stringify(ids));
      if (student.user) student.set('notifRead', ids);
      syncNotifications();
      renderNotificationsPanel();
    }
    function renderNotificationsPanel() {
      const panel = document.getElementById('po-notif-panel');
      if (!panel) return;
      const items = buildNotifications();
      const seen = notifSeenSet();
      const unreadCount = items.filter(i => !seen.has(i.id)).length;
      panel.innerHTML = `<div class="po-notif-head">
          <span class="po-notif-head-title"><strong>${tr('Notifications','सूचनाएँ')}</strong>${unreadCount ? `<span class="po-notif-count">${unreadCount}</span>` : ''}</span>
          ${unreadCount ? `<button type="button" onclick="markAllNotificationsRead()">${tr('Mark all read','सब पढ़ा हुआ')}</button>` : `<span class="po-notif-ok">${tr('All read','सब पढ़ा')}</span>`}
        </div>
        <div class="po-notif-list">${items.length ? items.map(item => `<button type="button" class="po-notif-item ${seen.has(item.id)?'':'is-unread'}" onclick="${item.action}">
          <span class="po-notif-row-top">
            <span class="po-notif-kind">${escapeText(item.kind)}</span>
            ${seen.has(item.id) ? '' : '<span class="po-notif-unread-dot" aria-label="Unread"></span>'}
          </span>
          <span class="po-notif-title">${escapeText(item.title)}</span>
        </button>`).join('') : `<p class="po-notif-empty">${tr('You are all caught up.','कोई नई सूचना नहीं है।')}</p>`}</div>`;
    }
    function closeNotifications() {
      const panel = document.getElementById('po-notif-panel');
      const btn = document.getElementById('po-notif-btn');
      if (panel) panel.classList.add('hidden');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    }
    function toggleNotifications(e) {
      e?.stopPropagation?.();
      const panel = document.getElementById('po-notif-panel');
      const btn = document.getElementById('po-notif-btn');
      if (!panel || !btn) return;
      const opening = panel.classList.contains('hidden');
      if (opening) {
        renderNotificationsPanel();
        panel.classList.remove('hidden');
        btn.setAttribute('aria-expanded', 'true');
      } else {
        closeNotifications();
      }
    }
    document.addEventListener('click', e => {
      if (!e.target.closest?.('.po-notif-wrap')) closeNotifications();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') closeNotifications();
    });

    function openTestBriefing(testId) {
      rememberExamOrigin();
      syncFromAdminPortal();
      const t = ALL_TESTS.find(x => x.id === testId);
      if (!t) return;
      if (testAccess(t)==='pro') return openPassProModal();
      if (testAccess(t)==='locked') return toast(tr('Scheduled','निर्धारित'));
      clearTestTimer();
      disableProctoringGuards();
      activeTest = null;
      activeResult = null;
      preTest = t;
      preTestAgreed = false;
      activeTab = 'tests';
      if (/^\/study\//.test(location.pathname)) {
        const nextUrl = '/study/tests?exam=' + encodeURIComponent(selectedExam) + '&test=' + encodeURIComponent(t.id);
        if (location.pathname + location.search !== nextUrl) history.pushState({ tab: 'tests', test: t.id }, '', nextUrl);
      }
      renderNav(activeTab);
      renderTab();
      safeScrollTop();
    }

    function startMockTimer() {
      clearTestTimer();
      activeTest.timerId = setInterval(() => {
        if (!activeTest || activeTest.paused) return;
        activeTest.secsLeft--;
        activeTest.questionSeconds = activeTest.questionSeconds || {};
        activeTest.questionSeconds[activeTest.qIdx] = (activeTest.questionSeconds[activeTest.qIdx] || 0) + 1;
        const qClock = document.getElementById('question-clock');
        if (qClock) qClock.textContent = formatClock(activeTest.questionSeconds[activeTest.qIdx]);
        const clk = document.getElementById('mock-clock');
        if (clk) clk.textContent = formatClock(Math.max(0, activeTest.secsLeft));
        if (activeTest.secsLeft % 2 === 0) persistMock();
        if (activeTest.secsLeft <= 0) submitMock();
      }, 1000);
    }

    function beginProctoredExam(testId, replaceSaved = false) {
      if (!preTestAgreed) { toast('Please agree to the exam instructions first'); return; }
      const raw = ALL_TESTS.find(t => t.id === testId);
      if (!raw || testAccess(raw)!=='open') return;
      if (savedMock && !replaceSaved) {
        if (savedMock.testId === testId) return resumeSavedMock();
        openModal(`<h3 class="text-lg font-semibold">${tr('Replace unfinished test?', 'अधूरा टेस्ट बदलें?')}</h3>
          <p class="mt-2">${tr('Starting this test will discard your saved answers.', 'नया टेस्ट शुरू करने से पुराने जवाब हट जाएँगे।')}</p>
          <button class="primary-action w-full mt-4" onclick="closeModal();beginProctoredExam(preTest.id,true)">${tr('Start new test','नया टेस्ट शुरू करें')}</button>
          <button class="w-full py-3 mt-1" onclick="closeModal()">${tr('Keep saved answers','जवाब सुरक्षित रखें')}</button>`);
        return;
      }
      const order = raw.qs.map((_, i) => i);
      if (proctorPolicy.shuffleQuestions) order.sort(() => Math.random() - 0.5);
      const test = { ...raw, order, qs: order.map(i => raw.qs[i]) };
      preTest = null;
      activeResult = null;
      activeTest = { test, qIdx: 0, answers: {}, marked: {}, questionSeconds: {}, secsLeft: test.mins * 60, violations: 0, timerId: null };
      persistMock();
      if (proctorPolicy.autoFullscreen && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
      enableProctoringGuards();
      startMockTimer();
      renderTab();
      safeScrollTop();
    }

    function resumeSavedMock() {
      if (!savedMock) return;
      let test = ALL_TESTS.find(t => t.id === savedMock.testId);
      if (!test) { clearSavedMock(); renderTab(); return; }
      if (!preTest) rememberExamOrigin();
      activeTab = 'tests';
      if (/^\/study\//.test(location.pathname)) {
        const nextUrl = '/study/tests?exam=' + encodeURIComponent(selectedExam) + '&test=' + encodeURIComponent(test.id);
        if (location.pathname + location.search !== nextUrl) history.pushState({ tab: 'tests', test: test.id }, '', nextUrl);
      }
      renderNav(activeTab);
      const order = savedMock.order;
      if (Array.isArray(order) && order.length === test.qs.length && order.every(i => test.qs[i])) {
        test = {...test, order, qs: order.map(i => test.qs[i])};
      }
      preTest = null;
      activeResult = null;
      activeTest = {
        test,
        qIdx: Math.min(savedMock.qIdx || 0, test.qs.length - 1),
        answers: savedMock.answers || {},
        marked: savedMock.marked || {},
        questionSeconds: savedMock.questionSeconds || {},
        secsLeft: Math.max(0, savedMock.secsLeft ?? test.mins * 60),
        violations: savedMock.violations || 0,
        timerId: null
      };
      if (proctorPolicy.autoFullscreen && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
      enableProctoringGuards();
      startMockTimer();
      toast('Resumed your saved exam!');
      renderTab();
      safeScrollTop();
    }

    function triggerViolation(reason) {
      if (!activeTest) return;
      activeTest.violations = (activeTest.violations || 0) + 1;
      const lim = proctorPolicy.tabSwitchLimit || 3;
      const badge = document.getElementById('proctor-badge');
      if (badge) badge.textContent = `${activeTest.violations}/${lim}`;
      if (activeTest.violations >= lim) {
        disableProctoringGuards();
        toast(`Auto-submitted: ${lim} proctoring violations reached`);
        submitMock(true);
        return;
      }
      const shield = document.getElementById('privacy-shield');
      document.getElementById('shield-msg').textContent = `${reason} Returning to exam is mandatory — further violations will auto-submit your test.`;
      document.getElementById('shield-count').textContent = `Warning ${activeTest.violations} of ${lim}`;
      shield.classList.remove('hidden');
      shield.style.display = 'flex';
      activeTest.paused = true;
    }

    function dismissPrivacyShield() {
      const shield = document.getElementById('privacy-shield');
      shield.classList.add('hidden');
      shield.style.display = 'none';
      if (activeTest) {
        activeTest.paused = false;
        if (proctorPolicy.autoFullscreen && !document.fullscreenElement && document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().catch(() => {});
        }
      }
    }

    function _onVis() { if (document.hidden && activeTest && !activeTest.paused) triggerViolation('Tab switch / background detected.'); }
    function _onKey(e) {
      if (!activeTest) return;
      const k = (e.key || '').toLowerCase();
      if (e.key === 'PrintScreen' || (proctorPolicy.blockScreenshots && e.metaKey && e.shiftKey && (k === 's' || k === '3' || k === '4' || k === '5'))) {
        e.preventDefault();
        triggerViolation('Screenshot attempt detected & blocked.');
      }
      if (proctorPolicy.disableCopy && ((e.ctrlKey || e.metaKey) && ['c','s','p','u'].includes(k) || e.key === 'F12')) {
        e.preventDefault();
        toast('Copy / inspect disabled during exam');
      }
    }
    function _onCtx(e) { if (activeTest && proctorPolicy.disableCopy) { e.preventDefault(); toast('Right-click disabled during exam'); } }
    function _onFs() { if (activeTest && proctorPolicy.autoFullscreen && !document.fullscreenElement && !activeTest.paused) triggerViolation('Exited fullscreen mode.'); }

    function enableProctoringGuards() {
      document.body?.classList?.add('proctoring-lock');
      const wm = document.getElementById('exam-watermark');
      if (proctorPolicy.watermark && wm) {
        wm.innerHTML = `<div class="wm-grid">${Array(18).fill(`<span>${escapeText(userEmail)}<br/>PAPERONE PROCTORED</span>`).join('')}</div>`;
        wm.classList.remove('hidden');
      }
      document.addEventListener('visibilitychange', _onVis);
      document.addEventListener('keydown', _onKey);
      document.addEventListener('contextmenu', _onCtx);
      document.addEventListener('fullscreenchange', _onFs);
    }

    function disableProctoringGuards() {
      document.body?.classList?.remove('proctoring-lock');
      const wm = document.getElementById('exam-watermark');
      if (wm) wm.classList.add('hidden');
      const sh = document.getElementById('privacy-shield');
      if (sh) { sh.classList.add('hidden'); sh.style.display = 'none'; }
      document.removeEventListener('visibilitychange', _onVis);
      document.removeEventListener('keydown', _onKey);
      document.removeEventListener('contextmenu', _onCtx);
      document.removeEventListener('fullscreenchange', _onFs);
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    }

    function ringSvg(pct, label, sub, size = 84, stroke = 4.6, color = 'var(--accent)') {
      const r = 34, c = 2 * Math.PI * r;
      const off = c * (1 - Math.max(0, Math.min(1, pct)));
      const inner = Math.round(size * 0.65);
      return `<div class="po-ring relative shrink-0 flex items-center justify-center" style="width:${size}px;height:${size}px">
        <div class="soft-well absolute inset-0 rounded-full"></div>
        <svg class="absolute inset-1 -rotate-90" viewBox="0 0 80 80">
          <circle cx="40" cy="40" r="${r}" fill="none" stroke="var(--divider)" stroke-width="${stroke}"/>
          <circle cx="40" cy="40" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${off}" style="transition:stroke-dashoffset 0.5s ease"/>
        </svg>
        <div class="soft-raised rounded-full flex flex-col items-center justify-center relative z-10" style="width:${inner}px;height:${inner}px">
          <span class="font-extrabold leading-none main-text" style="font-size:${Math.round(size*0.185)}px">${label}</span>
          ${sub ? `<span class="font-bold muted-text leading-none mt-0.5 whitespace-nowrap" style="font-size:${Math.max(8, Math.round(size*0.1))}px">${sub}</span>` : ''}
        </div>
      </div>`;
    }

    /* ---------- SYSTEM-ADAPTIVE THEME (Auto / Light / Dark) ---------- */
    function applyTheme() {
      isDark = themeMode === 'dark' || (themeMode === 'system' && getSysDark());
      document.documentElement.classList.toggle('theme-dark', isDark);
      document.documentElement.classList.toggle('theme-light', !isDark);
      document.documentElement.style.backgroundColor = isDark ? '#111215' : '#FAFBFC';
      syncThemeIcons();
      const appView = document.getElementById('app-view');
      if (appView && !appView.classList.contains('hidden')) {
        renderNav(activeTab);
        renderTab();
      }
    }
    function setThemeMode(mode, ev) {
      haptic('light');
      themeMode = mode;
      safeSet('softprep_theme_mode', mode);
      const nextDark = mode === 'dark' || (mode === 'system' && getSysDark());
      const doSwap = () => {
        applyTheme();
        ['theme-knob-auth', 'theme-knob-app', 'theme-knob-cohort'].forEach(id => {
          const el = document.getElementById(id);
          if (el) { el.classList.remove('theme-pop'); void el.offsetWidth; el.classList.add('theme-pop'); }
        });
      };
      if (nextDark !== isDark && document.startViewTransition && ev && typeof ev.clientX === 'number') {
        try {
          const x = ev.clientX, y = ev.clientY;
          const endR = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
          const vt = document.startViewTransition(doSwap);
          vt.ready.then(() => {
            document.documentElement.animate(
              { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${endR}px at ${x}px ${y}px)`] },
              { duration: 480, easing: 'cubic-bezier(.22,1,.36,1)', pseudoElement: '::view-transition-new(root)' }
            );
          }).catch(() => {});
        } catch { doSwap(); }
      } else {
        doSwap();
      }
      toast(mode === 'system' ? tr('Following device theme','सिस्टम थीम चालू') : (mode === 'dark' ? tr('Dark mode on','डार्क मोड चालू') : tr('Light mode on','लाइट मोड चालू')));
    }
    function syncThemeIcons() {
      const ic = isDark ? ICONS.moon(15) : ICONS.sun(16);
      ['theme-knob-cohort', 'theme-knob-auth', 'theme-knob-app'].forEach(id => {
        const el = document.getElementById(id);
        if (el) { el.innerHTML = ic; el.style.transform = ''; }
      });
    }
    function toggleTheme(ev) {
      setThemeMode(isDark ? 'light' : 'dark', ev);
    }
    try {
      const mq = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');
      if (mq) {
        const onSysTheme = () => { if (themeMode === 'system') applyTheme(); };
        if (mq.addEventListener) mq.addEventListener('change', onSysTheme);
        else if (mq.addListener) mq.addListener(onSysTheme);
      }
    } catch {}

    function editProfile(){student.form()}
    function openEditProfileModal() {
      if (!student.user) return student.form();
      openModal(`<form id="po-edit-profile" class="po-auth-form">
        <div class="flex items-center justify-between">
          <h3 class="text-[18px] font-extrabold main-text">${tr('Edit Profile','प्रोफ़ाइल संपादित करें')}</h3>
          <button type="button" class="gm-rect-btn gm-sq" onclick="closeModal()" aria-label="Close">${ICONS.close(16)}</button>
        </div>
        <label class="po-field"><span>${tr('Full name','पूरा नाम')}</span><input name="name" required maxlength="60" value="${escapeText(userName)}" /></label>
        <label class="po-field"><span>${tr('Phone number','फ़ोन नंबर')}</span><input name="phone" type="tel" maxlength="16" value="${escapeText(student.progress?.phone || '')}" placeholder="e.g. 9876543210" /></label>
        <p role="alert" class="po-auth-error"></p>
        <button type="submit" class="gm-brief-cta">${tr('Save changes','परिवर्तन सेव करें')}</button>
      </form>`);
      const form = document.getElementById('po-edit-profile');
      if (form) form.onsubmit = async (e) => {
        e.preventDefault();
        const err = form.querySelector('[role="alert"]');
        const btn = form.querySelector('button[type="submit"]');
        btn.disabled = true; err.textContent = '';
        try {
          await student.updateProfile({ name: form.elements.name.value, phone: form.elements.phone.value });
          closeModal();
          toast(tr('Profile updated','प्रोफ़ाइल अपडेट हो गई'));
          renderTab();
        } catch (ex) {
          btn.disabled = false;
          err.textContent = ex.message || tr('Could not save changes','सेव नहीं हो सका');
        }
      };
    }
    function signOut(){student.logout()}

    /* ---------- EXAM PICKER (PROFILE ONLY, WITH CRISP ICONS) ---------- */
    function openExamModal() {
      haptic('light');
      openModal(`
        <div class="flex items-center justify-between gap-3 mb-4">
          <div>
            <h3 class="text-[19px] font-extrabold main-text leading-tight">${tr('Switch Cohort / Exam','कोहोर्ट / परीक्षा बदलें')}</h3>
            <p class="text-[12px] muted-text mt-0.5">${tr('Tests, countdown & batches adapt instantly','टेस्ट, काउंटडाउन व बैच तुरंत बदलते हैं')}</p>
          </div>
          <button onclick="haptic('select');closeModal()" class="gm-rect-btn gm-sq" aria-label="Close">${ICONS.close(16)}</button>
        </div>
        <div class="po-exam-modal-list">
          ${EXAMS.map(ex => {
            const on = ex.id === selectedExam;
            return `<button type="button" onclick="chooseCohort('${ex.id}');closeModal();activeBatchId=null;setTab(activeTab);" class="po-exam-modal-row ${on?'is-selected':''}" aria-pressed="${on}">
              <span class="po-exam-icon-box">${examIcon(ex.id, 18)}</span>
              <span class="text-left flex-1 min-w-0">
                <strong class="block text-[14.5px] font-extrabold main-text truncate">${escapeText(ex.name)}</strong>
                <small class="block text-[12px] muted-text truncate">${escapeText(ex.sub)}</small>
              </span>
              <span class="po-cohort-check">${on ? ICONS.check(13, 'currentColor') : ''}</span>
            </button>`;
          }).join('')}
        </div>`);
    }

    /* ---------- NAVIGATION ---------- */
    function renderNav(t) {
      const labels={home:tr('Home','होम'),batches:tr('Batches','बैच'),tests:tr('Tests','टेस्ट'),practice:tr('Practice','अभ्यास'),profile:tr('Profile','प्रोफ़ाइल')}
      const order=(studentDesign?.tabs||Object.keys(labels).map(id=>({id}))).slice()
      const tabs=order.filter(row=>Object.hasOwn(labels,row.id)).map(row=>({id:row.id,label:row.id==='home'?labels.home:(row.label||labels[row.id])}))
      const profilePosition=tabs.findIndex(row=>row.id==='profile');
      tabs.splice(profilePosition<0?tabs.length:profilePosition,0,{id:'library',label:tr('Library','लाइब्रेरी')});
      window.dispatchEvent(new CustomEvent('study:navigation',{detail:{current:t,tabs}}))
    }
    const studyTabs = ['home','batches','tests','practice','library','profile'];
    function requiresAccount(tab) {
      return !student.user && (tab==='home'||tab==='profile');
    }
    function requestAccount() {
      activeTab='account';
      history.replaceState(null,'','/study/account');
      document.getElementById('study-loading').classList.add('hidden');
      document.getElementById('cohort-view').classList.add('hidden');
      student.renderAuth(false);
      safeScrollTop();
    }
    function setTab(t, push = true) {
      if (requiresAccount(t)) return requestAccount();
      if ((t==='home'||t==='profile')&&student.progress.exam&&student.progress.exam!==selectedExam&&EXAMS.some(e=>e.id===student.progress.exam)) chooseCohort(student.progress.exam,false);
      if (t !== 'tests') { clearTestTimer(); activeTest = null; activeResult = null; preTest = null; }
      if (t !== 'batches') { activeBatchId = null; stopPlayer(); }
      activeTab = t;
      if (studyTabs.includes(t) && location.pathname.startsWith('/study')) {
        const url = new URL('/study/' + t, location.origin);
        if(selectedExam && student.user && t!=='library') url.searchParams.set('exam',selectedExam);
        if(t==='library'&&!push&&location.pathname==='/study/library') {
          const pdf=new URLSearchParams(location.search).get('pdf');
          if(pdf)url.searchParams.set('pdf',pdf);
        }
        if(t==='batches'&&activeBatchId) {
          url.searchParams.set('batch',activeBatchId);
          url.searchParams.set('exam',selectedExam);
        }
        if (location.href !== url.href) {
          history[push?'pushState':'replaceState']({tab:t,exam:selectedExam},'',url.href);
        }
      }
      if(t==='profile'&&student.user)student.sync();
      renderNav(t);
      renderTab();
      syncNotifications();
      safeScrollTop();
    }
    window.addEventListener('popstate', () => {
      if (activeTest) return;
      const seg = location.pathname.split('/')[2];
      if (seg==='account' || /[?&](test|batch|pdf)=/.test(location.search)) return location.reload();
      if (!studyTabs.includes(seg)) return;
      preTest = null;
      activeResult = null;
      activeBatchId = null;
      stopPlayer();
      setTab(seg, false);
    });

    function setChromeVisible(showHeader, showDock) {
      document.getElementById('app-header').classList.toggle('hidden', !showHeader);
      document.getElementById('dock-wrap').classList.toggle('hidden', !showDock);
      document.getElementById('app-view').classList.toggle('with-sidebar',showDock);
      const ret = document.querySelector('.study-return');
      if (ret) ret.hidden = true;
      document.getElementById('app-view').style.paddingBottom = '';
    }

    /* ---------- BATCH PLAYER ---------- */
    function openBatch(id) { lessonSubject = lessonChapter = ''; refreshPdfs(); catalogScroll=window.scrollY; batchFromHome = false; activeBatchId = id; batchTab = 'lectures'; renderTab(); window.scrollTo(0,0); }
    for (const batch of BATCHES) {
      batch.enrolled = batch.free ? batch.enrolled || safeGet('softprep_enrolled_'+batch.id)==='true' : canReadPaid(batch.id);
      for (const lesson of batch.lectures) {
        lesson.done = safeGet('softprep_done_' + lesson.id, String(lesson.done)) === 'true';
      }
    }
    function toggleLesson(id) {
      const lesson = BATCHES.flatMap(b => b.lectures).find(l => l.id === id);
      lesson.done = !lesson.done;
      safeSet('softprep_done_' + id, lesson.done);
      student.set('done:'+id,lesson.done);
      return lesson.done;
    }
    function savePlayback() {
      if (!playerState) return;
      playerState.savedAt=Date.now();
      const { batchId, lecId, pct } = playerState;
      const batch = BATCHES.find(b => b.id === batchId);
      safeSet('softprep_last_' + batch.exam, lecId);
      safeSet('softprep_playback_' + lecId, pct);
      student.set('last:'+batch.exam,lecId);
      student.set('position:'+lecId,Math.min(1,Math.max(0,pct/100)));
    }
    window.addEventListener('pagehide', savePlayback);
    function stopPlayer() {
      savePlayback();
      clearInterval(playerState?._iv);
      playerState = null;
    }
    function openPlayer(batchId, lecId) {
      stopPlayer();
      const selected=BATCHES.find(b=>b.id===batchId);
      if(selected&&!selected.free&&!canReadPaid(batchId))return buyBatch(selected);
      const lesson = selected?.lectures.find(l => l.id === lecId);
      if (!lesson) return;
      const fromHome = activeTab === 'home';
      activeTab = 'batches';
      renderNav(activeTab);
      activeBatchId = batchId;
      batchTab = 'lectures';
      playerTab = 'summary';
      const minutes = Number(lesson.dur.match(/(\d+)h/)?.[1] || 0) * 60 + Number(lesson.dur.match(/(\d+)m/)?.[1] || 0);
      const saved = Number(safeGet('softprep_playback_' + lecId));
      const pct = saved > 0 && saved < 100 ? saved : 0;
      playerState = { batchId, lecId, minutes, fromHome, playing: true, pct, speed: 1, _iv: null };
      savePlayback();
      playerState._iv = setInterval(() => {
        if (playerState && playerState.playing) {
          playerState.pct = Math.min(100, playerState.pct + 100 * playerState.speed / (minutes * 60));
          if(Date.now()-(playerState.savedAt||0)>=20000)savePlayback();
          const bar = document.getElementById('player-seek');
          if (bar) bar.value = playerState.pct;
          const lbl = document.getElementById('player-min');
          if (lbl) lbl.textContent = `${Math.round(playerState.pct * minutes / 100)}m`;
          if (playerState.pct >= 100) {
            playerState.playing = false;
            savePlayback();
            renderTab();
          }
        }
      }, 1000);
      renderTab(); window.scrollTo(0,0);
    }

    /* ---------- MOCK TEST ENGINE ---------- */
    function clearTestTimer() { if (activeTest?.timerId) clearInterval(activeTest.timerId); }
    function formatClock(s) {
      const m = String(Math.floor(s / 60)).padStart(2, '0');
      const sec = String(s % 60).padStart(2, '0');
      return `${m}:${sec}`;
    }
    function launchMock(testId) {
      openTestBriefing(testId);
    }
    function questionPalette(inPanel=false) {
      if (!activeTest) return;
      const {test, answers, marked, qIdx} = activeTest;
      return `
        <div class="flex items-center justify-between mb-3">
          <div>
            <h3 class="text-[18px] font-extrabold main-text">Question Palette</h3>
            <p class="text-[13px] sub-text">${Object.keys(answers).length} of ${test.qs.length} answered</p>
          </div>
          ${inPanel?'':`<button onclick="closeModal()" aria-label="Close palette" class="soft-btn-circle w-11 h-11 rounded-full grid place-items-center">${ICONS.close()}</button>`}
        </div>
        <div class="palette-grid relative">
          ${test.qs.map((_, i) => {
            const answered = answers[i] != null;
            const status = answered ? 'Answered' : 'Unanswered';
            return `<button onclick="jumpToQuestion(${i})" class="soft-raised soft-tap ${answered ? 'answered' : ''}"
              aria-label="Question ${i+1}, ${status}${marked[i] ? ', marked for review' : ''}"
              aria-current="${qIdx === i ? 'step' : 'false'}">
              ${i+1}
              ${marked[i] ? `<span class="absolute top-1 right-1">${ICONS.flag(11)}</span>` : ''}
              ${answered ? `<span class="absolute bottom-1 left-1/2 -translate-x-1/2">${ICONS.check(11)}</span>` : ''}
            </button>`;
          }).join('')}
        </div>
        <div class="flex flex-wrap justify-center gap-4 text-[12px] sub-text mt-3 mb-5">
          <span class="flex items-center gap-1">${ICONS.check(14)} Answered</span>
          <span class="flex items-center gap-1">${ICONS.flag(14)} Review</span>
          <span>${test.qs.length - Object.keys(answers).length} left</span>
        </div>
        <button onclick="confirmSubmit()" class="primary-action w-full">Submit test</button>`;
    }
    function centerQuestion(grid){
      if(!grid?.clientHeight)return;
      grid.scrollTop=grid.children[activeTest.qIdx].offsetTop-grid.clientHeight/2+20;
    }
    function openPalette(){
      if(!activeTest)return;
      openModal(questionPalette(), 'drawer');
      centerQuestion(document.querySelector('#modal-backdrop .palette-grid'));
    }

    function jumpToQuestion(i) {
      activeTest.qIdx = i;
      persistMock();
      closeModal();
      renderTab();
      safeScrollTop();
    }

    function confirmSubmit() {
      if (!activeTest) return;
      const count = Object.keys(activeTest.answers).length;
      const review = Object.values(activeTest.marked).filter(Boolean).length;
      openModal(`<h3 class="text-lg font-bold">Submit this test?</h3>
        <p class="sub-text my-4">${count} answered · ${activeTest.test.qs.length-count} unanswered<br>${review} marked for review</p>
        <button class="primary-action w-full" onclick="submitMock()">Confirm submission</button>
        <button class="w-full mt-2 py-3 font-semibold" onclick="closeModal()">Keep working</button>`);
    }

    function syncExamControls() {
      if (!activeTest) return;
      const {answers, marked, qIdx, test} = activeTest;
      const sel = answers[qIdx];
      document.querySelectorAll('.exam-option').forEach((btn, i) => {
        const on = Array.isArray(sel) ? sel.includes(i) : sel === i;
        btn.setAttribute('aria-pressed', String(on));
        btn.classList.toggle('soft-well', on);
        btn.classList.toggle('soft-card', !on);
        btn.classList.toggle('soft-tap', !on);
        const badge = btn.firstElementChild;
        if (badge) {
          badge.style.background = on ? 'var(--accent)' : 'var(--recessed)';
          badge.style.color = on ? 'var(--on-accent)' : 'var(--text-2)';
        }
        const label = btn.querySelector('.opt-label');
        if (label) {
          label.classList.toggle('font-bold', on);
          label.classList.toggle('font-medium', !on);
        }
      });
      const clearBtn = document.getElementById('clear-pick');
      if (clearBtn) clearBtn.hidden = sel == null || sel === '';
      const revBtn = document.getElementById('review-btn');
      if (revBtn) {
        const isMarked = !!marked[qIdx];
        revBtn.setAttribute('aria-pressed', String(isMarked));
        revBtn.className = `px-3 py-1.5 text-[11.5px] font-bold flex items-center gap-1 cursor-pointer ${isMarked ? 'soft-well warning-text' : 'soft-raised sub-text'}`;
        revBtn.innerHTML = `${ICONS.flag(12)} ${isMarked ? 'Marked' : 'Review'}`;
      }
      const panel = document.querySelector('.exam-panel');
      if (panel) {
        const grid = panel.querySelector('.palette-grid');
        const scroll = grid ? grid.scrollTop : 0;
        panel.querySelector('.panel-body').innerHTML = questionPalette(true);
        const nextGrid = panel.querySelector('.palette-grid');
        if (nextGrid) nextGrid.scrollTop = scroll;
      }
      const count = Object.keys(answers).length;
      const countEl = document.getElementById('answer-count');
      if (countEl) countEl.textContent = count + ' answered';
      const bar = document.getElementById('answer-progress');
      if (bar) bar.style.width = (100 * count / test.qs.length) + '%';
    }

    function toggleReviewMark() {
      if (!activeTest) return;
      activeTest.marked[activeTest.qIdx] = !activeTest.marked[activeTest.qIdx];
      persistMock();
      syncExamControls();
    }

    function clearCurrentAnswer() {
      if (!activeTest) return;
      delete activeTest.answers[activeTest.qIdx];
      const numInput = document.querySelector('.exam-work input[type="number"]');
      if (numInput) numInput.value = '';
      persistMock();
      syncExamControls();
    }

    function selectAnswer(index) {
      if (!activeTest) return;
      const {answers, qIdx, test} = activeTest;
      if (test.qs[qIdx].type === 'multiCorrect') {
        const picks = new Set(answers[qIdx] || []);
        if (!picks.delete(index)) picks.add(index);
        if (picks.size) answers[qIdx] = [...picks];
        else delete answers[qIdx];
      } else {
        answers[qIdx] = index;
      }
      persistMock();
      syncExamControls();
    }

    function saveNumericAnswer(input) {
      if (!activeTest) return;
      const {qIdx, answers} = activeTest;
      if (input.value === '') delete answers[qIdx];
      else answers[qIdx] = input.value;
      persistMock();
      syncExamControls();
    }

    function gradeQuestion(q, pick) {
      const marks = q.marks ?? 4;
      const penalty = q.negativeMarks ?? 1;
      let correct = q.opts[q.ans];
      let response = q.opts[pick];
      let full = pick === q.ans;
      let partial = 0;
      if (q.type === 'numeric') {
        correct = q.numericAnswer;
        response = pick;
        full = Math.abs(Number(pick) - correct) <= 0.01;
      } else if (q.type === 'multiCorrect') {
        const expected = new Set(q.correctIndices?.length ? q.correctIndices : [q.ans]);
        const choices = Array.isArray(pick) ? pick : [];
        correct = [...expected].map(i => q.opts[i]).join(', ');
        response = choices.map(i => q.opts[i]).join(', ');
        const valid = choices.every(i => expected.has(i));
        full = valid && choices.length === expected.size;
        if (valid && !full) partial = marks * choices.length / expected.size;
      }
      if (pick == null) return {correct, response:'Not attempted', points:0, label:'Skipped', ok:false};
      if (full) return {correct, response, points:marks, label:`Correct +${marks}`, ok:true};
      if (partial) return {correct, response, points:partial, label:`Partial +${+partial.toFixed(2)}`, ok:true};
      return {correct, response, points:-penalty, label:penalty ? `Wrong −${penalty}` : 'Wrong · 0 marks', ok:false};
    }

    function submitMock(autoFlagged = false) {
      if (!activeTest) return;
      closeModal();
      clearTestTimer();
      disableProctoringGuards();
      const { test, answers, marked, questionSeconds, secsLeft, violations = 0 } = activeTest;
      let score = 0, cor = 0, wrg = 0, skip = 0;
      test.qs.forEach((q, i) => {
        const grade = gradeQuestion(q, answers[i]);
        score += grade.points;
        if (answers[i] == null) skip++;
        else if (grade.ok) cor++;
        else wrg++;
        if (student.user && (!grade.ok || grade.points < (q.marks ?? 4))) {
          const tag = answers[i] == null ? 'Skipped' : grade.ok ? 'Partial credit' : 'Concept Gap';
          mistakeBook.unshift({q:q.q || (q.img ? test.title + ' · Q' + (i+1) : ''), subj:q.subj, ansText:grade.correct, userPick:grade.response, tag, exp:q.exp});
        }
      });
      saveMistakes();
      clearSavedMock();
      score = Number(score.toFixed(2));
      const res = { score, total: test.marks, cor, wrg, skip, violations, autoFlagged, timeSec: test.mins * 60 - Math.max(0, secsLeft), answers: { ...answers }, marked: { ...marked }, questionSeconds: { ...questionSeconds } };
      window._resTab = 'result';
      window._resPage = 0; resultFilter='all'; resultSubject='All';
      activeTest = null;
      if (!student.user) {
        try {
          sessionStorage.setItem('paperone_pending_result', JSON.stringify({ testId: test.id, exam: test.exam, order:test.order, res }));
        } catch {}
        activeResult = { test, ...res, locked: true };
        renderTab();
        window.scrollTo(0, 0);
        return;
      }
      attempts[test.id] = { ...res, test };
      student.record(test,res);
      activeResult = { test, ...res };
      renderTab();
      window.scrollTo(0, 0);
    }
    function viewAnalysis(testId) {
      const test = ALL_TESTS.find(t => t.id === testId);
      const a = attempts[testId];
      if (!test || !a) return;
      rememberExamOrigin();
      activeTab = 'tests';
      activeTest = null;
      activeResult = { test, ...a };
      window._resTab = 'result'; window._resPage = 0; resultFilter='all'; resultSubject='All';
      renderTab();
      window.scrollTo(0, 0);
    }

    async function shareResult() {
      if (!activeResult) return;
      const r=activeResult, text=`PaperOne · ${r.test.title}\nScore ${r.score}/${r.total}\n${r.cor} credited · ${r.wrg} wrong · ${r.skip} skipped\nTime ${formatClock(r.timeSec||0)}\nEstimated rank and percentile are demo values.`;
      try { if (navigator.share) await navigator.share({ title:'PaperOne scorecard', text }); else { await navigator.clipboard.writeText(text); toast('Scorecard copied'); } }
      catch (err) { if (err?.name!=='AbortError') { try { await navigator.clipboard.writeText(text); toast('Scorecard copied'); } catch { toast('Unable to share scorecard'); } } }
    }
    function resultGradeStatus(q, pick) {
      const grade = gradeQuestion(q, pick);
      const status = pick == null ? 'skipped' : grade.label.startsWith('Partial') ? 'partial' : grade.ok ? 'correct' : 'wrong';
      return { ...grade, status };
    }
    // Use the same text and diagram in the timed paper and in answer review.
    function paperScan(url, alt) {
      return `<button type="button" class="paper-scan" data-scan="${escapeText(url)}" aria-label="Enlarge ${escapeText(alt)}"><img src="${escapeText(url)}" alt="${escapeText(alt)}"></button>`;
    }
    function renderMathText(raw) {
      return window.PaperOneMath ? window.PaperOneMath.renderInlineText(raw) : escapeText(raw);
    }
    function adjustExamFont(delta) {
      const next = Math.max(14, Math.min(24, (window._examFontPx || 17) + delta));
      window._examFontPx = next;
      document.documentElement.style.setProperty('--po-exam-font', next + 'px');
      try { localStorage.setItem('paperone_exam_font', String(next)); } catch {}
    }
    try {
      const savedFont = Number(localStorage.getItem('paperone_exam_font'));
      if (savedFont >= 14 && savedFont <= 24) {
        window._examFontPx = savedFont;
        document.documentElement.style.setProperty('--po-exam-font', savedFont + 'px');
      }
    } catch {}
    function questionContent(q) {
      let passage = '';
      if (q.passageText) {
        passage = `<div class="po-passage"><strong>Passage</strong><p>${renderMathText(q.passageText)}</p>${q.passageImage ? paperScan(q.passageImage, 'Passage diagram') : ''}</div>`;
      }
      if (Array.isArray(q.contentBlocks) && q.contentBlocks.length && window.PaperOneMath) {
        return passage + `<div class="paper-stem po-blocks">${window.PaperOneMath.renderBlocks(q.contentBlocks, paperScan)}</div>`;
      }
      let diagram = q.img ? paperScan(q.img,'Question diagram') : '';
      if (q.sourceImage && Array.isArray(q.figure) && q.figure.length===6 && q.figure.every(Number.isFinite) && q.figure[2]>0 && q.figure[3]>0) {
        const [x,y,w,h,width] = q.figure;
        diagram = `<button type="button" class="paper-figure" data-scan="${escapeText(q.sourceImage)}" aria-label="Enlarge question diagram">
          <span style="width:${Math.max(225,w)}px;aspect-ratio:${w}/${h}">
            <img src="${escapeText(q.sourceImage)}" alt="${escapeText(q.figureAlt)}" style="width:${width/w*100}%;left:${-x/w*100}%;top:${-y/h*100}%">
          </span></button>`;
      }
      const text = q.img && /choose the correct option shown in the question image/i.test(q.q) ? '' : q.q;
      return `${passage}${text ? `<p class="paper-stem">${renderMathText(text)}</p>` : ''}${diagram}`;
    }
    function solutionOptions(q, pick) {
      if (q.type==='numeric') return '';
      const selected = Array.isArray(pick) ? pick : [pick];
      const expected = q.type==='multiCorrect' && q.correctIndices?.length ? q.correctIndices : [q.ans];
      return `<ol class="review-choices">${q.opts.map((opt,n)=>{
        const letter=String.fromCharCode(65+n), right=expected.includes(n), chosen=selected.includes(n);
        const label=chosen && right ? '✓ Your answer' : right ? '✓ Correct' : chosen ? '× Your answer' : '';
        const blk = Array.isArray(q.optionBlocks) && q.optionBlocks[n]?.content && window.PaperOneMath
          ? window.PaperOneMath.renderBlocks(q.optionBlocks[n].content, paperScan)
          : (opt===letter?'':renderMathText(opt));
        return `<li class="${right?'is-right':chosen?'is-wrong':''}"><b>${letter}</b>
          <div>${q.optImgs?.[n]?paperScan(q.optImgs[n],'Option '+letter):''}${blk}</div>
          ${label?`<small>${label}</small>`:''}</li>`;
      }).join('')}</ol>`;
    }
    function originalScan(url, name) {
      return url ? `<button type="button" class="review-source" data-scan="${escapeText(url)}" aria-label="View original ${name}">View original ↗</button>` : '';
    }
    function selectResultSolution(page) { window._resPage = page; renderTab(); safeScrollTop(); }
    function openResultPalette(ids) {
      const r = activeResult; if (!r) return;
      openModal(`<div class="flex items-center justify-between mb-3"><div><h3 class="text-[18px] font-extrabold main-text">Jump to solution</h3><p class="text-[12px] sub-text">${ids.length} questions in this view</p></div><button onclick="closeModal()" aria-label="Close question list" class="soft-btn-circle w-10 h-10 rounded-full grid place-items-center">${ICONS.close(15)}</button></div><div class="palette-grid">${ids.map((i,n)=>{const g=resultGradeStatus(r.test.qs[i],r.answers?.[i]);const flagged=r.marked?.[i];return `<button onclick="closeModal();selectResultSolution(${n});" class="soft-raised ${g.status==='correct'?'answered':''}" aria-label="Question ${i+1}, ${g.status}${flagged?', marked for review':''}" aria-current="${window._resPage===n?'step':'false'}">${i+1}${flagged?`<span class="absolute top-1 right-1">${ICONS.flag(11)}</span>`:''}</button>`}).join('')}</div>`);
    }
    function renderResultSolutions(r) {
      const t = r.test;
      const subjects = ['All', ...new Set(t.qs.map(q => q.subj || 'General'))];
      window._resSubjects = subjects;
      if (!subjects.includes(resultSubject)) resultSubject = 'All';
      const filters = [['all','All'],['wrong','Wrong'],['partial','Partial'],['skipped','Skipped'],['correct','Correct'],['marked','Marked']];
      const filtered = () => t.qs.map((q,i)=>i).filter(i => {
        const q=t.qs[i], g=resultGradeStatus(q,r.answers?.[i]);
        return (resultSubject==='All'||(q.subj||'General')===resultSubject) && (resultFilter==='all'||resultFilter===g.status||resultFilter==='marked'&&r.marked?.[i]);
      });
      let ids=filtered(); if (!ids.length && resultFilter!=='all') { resultFilter='all'; ids=filtered(); }
      window._resPage = Math.max(0,Math.min(window._resPage||0,ids.length-1));
      const i=ids[window._resPage] ?? 0, q=t.qs[i], grade=resultGradeStatus(q,r.answers?.[i]);
      const elapsed=r.questionSeconds?.[i], page=window._resPage;
      const steps=(q.expImg && /^(?:see (?:the )?(?:attached |step-by-step )?solution(?: image)?\.?)$/i.test(q.exp) ? '' : String(q.exp||'')).split('\n').filter(line=>line.trim());
      const answer = value => {
        if(value==null) return 'Not attempted';
        if(q.type==='numeric') return escapeText(String(value));
        return (Array.isArray(value)?value:[value]).map(n=>{
          const letter=String.fromCharCode(65+n);
          return letter + (q.opts[n] && q.opts[n]!==letter ? ' · '+renderMathText(q.opts[n]) : '');
        }).join(', ');
      };
      const key=q.type==='numeric'?q.numericAnswer:q.type==='multiCorrect'&&q.correctIndices?.length?q.correctIndices:q.ans;
      return `<div class="review-bar">
        <div class="review-filters" role="group" aria-label="Filter solutions">${filters.map(([key,label])=>{
          const count=t.qs.filter((item,n)=>(resultSubject==='All'||(item.subj||'General')===resultSubject)&&(key==='all'||key===resultGradeStatus(item,r.answers?.[n]).status||key==='marked'&&r.marked?.[n])).length;
          return count?`<button aria-pressed="${resultFilter===key}" onclick="resultFilter='${key}';selectResultSolution(0)">${label} <b>${count}</b></button>`:'';
        }).join('')}
        ${subjects.length>2?`<select aria-label="Filter by subject" onchange="resultSubject=window._resSubjects[this.selectedIndex];selectResultSolution(0)">${subjects.map((sub,n)=>`<option ${sub===resultSubject?'selected':''}>${n?escapeText(sub):'All subjects'}</option>`).join('')}</select>`:''}</div>
        <div class="review-pager">
          <button type="button" aria-label="Previous solution" onclick="selectResultSolution(${page-1})" ${page?'':'disabled'}>${ICONS.arrowL(16)}</button>
          <button type="button" aria-label="Jump to solution" onclick="openResultPalette(${JSON.stringify(ids)})">${page+1} / ${ids.length} ▾</button>
          <button type="button" aria-label="Next solution" onclick="selectResultSolution(${page+1})" ${page+1===ids.length?'disabled':''}>${ICONS.arrowR(16)}</button>
        </div>
      </div>
      <article class="review-sheet">
        <section>
          <header><h3>Question ${String(i+1).padStart(2,'0')}</h3><span class="review-status ${grade.status}">${escapeText(grade.label)}</span></header>
          <div class="review-meta">${escapeText(q.subj||'General')} · ${q.marks??4} ${(q.marks??4)===1?'mark':'marks'}${elapsed!=null?' · '+formatClock(elapsed)+' spent':''}${r.marked?.[i]?' · Marked':''}${originalScan(q.sourceImage,'question')}</div>
          ${questionContent(q)}
          ${solutionOptions(q,r.answers?.[i])}
        </section>
        <section>
          <header><h3>Solution</h3>${originalScan(q.sourceSolution,'solution')}</header>
          <dl class="review-summary"><div><dt>Correct answer</dt><dd>${answer(key)}</dd></div><div><dt>Your answer</dt><dd>${answer(r.answers?.[i])}</dd></div></dl>
          ${Array.isArray(q.solutionBlocks) && q.solutionBlocks.length && window.PaperOneMath
            ? `<div class="review-steps po-sol-blocks">${window.PaperOneMath.renderBlocks(q.solutionBlocks, paperScan)}</div>`
            : steps.length?`<ol class="review-steps">${steps.map(line=>`<li>${renderMathText(line)}</li>`).join('')}</ol>`:''}
          ${q.expImg?paperScan(q.expImg,'Solution diagram'):steps.length?'':'<p>No explanation provided.</p>'}
        </section>
      </article>`;
    }

    /* ---------- ASK DOUBT ---------- */
    async function solveDoubt(button) {
      const question=document.getElementById('ai-q').value.trim();
      if(!question)return;
      const out=document.getElementById('ai-out');
      out.classList.remove('hidden');
      out.style.whiteSpace='pre-wrap';
      out.textContent='OneAI is working…';
      button.disabled=true;
      try {
        const response=await fetch('/api/ai/chat',{method:'POST',headers:{'content-type':'application/json'},
          body:JSON.stringify({exam:selectedExam,messages:[{role:'user',content:question}]})});
        if(!response.ok)throw Error();
        const data=await response.json();
        out.textContent=data.reply;
      } catch {out.textContent='OneAI is unavailable right now. Please try again later.'}
      finally {button.disabled=false}
    }
    async function syncDoubts() {
      try{
        const response=await fetch('/api/doubts',{cache:'no-store'});
        if(!response.ok)return;
        const {doubts}=await response.json();
        if(!Array.isArray(doubts))return;
        const rows=doubts.map(d=>({
          id:d.id,author:d.author,init:d.author.slice(0,2).toUpperCase(),subj:d.subject,
          time:new Date(d.created_at).toLocaleDateString(),q:d.question,
          ans:d.answer||'Pending reply',by:'PaperOne',votes:0,voted:false
        }));
        DOUBTS.splice(0,DOUBTS.length,...rows);
        if(activeTab==='practice'&&practiceTab==='doubts'&&!activeTest)renderTab();
      }catch{}
    }
    async function postDoubt(button) {
      const question=document.getElementById('doubt-txt').value.trim();
      if(!question)return;
      button.disabled=true;
      try{
        const response=await fetch('/api/doubts',{method:'POST',headers:{'content-type':'application/json'},
          body:JSON.stringify({author:userName,subject:window._ds||'Physics',question})});
        if(!response.ok)throw Error();
        if(button.isConnected)closeModal();
        toast('Doubt posted');
        await syncDoubts();
      }catch{toast('Could not post your doubt. Try again.')}
      finally{button.disabled=false}
    }
    function openAskDoubt() {
      let subj = 'Physics';
      openModal(`
        <div class="w-10 h-1 rounded-full mx-auto mb-4" style="background: var(--divider);"></div>
        <h3 class="text-[19px] font-extrabold main-text mb-1">Ask a Doubt</h3>
        <p class="text-[12px] muted-text mb-3">Your question and display name will be shared with students on the app and website.</p>
        <div class="flex flex-wrap gap-2 mb-4" id="doubt-subjs">
          ${['Physics','Chemistry','Maths','Biology','Quant'].map(s => `<button onclick="document.querySelectorAll('#doubt-subjs button').forEach(b=>b.dataset.on='0');this.dataset.on='1';window._ds='${s}';updateDoubtChips();" data-s="${s}" data-on="${s==='Physics'?'1':'0'}" class="px-3 py-1.5 rounded-full text-[12px] font-bold cursor-pointer soft-raised">${s}</button>`).join('')}
        </div>
        <div class="soft-input rounded-[22px] p-3.5 mb-4">
          <textarea id="doubt-txt" maxlength="1500" rows="3" placeholder="Type your concept doubt or paste a question..." class="w-full bg-transparent outline-none text-[13.5px] main-text resize-none" style="caret-color:var(--accent)"></textarea>
        </div>
        <button onclick="postDoubt(this)" class="soft-raised soft-tap w-full py-3.5 rounded-full text-[13.5px] font-extrabold accent-text cursor-pointer">Post Doubt →</button>`);
      window._ds = subj;
      updateDoubtChips();
    }
    function updateDoubtChips() {
      document.querySelectorAll('#doubt-subjs button').forEach(b => {
        const on = b.dataset.on === '1';
        b.className = `px-3 py-1.5 rounded-full text-[12px] font-bold cursor-pointer ${on ? 'soft-well accent-text' : 'soft-raised sub-text'}`;
      });
    }

    /* ---------- RENDER TABS ---------- */
    // Shared course and exam components. Search only redraws the results list,
    // so the input keeps its caret and IME composition while the user types.
    let testQuery = '', testStatus = 'all';
    let briefingOrigin = 'tests', catalogScroll = 0;
    function cover(caption, title, subtitle, variant=0) {
      const lines = Array.from({length:34},(_,i)=>{
        const a = i * Math.PI / 33;
        return `<ellipse cx="${10*Math.cos(a)}" cy="0" rx="${70-8*Math.sin(a)}" ry="${30+variant%3*4}"
          transform="rotate(${i*180/33+variant*30})" opacity="${.14+.5*Math.sin(a)}"/>`;
      });
      return `<div class="cover">
        <svg viewBox="0 0 172 184" aria-hidden="true" fill="none" stroke="white" stroke-width=".85">
          <g transform="translate(105 96)">${lines.join('')}</g>
        </svg>
        <div class="kicker">${escapeText(caption)}</div>
        <h3>${escapeText(title)}</h3>
        <p>${escapeText(subtitle)}</p>
      </div>`;
    }
    function metrics(items) {
      return `<div class="metrics">${items.map(([value,label])=>
        `<div><b>${escapeText(value)}</b><small>${label}</small></div>`).join('')}</div>`;
    }
    function progressTrack(percent) {
      return `<div class="soft-well h-2 rounded-full overflow-hidden mt-2">
        <div class="h-full rounded-full" style="width:${percent}%;background:var(--accent)"></div></div>`;
    }
    function catalogTabs(options, value, setter) {
      return `<div class="soft-well catalog-tabs">${options.map(([id,label])=>
        `<button class="${id===value?'soft-raised':''}" aria-pressed="${id===value}"
          onclick="${setter}='${id}';renderTab()${setter==='batchTab' && id==='notes' ? ';refreshPdfs()' : ''}">${label}</button>`).join('')}</div>`;
    }
    function catalogSearch(hint) {
      return `<label class="soft-input catalog-search">${ICONS.search(19)}
        <input type="search" aria-label="${hint}" placeholder="${hint}" id="catalog-query" oninput="queueSearch(this)"></label>`;
    }
    let searchTimer;
    function queueSearch(input) {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        if (input.isConnected) updateCatalog(input.value);
      }, 180);
    }
    function updateCatalog(value) {
      batchQuery=value; showBatches();
    }
    function resetCatalog() {
      batchQuery=''; batchFilter='all';
      renderTab();
    }
    function noResults(message) {
      return `<div class="soft-card study-body text-center">
        <h4>${message}</h4><button onclick="resetCatalog()" class="primary-action mx-auto mt-4">${tr('Reset filters','फ़िल्टर हटाएँ')} ${ICONS.arrowR(16)}</button></div>`;
    }
    function detailBar(label, back) {
      return `<div class="detail-bar">
        <button aria-label="Back" onclick="${back}" class="soft-btn-circle">${ICONS.arrowL()}</button>
        <a href="/" class="detail-brand" aria-label="PaperOne Home"><img src="/paperone.png" width="30" height="30" alt=""><span>PaperOne</span></a>
        <h3 style="flex:1;font-size:17px;font-weight:700;color:var(--text-2)">${label}</h3>
        <button aria-label="Toggle theme" onclick="toggleTheme()" class="soft-btn-circle">${isDark?ICONS.moon(18):ICONS.sun(18)}</button>
      </div>`;
    }
    function enrollBatch(id) {
      const batch = BATCHES.find(b=>b.id===id);
      if(!batch.free)return buyBatch(batch);
      batch.enrolled=true;
      safeSet('softprep_enrolled_'+id, 'true');
      toast(tr('Enrolled in ','बैच में शामिल हुए · ')+batch.title);
      renderTab();
    }
    function publishedPapers(batch) {
      return examTests(batch.exam).filter(t => !t.unlisted && (!t.isCustom || syncedIds.has(t.id)));
    }
    function batchPapers(batch) {
      const papers = publishedPapers(batch);
      return `<h3>${escapeText(batch.exam.toUpperCase())} · ${tr('Test series','टेस्ट सीरीज़')}</h3>
        ${papers.map(testCard).join('') || tr('No tests published for this exam yet.', 'अभी इस परीक्षा के लिए कोई टेस्ट नहीं है।')}`;
    }
    function renderLessonPlan(){
      const target=document.getElementById('lesson-list')
      const batch=target && BATCHES.find(b=>b.id===activeBatchId)
      const detail=batch?{target,lectures:batch.lectures,subject:lessonSubject,chapter:lessonChapter,hi:isHindi,
        filter(subject,chapter){lessonSubject=subject;lessonChapter=chapter;renderLessonPlan()},
        play(id){openPlayer(batch.id,id)}
      }:null
      window.dispatchEvent(new CustomEvent('study:lectures',{detail}))
    }
    function batchCard(b,detail=false) {
      const percent=Math.round(b.lectures.filter(l=>l.done).length/Math.max(1,b.lectures.length)*100);
      const action=b.enrolled?tr('Open batch','बैच खोलें'):tr('View batch','विवरण देखें');
      const content=`${cover([b.exam,b.free?tr('Free','मुफ़्त'):tr('Pro','प्रो')].join('  ·  '),b.title,b.faculty,b.title.length%4)}
        <div class="course-copy">
          <div>
            <div class="pair text-[14px] font-semibold">
              <span>${b.tags.join(' · ')}</span><span class="flex items-center gap-1">${ICONS.star(15)} ${b.rating}</span>
            </div>
            <p class="mt-1">${detail?b.sub:b.students+' '+tr('learners','विद्यार्थी')}</p>
          </div>
          ${metrics([[b.lectures.length,tr('Lectures','लेक्चर')],[b.lectures.length,'DPPs'],[publishedPapers(b).length,tr('Tests','टेस्ट')]])}
          ${b.enrolled?`<div><div class="pair text-[13px]"><small>${tr('Batch progress','बैच की प्रगति')}</small><b>${percent}%</b></div>${progressTrack(percent)}</div>`:''}
          ${detail ? (b.enrolled?'':`<button onclick="enrollBatch('${b.id}')" class="primary-action soft-tap">
            ${b.free?tr('Enroll for free','मुफ़्त जुड़ें'):tr('Buy batch','बैच खरीदें')+' · ₹'+b.price}${ICONS.arrowR(17)}</button>`)
          : `<div class="pair">
            ${b.enrolled?'':`<span><strong class="text-lg">${b.free?tr('Free','मुफ़्त'):'₹'+b.price}</strong>
              ${b.free?'':`<small class="line-through">₹${b.mrp}</small>`}</span>`}
            <span class="primary-action ${b.enrolled?'w-full':''}">${action} ${ICONS.arrowR(17)}</span></div>`}
        </div>`;
      return detail ? `<section class="course soft-card">${content}</section>`
        : `<button onclick="openBatch('${b.id}')" class="course soft-card soft-tap">${content}</button>`;
    }
    function showBatches() {
      const query = batchQuery.trim().toLowerCase();
      const rows=BATCHES.filter(b=>listedBatch(b)&&b.exam===selectedExam
        && (batchFilter!=='enrolled'||b.enrolled) && (batchFilter!=='free'||b.free) && (batchFilter!=='pro'||!b.free)
        && [b.title,b.sub,b.faculty,...b.tags].join(' ').toLowerCase().includes(query));
      document.getElementById('catalog-results').innerHTML=`<div class="pair">
        <h3>${batchFilter==='enrolled'?tr('My batches','मेरे बैच'):tr('Explore batches','उपलब्ध बैच')}</h3>
        <small>${rows.length} ${tr(rows.length===1?'batch':'batches','बैच')}</small></div>
        ${rows.map(b=>batchCard(b)).join('')||noResults(tr('No matching batches','कोई बैच नहीं मिला'))}`;
    }
    function renderBatches(body,title,sub) {
      const mine=BATCHES.filter(b=>b.exam===selectedExam&&b.enrolled);
      title.textContent=tr('Batches','बैच');
      sub.textContent=`${selectedExam.toUpperCase()} · ${mine.length} ${tr('enrolled','बैच में शामिल')}`;
      body.innerHTML=`<div class="study-layout fade-up">
        <div class="catalog-stack">
          ${catalogSearch(tr('Search batches, subjects or faculty','बैच, विषय या शिक्षक खोजें'))}
          ${catalogTabs([['all',tr('All','सभी')],['enrolled',tr('Enrolled','मेरे बैच')],['free',tr('Free','मुफ़्त')],['pro',tr('Pro','प्रो')]],batchFilter,'batchFilter')}
          ${mine.length?`<div class="soft-card study-body hidden min-[800px]:block">
            <h4>${tr('Course progress','बैच की प्रगति')}</h4>
            ${mine.map(b=>{
              const done=b.lectures.filter(l=>l.done).length;
              return `<button class="block text-left w-full mt-5" onclick="openBatch('${b.id}')">
                <div class="pair"><b class="text-sm">${escapeText(b.title)}</b><small>${done}/${b.lectures.length}</small></div>
                ${progressTrack(100*done/Math.max(1,b.lectures.length))}</button>`;
            }).join('')}
          </div>`:''}
        </div>
        <div id="catalog-results" class="catalog-stack" aria-live="polite"></div>
      </div>`;
      document.getElementById('catalog-query').value=batchQuery;
      showBatches();
    }

    function testAccess(t) {
      if (Date.parse(t.unlockAt)>Date.now()) return 'locked';
      return t.isPro&&!hasPassPro?'pro':'open';
    }
    function testCard(t) {
      const index=ALL_TESTS.indexOf(t);
      const a=attempts[t.id];
      const access=testAccess(t);
      const type=t.isCustom?'Custom':({live:'Live',full:tr('Full mock','मॉक'),sectional:tr('Drill','अभ्यास'),pyq:'PYQ'})[t.cat] || t.catLabel;
      const meta=[type,t.exam?.toUpperCase(),t.categorySection||t.subExam,t.template&&t.template!=='Standard'?t.template:'',t.tier].filter(Boolean).join('  ·  ');
      const action=access==='pro'?tr('Unlock','अनलॉक'):access==='locked'?tr('Scheduled','निर्धारित'):
        savedMock?.testId===t.id?tr('Resume','जारी रखें'):a?tr('Retry','दोबारा दें'):tr('View details','विवरण देखें');
      const langTag=t.language==='Hindi'?'हि':t.language==='English'?'En':t.language==='Bilingual'?'En/हि':'';
      return `<article class="soft-card study-body test-tile">
        <div class="pair"><span class="kicker">${escapeText(meta)}</span><span class="flex items-center gap-1.5">${langTag?`<span class="soft-tag">${escapeText(langTag)}</span>`:''}<span class="soft-tag">${t.isPro?'Pass Pro':tr('Free','मुफ़्त')}</span></span></div>
        <h3 class="mt-2">${escapeText(t.title)}</h3><p class="mt-1" style="overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${escapeText(t.desc||t.syllabus||t.tag)}</p>
        <div class="facts">
          <span>${ICONS.clipboard(16)} ${t.qs.length} ${tr('Qs','प्रश्न')}</span>
          <span>${ICONS.timer(16)} ${Number(t.mins)} min</span>
          <span>${ICONS.flag(16)} ${t.marks} ${tr('marks','अंक')}</span>
        </div>
        <button class="tile-link" onclick="selectPaper(${index})"><span class="sr-only">${action} · ${escapeText(t.title)}</span></button>
        <div class="pair test-foot">
          ${a?`<button class="analysis" onclick="viewAnalysis(ALL_TESTS[${index}].id)">${a.score} / ${a.total} · ${tr('Analysis','विश्लेषण')}</button>`
            :`<small>${access==='locked'?new Date(t.unlockAt).toLocaleString():escapeText(t.diff||'')}</small>`}
          <span class="primary-action" aria-hidden="true">${action} ${access==='open'?ICONS.arrowR(16):ICONS.lock(16)}</span>
        </div>
      </article>`;
    }
    function selectPaper(index) {
      const t=ALL_TESTS[index];
      if(testAccess(t)==='pro')return openPassProModal();
      if(testAccess(t)==='locked')return toast(tr('Starts ','शुरू होगा ')+new Date(t.unlockAt).toLocaleString());
      if(savedMock?.testId===t.id)return resumeSavedMock();
      launchMock(t.id);
    }
    function confirmDiscard(){
      openModal(`<h3 class="text-lg font-semibold">${tr('Discard saved answers?','टेस्ट हटाएँ?')}</h3>
        <button class="primary-action w-full mt-4" onclick="clearSavedMock();closeModal();renderTab()">${tr('Discard','हटाएँ')}</button>
        <button class="w-full py-3 mt-1" onclick="closeModal()">${tr('Keep','रखें')}</button>`);
    }
    function closeExam() {
      if (activeTest) {
        persistMock();
        clearTestTimer();
        disableProctoringGuards();
        activeTest = null;
      }
      activeResult = null;
      window._resTab = 'result';
      return backFromBriefing();
    }
    function backFromBriefing(){
      preTest=null;
      const dest = (briefingOrigin && ['home','batches','tests','practice','profile'].includes(briefingOrigin)) ? briefingOrigin : 'tests';
      if (location.search.includes('test=')) {
        history.replaceState(null, '', '/study/' + dest + (selectedExam ? '?exam=' + encodeURIComponent(selectedExam) : ''));
      }
      setTab(dest);
      window.scrollTo(0, briefingScroll || 0);
    }
    function backFromBatch(){
      activeBatchId=null;
      setTab(batchFromHome?'home':'batches');
      window.scrollTo(0,catalogScroll);
    }
    function renderBriefing(body,t) {
      const bySubject=new Map(), schemes=new Map();
      for(const q of t.qs) {
        const subject=q.subj||tr('General','सामान्य');
        const row=bySubject.get(subject)||{count:0,marks:0,chapters:new Set()};
        if (q.chapter?.trim()) row.chapters.add(q.chapter.trim());
        const points=Number(q.marks??4), penalty=Number(q.negativeMarks??1);
        row.count++; row.marks+=points; bySubject.set(subject,row);
        const key=points+'/'+penalty;
        const scheme=schemes.get(key)||{points,penalty,count:0};
        scheme.count++; schemes.set(key,scheme);
      }
      const lim=proctorPolicy.tabSwitchLimit||3;
      const caption=[t.exam,t.categorySection||t.subExam,t.tier,t.catLabel].filter(Boolean).join(' · ');
      const info=[t.yearTag,t.shiftTag,t.template&&t.template!=='Standard'?t.template:'',t.language,t.mode&&t.mode!=='ONLINE'?t.mode:'',t.diff,t.tag].filter(Boolean).join(' · ');
      const rule=(icon,label)=>`<div class="flex items-start gap-3 mt-3"><span class="mt-0.5">${icon}</span><p>${label}</p></div>`;
      body.innerHTML=`<div class="gm-brief fade-up">
        <section class="gm-brief-hero">
          <div class="gm-brief-wrap gm-brief-hero-grid">
            <div>
              <button type="button" onclick="backFromBriefing()" class="gm-brief-back">${ICONS.arrowL(14)} ${tr('Back to all tests','सभी टेस्ट पर वापस')}</button>
              <div class="gm-brief-kicker">${escapeText(caption)}</div>
              <h1>${escapeText(t.title)}</h1>
              ${info?`<p>${escapeText(info)}</p>`:''}
              ${t.desc?`<p style="margin-top:12px">${escapeText(t.desc)}</p>`:''}
              <nav class="gm-brief-jump" aria-label="Briefing sections">
                <a href="#brief-pattern">${tr('Pattern','पैटर्न')}</a>
                <a href="#brief-marking">${tr('Marking','अंक योजना')}</a>
                <a href="#brief-syllabus">${tr('Syllabus','सिलेबस')}</a>
                <a href="#brief-legend">${tr('Palette','पैलेट')}</a>
                <a href="#brief-rules">${tr('Rules','नियम')}</a>
              </nav>
            </div>
            <div class="gm-brief-start-box">
              <div class="gm-brief-kpis">
                <div><b>${t.qs.length}</b><span>${tr('Questions','प्रश्न')}</span></div>
                <div><b>${t.mins}m</b><span>${tr('Duration','समय')}</span></div>
                <div><b>${t.marks}</b><span>${tr('Marks','अंक')}</span></div>
              </div>
              ${attempts[t.id]?`<div class="gm-brief-last"><strong>${tr('Last score','पिछला स्कोर')}</strong><b>${Number(attempts[t.id].score)} / ${Number(attempts[t.id].total)}</b></div>`:''}
              <div class="exam-agree">
                <button type="button" role="checkbox" aria-checked="${preTestAgreed}" aria-pressed="${preTestAgreed}" onclick="preTestAgreed=!preTestAgreed;this.setAttribute('aria-pressed',preTestAgreed);this.setAttribute('aria-checked',preTestAgreed);this.nextElementSibling.disabled=!preTestAgreed">
                  <span class="task-check">${ICONS.check(14)}</span>${tr('I have read and agree to the exam rules','मैंने परीक्षा के नियम पढ़ लिए हैं और सहमत हूँ')}
                </button>
                <button type="button" onclick="beginProctoredExam(preTest.id)" class="gm-brief-cta" ${preTestAgreed?'':'disabled'}>
                  ${tr('Start exam','परीक्षा शुरू करें')} ${ICONS.arrowR(16)}</button>
              </div>
            </div>
          </div>
        </section>
        <div class="gm-brief-wrap gm-brief-content">
          <div class="gm-brief-meta-strip">
            <div><span>${tr('Mode','मोड')}</span><b>${escapeText(t.mode || 'ONLINE CBT')}</b></div>
            <div><span>${tr('Language','भाषा')}</span><b>${escapeText(t.language || 'English')}</b></div>
            <div><span>${tr('Difficulty','स्तर')}</span><b>${escapeText(t.diff || tr('Moderate','मध्यम'))}</b></div>
            <div><span>${tr('Negative marking','नेगेटिव मार्किंग')}</span><b>${t.qs.some(q=>Number(q.negativeMarks??1)>0)?tr('Yes','हाँ'):tr('No','नहीं')}</b></div>
            <div><span>${tr('Access','पहुँच')}</span><b>${t.isPro?'Pass Pro':tr('Free','मुफ़्त')}</b></div>
          </div>
          <section class="gm-brief-band" id="brief-pattern">
            <h2>${tr('Paper pattern','विषयवार विवरण')}</h2>
            <table class="pattern">
              <thead><tr><th>${tr('Subject','विषय')}</th><th>${tr('Qs','प्रश्न')}</th><th>${tr('Marks','अंक')}</th></tr></thead>
              <tbody>${[...bySubject].map(([subject,data])=>`<tr><td><strong>${escapeText(subject)}</strong>
                ${t.optionalSections?.includes(subject)?` <span class="soft-tag">${tr('Optional','वैकल्पिक')}</span>`:''}
                ${data.chapters.size?`<small class="block sub-text">${escapeText([...data.chapters].join(' · '))}</small>`:''}
                ${t.subjectCutoffs?.[subject]!=null?`<small class="block">${tr('Cutoff','कटऑफ')} ${Number(t.subjectCutoffs[subject])}</small>`:''}</td>
                <td>${data.count}</td><td>${+data.marks.toFixed(2)}</td></tr>`).join('')}</tbody>
            </table>
          </section>
          <section class="gm-brief-band" id="brief-marking">
            <h2>${tr('Marking scheme','अंक योजना')}</h2>
            ${[...schemes.values()].map(s=>`<div class="mt-3">
              ${schemes.size>1?`<small class="block mb-2">${s.count} ${tr('questions','प्रश्न')}</small>`:''}
              <div class="exam-kpis scheme">
                <div class="pos"><b>+${s.points}</b><span>${tr('Correct','सही')}</span></div>
                <div class="neg"><b>${s.penalty?'−'+s.penalty:'0'}</b><span>${tr('Wrong','गलत')}</span></div>
                <div><b>0</b><span>${tr('Skipped','छोड़ा')}</span></div>
              </div></div>`).join('')}
            ${t.qs.some(q=>q.type==='multiCorrect')?rule(ICONS.check(),tr('Multi-select questions give partial credit for a correct subset with no wrong picks.','सिर्फ़ सही विकल्प चुनने पर आंशिक अंक मिल सकते हैं।')):''}
            ${t.qs.some(q=>q.type==='numeric')?rule(ICONS.check(),tr('Numerical questions accept exact integer or decimal values. No guessing penalty unless specified.','न्यूमेरिकल प्रश्नों में सटीक संख्या या दशमलव उत्तर दर्ज करें।')):''}
          </section>
          <section class="gm-brief-band" id="brief-syllabus">
            <h2>${tr('Syllabus & coverage','सिलेबस और विषय')}</h2>
            ${t.syllabus
              ? `<p style="white-space:pre-wrap;overflow-wrap:anywhere">${escapeText(t.syllabus)}</p>`
              : `<div class="gm-brief-syllabus-grid">${[...bySubject].map(([subject,data])=>`<div class="gm-brief-syl-card"><strong>${escapeText(subject)}</strong><span>${data.count} ${tr('questions','प्रश्न')} · ${+data.marks.toFixed(2)} ${tr('marks','अंक')}</span><small>${data.chapters.size?escapeText([...data.chapters].join(' · ')):escapeText(t.tag||tr('Core exam syllabus topics','मुख्य परीक्षा विषय'))}</small></div>`).join('')}</div>`}
          </section>
          <section class="gm-brief-band" id="brief-legend">
            <h2>${tr('Question palette legend','प्रश्न पैलेट संकेत')}</h2>
            <div class="gm-brief-legend">
              <div><i class="lg-empty">1</i><span>${tr('Not answered yet','अभी उत्तर नहीं दिया')}</span></div>
              <div><i class="lg-ans">2</i><span>${tr('Answered','उत्तर दिया')}</span></div>
              <div><i class="lg-rev">3</i><span>${tr('Marked for review','समीक्षा के लिए चिन्हित')}</span></div>
              <div><i class="lg-both">4</i><span>${tr('Answered & marked','उत्तर + समीक्षा चिन्हित')}</span></div>
            </div>
          </section>
          <section class="gm-brief-band" id="brief-rules">
            <h2>${tr('Exam rules','परीक्षा के नियम')}</h2>
            ${proctorPolicy.autoFullscreen?rule(ICONS.grid(17),tr('The test opens in fullscreen when supported.','टेस्ट उपलब्ध होने पर फ़ुल स्क्रीन में खुलेगा।')):''}
            ${rule(ICONS.flag(17),tr(`Leaving the test triggers a warning. After ${lim} warnings, the test is submitted automatically.`,`टेस्ट छोड़ने पर चेतावनी मिलेगी। ${lim} चेतावनियों पर टेस्ट जमा हो जाएगा।`))}
            ${rule(ICONS.timer(17),tr('The timer runs continuously and submits your answers automatically when time ends.','समय समाप्त होने पर टेस्ट अपने-आप जमा हो जाएगा।'))}
            ${proctorPolicy.watermark?rule(ICONS.mail(17),tr('Your email appears on the paper.','प्रश्नों पर आपका ईमेल दिखेगा।')):''}
            ${rule(ICONS.lock(17),tr('Do not copy, record or take screenshots of questions.','प्रश्न कॉपी या रिकॉर्ड न करें और स्क्रीनशॉट न लें।'))}
          </section>
        </div>
      </div>`;
    }


    function renderTab() {
      if (activeTab==='account'||activeTab==='loading') return;
      if (requiresAccount(activeTab)) return requestAccount();
      document.body.classList.toggle('exam-in-progress', !!activeTest);
      const app=document.getElementById('app-view');
      app.classList.toggle('catalog', (
        (activeTab==='batches' && !playerState) || (activeTab==='tests' && !activeTest && !activeResult) || activeTab==='library'));
      app.classList.toggle('briefing',(activeTab==='tests' && !!preTest) || (activeTab==='batches' && !!activeBatchId && !playerState));
      app.classList.toggle('exam-active',activeTab==='tests' && (!!activeTest || !!activeResult));
      const title = document.getElementById('screen-title');
      const sub = document.getElementById('screen-sub');
      const body = document.getElementById('tab-content');
      const first = userName.split(' ')[0];
      document.getElementById('app-view').classList.toggle('home-active', activeTab === 'home');

      /* ----- FULL-SCREEN LECTURE PLAYER ----- */
      if (activeTab === 'batches' && playerState) {
        setChromeVisible(false, false);
        const batch = BATCHES.find(b => b.id === playerState.batchId);
        const lec = batch.lectures.find(l => l.id === playerState.lecId);
        body.innerHTML = `<div class="fade-up space-y-4">
          <div class="flex items-center gap-3">
            <button aria-label="Back" onclick="if(playerState.fromHome) setTab('home'); else { stopPlayer(); renderTab(); }" class="soft-btn-circle w-11 h-11 rounded-full flex items-center justify-center main-text cursor-pointer shrink-0">${ICONS.arrowL()}</button>
            <div class="flex-1 min-w-0">
              <div class="text-[12px] font-bold accent-text">${lec.ch}</div>
              <div class="text-[15px] font-extrabold main-text truncate">${lec.title}</div>
            </div>
            <button onclick="playerState.speed=playerState.speed===1?1.5:playerState.speed===1.5?2:1;renderTab();" class="soft-raised px-3 py-1.5 rounded-full text-[12px] font-extrabold main-text cursor-pointer">${playerState.speed}x</button>
          </div>
          <div class="soft-card p-3.5">
            ${lec.videoUrl
              ? (/youtube\.com|youtu\.be/.test(lec.videoUrl)
                  ? `<iframe class="w-full h-[260px]" src="${escapeText(lec.videoUrl.replace('watch?v=','embed/'))}" title="${escapeText(lec.title)}" allowfullscreen style="border:0"></iframe>`
                  : `<video class="w-full max-h-[320px]" src="${escapeText(lec.videoUrl)}" controls playsinline style="background:#000"></video>`)
              : `<div class="h-[220px] flex flex-col items-center justify-center relative overflow-hidden" style="background:var(--player-bg)">
                  <span class="absolute top-3 left-3 px-2.5 py-1 text-[10px] font-extrabold text-white" style="background:rgba(255,255,255,0.17)">${lec.live?'● LIVE HD':'RECORDED · 1080P'}</span>
                  <button onclick="playerState.playing=!playerState.playing;renderTab();" class="w-16 h-16 flex items-center justify-center cursor-pointer" style="background:rgba(255,255,255,0.14);border:1.5px solid #fff;color:#fff">${playerState.playing?ICONS.pause(24,'#fff'):ICONS.play(22,'#fff')}</button>
                  <p class="text-white/75 text-[12px] font-semibold mt-3 px-6 text-center truncate max-w-full">${escapeText(lec.title)}</p>
                </div>`}
            <div class="mt-3 px-1">
              <input id="player-seek" type="range" min="0" max="100" value="${playerState.pct}" oninput="playerState.pct=+this.value;savePlayback();document.getElementById('player-min').textContent=Math.round(playerState.pct*playerState.minutes/100)+'m';" class="w-full accent-[#111214]" />
              <div class="flex justify-between text-[11px] muted-text"><span id="player-min">${Math.round(playerState.pct * playerState.minutes / 100)}m</span><span>${lec.dur}</span></div>
            </div>
          </div>
          <div class="flex gap-2.5">
            <button onclick="toast(toggleLesson('${lec.id}')?'Marked complete':'Marked pending');renderTab();" class="flex-1 py-3 rounded-full text-[13px] font-bold flex items-center justify-center gap-1.5 cursor-pointer ${lec.done?'soft-well success-text':'soft-raised main-text'}">${ICONS.check(15)} ${lec.done?'Completed':'Mark Complete'}</button>
            <button onclick="stopPlayer();activeBatchId=null;setTab('practice');practiceTab='doubts';renderTab();" class="soft-raised px-5 py-3 rounded-full text-[13px] font-bold accent-text flex items-center gap-1.5 cursor-pointer">${ICONS.chat(15)} Ask Doubt</button>
          </div>
          <div class="soft-well h-[40px] rounded-full p-1 flex items-center">
            ${[['summary','Summary'],['poll','Live Poll'],['chat','Live Chat']].map(([k,l])=>`<button onclick="playerTab='${k}';renderTab();" class="flex-1 h-full rounded-full text-[12px] cursor-pointer ${playerTab===k?'soft-raised font-extrabold main-text':'muted-text font-semibold'}">${l}</button>`).join('')}
          </div>
          ${playerTab === 'summary' ? `
            <div class="soft-card rounded-[26px] p-4">
              <div class="text-[13px] font-extrabold main-text mb-1.5">Lecture Summary</div>
              <p class="text-[13px] sub-text leading-relaxed">${lec.desc}</p>
            </div>
            <div class="soft-card rounded-[26px] p-4 space-y-2.5">
              <div class="text-[13px] font-extrabold main-text">Chapter Timestamps</div>
              ${[['00:00','Concept Warm-Up & Formula Recap'],['14:20','Core Derivation & Intuition'],['38:45','High-Yield Exam Traps'],['1:02:10','DPP Solution & Quiz']].map(([t,l])=>`<div class="flex items-center gap-3"><span class="px-2.5 py-1 rounded-full text-[11px] font-bold accent-text" style="background:var(--accent-soft)">${t}</span><span class="text-[13px] font-semibold main-text">${l}</span></div>`).join('')}
            </div>
          ` : playerTab === 'poll' ? `
            <div class="soft-card rounded-[26px] p-4 space-y-3">
              <div class="flex items-center justify-between"><span class="text-[13.5px] font-extrabold main-text">Live Class Poll</span><span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold accent-text" style="background:var(--accent-soft)">LIVE · 1.4k votes</span></div>
              <p class="text-[13px] sub-text leading-snug">Flux through a cube when a charge +q sits at one corner is:</p>
              <div class="space-y-2">
                ${[['A','q / ε₀',12],['B','q / 8ε₀',64],['C','q / 24ε₀',18],['D','0',6]].map(([opt,txt,pct])=>{
                  const sel = pollChoice === opt;
                  return `<button onclick="pollChoice='${escapeText(opt)}';renderTab();" class="w-full text-left rounded-[16px] p-3 relative overflow-hidden cursor-pointer ${sel?'soft-well':'soft-raised'}">
                    ${pollChoice ? `<div class="absolute inset-y-0 left-0 rounded-[16px]" style="width:${pct}%;background:${opt==='B'?'var(--success-soft)':'var(--accent-soft)'}"></div>` : ''}
                    <div class="relative flex items-center justify-between text-[12.5px] font-bold main-text"><span>${escapeText(opt)}. ${txt}</span>${pollChoice?`<span class="${opt==='B'?'success-text':'muted-text'}">${pct}%</span>`:''}</div>
                  </button>`;
                }).join('')}
              </div>
              ${pollChoice ? `<div class="text-[11.5px] font-bold ${pollChoice==='B'?'success-text':'accent-text'}">${pollChoice==='B'?'Correct! 8 cubes share a corner charge symmetrically.':'Nice try! Correct option is B (q / 8ε₀).'}</div>` : ''}
            </div>
          ` : `
            <div class="soft-card rounded-[26px] p-4 space-y-3">
              <div class="space-y-2 max-h-[180px] overflow-y-auto">
                ${liveChatMsgs.map(([n,m])=>`<div class="soft-well rounded-[14px] px-3 py-2 text-[12.5px]"><span class="font-extrabold accent-text mr-1.5">${escapeText(n)}:</span><span class="main-text">${escapeText(m)}</span></div>`).join('')}
              </div>
              <div class="flex gap-2">
                <input id="live-chat-inp" placeholder="Ask live in chat..." class="soft-input flex-1 rounded-full px-3.5 py-2 text-[12.5px] main-text outline-none" onkeydown="if(event.key==='Enter'){const v=this.value.trim();if(v){liveChatMsgs.push([userName.split(' ')[0]||'You',v]);renderTab();}}" />
                <button onclick="const el=document.getElementById('live-chat-inp');const v=el.value.trim();if(v){liveChatMsgs.push([userName.split(' ')[0]||'You',v]);renderTab();}" class="px-4 py-2 rounded-full text-[12px] font-extrabold on-accent cursor-pointer" style="background:var(--accent)">Send</button>
              </div>
            </div>
          `}
        </div>`;
        return;
      }

      /* ----- FULL-WIDTH BATCH DETAIL (EDITORIAL LANDING LAYOUT) ----- */
      if (activeTab === 'batches' && activeBatchId) {
        setChromeVisible(false, true);
        const b = BATCHES.find(x => x.id === activeBatchId);
        const doneCount = b.lectures.filter(l => l.done).length;
        const pct = Math.round(doneCount / Math.max(1, b.lectures.length) * 100);
        const discount = !b.free && b.mrp > b.price ? Math.round((1 - b.price / b.mrp) * 100) : 0;
        const testCount = publishedPapers(b).length;
        const tabs = [
          ['lectures', tr('Lectures','लेक्चर'), b.lectures.length],
          ['dpp', 'DPP', b.lectures.length],
          ['notes', tr('Notes','नोट्स'), ''],
          ['tests', tr('Tests','टेस्ट'), testCount],
          ['about', tr('Educator & Info','शिक्षक और जानकारी'), ''],
        ];
        const firstPending = b.lectures.find(l => !l.done) || b.lectures[0];
        const tabBody = batchTab === 'lectures'
          ? '<div id="lesson-list" class="po-bd-lessons"></div>'
          : batchTab === 'tests'
          ? `<div class="po-bd-list">${batchPapers(b)}</div>`
          : batchTab === 'about'
          ? `<div class="po-bd-about">
              <div class="po-bd-edu-card">
                <span class="po-bd-edu-avatar">${escapeText(b.initials || 'P1')}</span>
                <div>
                  <span class="gm-brief-kicker" style="margin-bottom:6px">${tr('LEAD EDUCATOR','मुख्य शिक्षक')}</span>
                  <h3>${escapeText(b.faculty)}</h3>
                  <p>${escapeText(b.sub)}</p>
                  <div class="po-bd-tags">${b.tags.map(tg => `<span>${escapeText(tg)}</span>`).join('')}</div>
                </div>
              </div>
              <div class="po-bd-highlights">
                <div><strong>${tr('Structured syllabus','व्यवस्थित सिलेबस')}</strong><p>${tr('Step-by-step chapter sequence with revision sprints and practice sets.','हर अध्याय की क्रमबद्ध पढ़ाई और रिवीज़न स्प्रिंट।')}</p></div>
                <div><strong>${tr('Daily practice (DPP)','दैनिक अभ्यास (DPP)')}</strong><p>${tr('Track solved sheets alongside every lecture to build consistency.','हर लेक्चर के साथ DPP ट्रैक करें।')}</p></div>
                <div><strong>${tr('Linked mock tests','जुड़े हुए मॉक टेस्ट')}</strong><p>${tr('Practice inside the real timed CBT engine with instant analytics.','असली टाइमर आधारित CBT मॉक टेस्ट दें।')}</p></div>
              </div>
            </div>`
          : !b.free && !canReadPaid(b.id)
          ? `<div class="po-bd-locked">
              <span class="po-exam-icon-box" style="width:44px;height:44px">${ICONS.lock(18)}</span>
              <h3>${tr('Enroll to unlock this section','इसे खोलने के लिए बैच जॉइन करें')}</h3>
              <p>${tr('Get full access to all lectures, DPPs, PDF notes and chapter tests inside this batch.','इस बैच के सभी लेक्चर, DPP, PDF नोट्स और टेस्ट अनलॉक करें।')}</p>
              <button type="button" class="gm-brief-cta" style="max-width:260px" onclick="enrollBatch('${b.id}')">${tr('Buy batch','बैच खरीदें')} · ₹${Number(b.price).toLocaleString('en-IN')} →</button>
            </div>`
          : batchTab === 'dpp'
          ? `<div class="po-bd-list">${b.lectures.map(l => {
              const dpp=b.id==='lakshya-jee'?'dpp-'+(b.lectures.indexOf(l)+1):'dpp-'+l.id;
              const done=student.user?!!student.progress['dpp:'+dpp]:safeGet('softprep_dpp_'+l.id)==='true';
              return `<button type="button" aria-pressed="${done}" class="po-bd-dpp-row ${done?'is-done':''}"
                onclick="safeSet('softprep_dpp_${l.id}',${!done});student.set('dpp:${dpp}',${!done});renderTab()">
                <span class="task-check shrink-0">${done ? ICONS.check(14) : ''}</span>
                <span class="flex-1 min-w-0 text-left">
                  <strong class="block text-[14.5px] main-text">DPP · ${escapeText(l.ch)}</strong>
                  <span class="block text-[12.5px] sub-text truncate">${escapeText(l.title)}</span>
                </span>
                <span class="po-bd-pill">${done ? tr('Solved','पूर्ण') : tr('Mark solved','मार्क करें')}</span>
              </button>`;
            }).join('')}</div>`
          : `<div class="po-bd-list">${noteList(NOTES.filter(n => n.material ? n.material.batchId===b.id : b.tags.includes(n.subj)))
              || `<div class="soft-card p-6 text-center"><p class="text-sm sub-text">${tr('No notes available for this batch yet.', 'इस बैच के नोट्स अभी उपलब्ध नहीं हैं।')}</p></div>`}</div>`;

        body.innerHTML = `<div class="po-bd-shell">
          <section class="po-bd-hero">
            <div class="gm-brief-wrap po-bd-hero-grid">
              <div class="po-bd-hero-copy">
                <button type="button" onclick="backFromBatch()" class="gm-brief-back">${ICONS.arrowL(14)} ${tr('Back to batches','बैच पर वापस')}</button>
                <div class="gm-brief-kicker">${escapeText(b.exam.toUpperCase())} · ${b.free ? tr('FREE BATCH','मुफ़्त बैच') : tr('PRO COHORT','प्रो बैच')} · ${escapeText((b.language||'Hinglish').toUpperCase())}</div>
                <h1>${escapeText(b.title)}</h1>
                <p class="po-bd-sub">${escapeText(b.sub)}</p>
                <div class="po-bd-meta">
                  <span>${ICONS.star(14,'currentColor')} <b>${escapeText(String(b.rating))}</b></span>
                  <span>${escapeText(b.students)} ${tr('learners','विद्यार्थी')}</span>
                  <span>${escapeText(b.language || 'Hinglish')}</span>
                </div>
                <div class="po-bd-tags">${b.tags.map(tg => `<span>${escapeText(tg)}</span>`).join('')}</div>
                <div class="po-bd-edu-mini">
                  <span class="po-bd-edu-mini-av">${escapeText(b.initials || 'P1')}</span>
                  <div><strong>${escapeText(b.faculty)}</strong><small>${tr('Lead Educator & Mentor','मुख्य शिक्षक')}</small></div>
                </div>
              </div>
              <aside class="po-bd-enroll-card">
                <div class="po-bd-price-row">
                  <strong>${b.free ? tr('Free','मुफ़्त') : '₹' + Number(b.price).toLocaleString('en-IN')}</strong>
                  ${!b.free && b.mrp > b.price ? `<del>₹${Number(b.mrp).toLocaleString('en-IN')}</del><span class="po-bd-off">${discount}% OFF</span>` : ''}
                </div>
                <div class="gm-brief-kpis">
                  <div><b>${b.lectures.length}</b><span>${tr('Lectures','लेक्चर')}</span></div>
                  <div><b>${b.lectures.length}</b><span>DPPs</span></div>
                  <div><b>${testCount}</b><span>${tr('Tests','टेस्ट')}</span></div>
                </div>
                ${b.enrolled ? `<div><div class="flex justify-between text-[12.5px] font-bold mb-1.5"><span>${tr('Your progress','आपकी प्रगति')}</span><span>${pct}% (${doneCount}/${b.lectures.length})</span></div>${progressTrack(pct)}</div>` : ''}
                ${b.enrolled
                  ? `<button type="button" class="gm-brief-cta" onclick="openPlayer('${b.id}','${firstPending?.id || ''}')">${ICONS.play(15)} ${tr('Continue learning','पढ़ाई जारी रखें')}</button>`
                  : `<button type="button" class="gm-brief-cta" onclick="enrollBatch('${b.id}')">${b.free ? tr('Enroll for free','मुफ़्त जुड़ें') : tr('Buy batch','बैच खरीदें') + ' · ₹' + Number(b.price).toLocaleString('en-IN')} ${ICONS.arrowR(16)}</button>`}
                <ul class="po-bd-perks">
                  <li>${ICONS.check(14)} ${tr('Structured chapter-wise lectures','अध्यायवार लेक्चर प्लान')}</li>
                  <li>${ICONS.check(14)} ${tr('Daily practice sheets & revision notes','DPP और रिवीज़न नोट्स')}</li>
                  <li>${ICONS.check(14)} ${tr('Timed CBT tests with solutions','मॉक टेस्ट और विश्लेषण')}</li>
                </ul>
              </aside>
            </div>
          </section>
          <div class="po-bd-tabs-bar">
            <div class="gm-brief-wrap po-bd-tabs">
              ${tabs.map(([id,lbl,cnt]) => `<button type="button" class="${batchTab===id?'is-active':''}" onclick="batchTab='${id}';renderTab()">${lbl}${cnt!==''?` <span>${cnt}</span>`:''}</button>`).join('')}
            </div>
          </div>
          <div class="gm-brief-wrap po-bd-body">
            ${tabBody}
          </div>
        </div>`;
        return;
      }

      if (activeTab === 'tests' && preTest) {
        setChromeVisible(false, true);
        renderBriefing(body,preTest);
        return;
      }

      /* ----- FULL-SCREEN CBT MOCK TEST ENGINE ----- */
      if (activeTab === 'tests' && activeTest) {
        setChromeVisible(false, false);
        const { test, qIdx, answers, marked, secsLeft, violations = 0 } = activeTest;
        const lim = proctorPolicy.tabSwitchLimit || 3;
        const raw = test.qs[qIdx];
        const q = isHindi ? {...raw, q:raw.textHi||raw.q,opts:raw.optionsHi?.length===raw.opts.length?raw.optionsHi:raw.opts}:raw;
        const sel = answers[qIdx];
        const isLast = qIdx === test.qs.length - 1;
        body.innerHTML = `<div class="exam-columns"><div class="exam-work q-enter">
          <div class="exam-header flex items-center gap-1.5">
            <button aria-label="Leave exam" onclick="closeExam()" class="soft-btn-circle w-9 h-9 flex items-center justify-center main-text cursor-pointer shrink-0">${ICONS.close(16)}</button>
            <div class="soft-well px-2.5 py-1.5 flex items-center gap-1.5 text-[12.5px] font-extrabold main-text tabular-nums shrink-0">
              <span>${ICONS.timer(13,'currentColor')}</span>
              <span id="mock-clock">${formatClock(Math.max(0, secsLeft))}</span>
            </div>
            <span class="text-xs sub-text px-1.5" title="Exam warnings" aria-label="Exam warnings"><span id="proctor-badge">${violations}/${lim}</span></span>
            <div class="flex-1"></div>
            <button onclick="confirmSubmit()" class="px-4 py-1.5 text-[12px] font-bold cursor-pointer shrink-0" style="background:var(--accent);color:var(--on-accent);border:1px solid var(--accent)">Submit</button>
            <button onclick="activeTest.paused=true;openModal('<div class=&quot;text-center space-y-3 py-2&quot;><div class=&quot;soft-well w-14 h-14 rounded-full mx-auto flex items-center justify-center accent-text&quot;>'+ICONS.pause(22,'var(--accent)')+'</div><h3 class=&quot;text-[19px] font-extrabold main-text&quot;>Test Paused</h3><p class=&quot;text-[12.5px] sub-text&quot;>'+Object.keys(activeTest.answers).length+' of '+activeTest.test.qs.length+' answered</p><button onclick=&quot;activeTest.paused=false;closeModal();&quot; class=&quot;soft-raised w-full py-3 rounded-full text-[13.5px] font-extrabold accent-text cursor-pointer&quot;>Resume Test</button><button onclick=&quot;closeModal();confirmSubmit();&quot; class=&quot;w-full py-2 text-[12.5px] font-bold sub-text cursor-pointer&quot;>Submit Test Now</button></div>');" class="soft-btn-circle w-8 h-8 rounded-full flex items-center justify-center main-text cursor-pointer shrink-0" aria-label="Pause">${ICONS.pause(13,'var(--text)')}</button>
            <button onclick="openPalette()" class="soft-btn-circle w-8 h-8 rounded-full flex items-center justify-center main-text cursor-pointer shrink-0" aria-label="Palette">${ICONS.grid(14)}</button>
          </div>
          <div>
            <div class="flex items-center justify-between mb-2">
              <span class="text-[11px] font-extrabold muted-text tracking-wide">QUESTION ${qIdx+1} OF ${test.qs.length}</span><span id="answer-count" class="text-[10.5px] font-bold muted-text">${Object.keys(answers).length} answered</span>
              <div class="flex items-center gap-1.5">
                <span class="px-2 py-0.5 rounded-full text-[11px] font-extrabold success-text" style="background:var(--success-soft)">+${q.marks ?? 4}</span>
                <span class="px-2 py-0.5 rounded-full text-[11px] font-extrabold accent-text" style="background:var(--accent-soft)">${q.negativeMarks===0?'0':'−'+(q.negativeMarks??1)}</span>
              </div>
            </div>
            <div class="soft-well h-2 rounded-full overflow-hidden"><div id="answer-progress" class="h-full rounded-full transition-all" style="width:${(Object.keys(answers).length/test.qs.length)*100}%;background:var(--accent)"></div></div>
          </div>
          <div class="exam-actions flex items-center gap-2 flex-wrap">
            <span class="soft-well px-3 py-1.5 rounded-full text-[11px] font-bold sub-text">${escapeText(q.subj)}${isHindi?' · हिं':''}</span>

            <span class="soft-well px-2.5 py-1 rounded-full text-[10.5px] font-bold sub-text tabular-nums">You <span id="question-clock">${formatClock(activeTest.questionSeconds?.[qIdx]||0)}</span></span>
            <div class="flex items-center gap-1" role="group" aria-label="Text size">
              <button type="button" onclick="adjustExamFont(-1)" class="soft-raised px-2 py-1 text-[11px] font-bold sub-text cursor-pointer" aria-label="Decrease text size">A−</button>
              <button type="button" onclick="adjustExamFont(1)" class="soft-raised px-2 py-1 text-[11px] font-bold sub-text cursor-pointer" aria-label="Increase text size">A+</button>
            </div>
            <div class="flex-1"></div>
            <button id="review-btn" aria-pressed="${!!marked[qIdx]}" onclick="toggleReviewMark()" class="px-3 py-1.5 text-[11.5px] font-bold flex items-center gap-1 cursor-pointer ${marked[qIdx]?'soft-well warning-text':'soft-raised sub-text'}">${ICONS.flag(12)} ${marked[qIdx]?'Marked':'Review'}</button>
            <button id="clear-pick" ${sel == null ? 'hidden' : ''} onclick="clearCurrentAnswer()" class="soft-raised px-3 py-1.5 text-[11.5px] font-bold sub-text cursor-pointer">Clear</button>
          </div>
          <div class="soft-card exam-question-card space-y-3">
            ${questionContent(q)}
            ${originalScan(q.sourceImage,'question')}
          </div>
          <div class="space-y-2.5">
            ${q.type === 'numeric' ? `
              <label class="block text-[14px] font-semibold">
                Numerical answer
                <input class="soft-input w-full rounded-2xl mt-2 px-4 py-4" type="number" step="any"
                  inputmode="decimal" value="${sel == null ? '' : Number(sel)}" oninput="saveNumericAnswer(this)">
              </label>` : ''}
            ${q.type === 'multiCorrect' ? '<p class="sub-text text-sm">Select all correct answers</p>' : ''}
            ${q.type === 'numeric' ? '' : q.opts.map((opt, i) => {
              const on = Array.isArray(sel) ? sel.includes(i) : sel === i;
              const oImg = q.optImgs && q.optImgs[i];
              return `<button aria-pressed="${on}" onclick="selectAnswer(${i})" class="exam-option ${q.type==='multiCorrect'?'multiple':''} w-full text-left flex items-center gap-3 cursor-pointer ${on?'soft-well':'soft-card soft-tap'}">
                <span class="w-8 h-8 flex items-center justify-center text-[12.5px] font-extrabold shrink-0" style="background:${on?'var(--accent)':'var(--recessed)'};color:${on?'var(--on-accent)':'var(--text-2)'}">${opt===String.fromCharCode(65+i)?i+1:String.fromCharCode(65+i)}</span>
                <div class="flex-1 min-w-0 space-y-1.5">
                  ${oImg ? `<img loading="eager" decoding="async" src="${escapeText(oImg)}" alt="Option ${String.fromCharCode(65+i)}" class="max-h-[110px] object-contain" />` : ''}
                  <span class="opt-label block text-[14px] ${on?'font-bold':'font-medium'} main-text leading-snug">${
                    Array.isArray(q.optionBlocks) && q.optionBlocks[i]?.content && window.PaperOneMath
                      ? window.PaperOneMath.renderBlocks(q.optionBlocks[i].content, paperScan)
                      : renderMathText(opt)
                  }</span>
                </div>
              </button>`;
            }).join('')}
          </div>
          <div class="exam-bottom flex items-center justify-between gap-3">
            <button onclick="jumpToQuestion(${qIdx-1})" class="soft-raised px-4 py-3 text-sm font-bold ${qIdx?'':'opacity-50'}" ${qIdx?'':'disabled'}>${tr('Previous','पिछला')}</button>
            <div class="flex items-center gap-2">
              <button type="button" onclick="activeTest.marked[${qIdx}]=true;persistMock();jumpToQuestion(${isLast?qIdx:qIdx+1})" class="gm-rect-btn" style="height:46px;padding:0 14px">${ICONS.flag(13)} ${isLast?tr('Mark','चिन्हित'):tr('Mark & Next','चिन्हित + अगला')}</button>
              ${isLast
                ? `<button onclick="confirmSubmit()" class="primary-action">${tr('Submit test','टेस्ट जमा करें')}</button>`
                : `<button onclick="jumpToQuestion(${qIdx+1})" class="primary-action">${tr('Save & Next','अगला')} ${ICONS.arrowR(18)}</button>`}
            </div>
          </div>
        </div>
        <aside class="exam-panel soft-card">
          <p class="text-sm sub-text mb-4">${escapeText(test.title)}</p>
          <div class="panel-body">${questionPalette(true)}</div>
        </aside></div>`;
        centerQuestion(body.querySelector('.exam-panel .palette-grid'));
        return;
      }

      /* ----- FULL-SCREEN 3-TAB RESULT, SOLUTIONS & LEADERBOARD ----- */
      if (activeTab === 'tests' && activeResult) {
        setChromeVisible(false, false);
        const r = activeResult;
        const t = r.test;
        if (r.locked && !student.user) {
          const attempted = t.qs.length - r.skip;
          body.innerHTML = `<div class="fade-up max-w-[560px] mx-auto my-8 space-y-5">
            <div class="soft-card p-7 text-center space-y-4" style="border-radius:2px;border:1px solid var(--border)">
              <div class="w-12 h-12 mx-auto grid place-items-center" style="border:1px solid var(--divider);background:var(--recessed);border-radius:2px">${ICONS.lock(20)}</div>
              <div class="text-[11px] font-extrabold tracking-widest uppercase muted-text">${tr('TEST SUBMITTED · RESULT READY','टेस्ट सबमिट · परिणाम तैयार')}</div>
              <h2 class="text-[22px] font-extrabold main-text leading-snug">${escapeText(t.title)}</h2>
              <p class="text-[13.5px] sub-text leading-relaxed">${tr('Your responses are saved safely. Login or create a free account to unlock your score, accuracy, and full answer key.','आपके उत्तर सुरक्षित हैं। स्कोर, सटीकता और सभी सही उत्तर देखने के लिए लॉगिन या मुफ़्त खाता बनाएँ।')}</p>
              <div class="grid grid-cols-3 gap-2 pt-2 pb-1">
                <div class="soft-well p-3" style="border-radius:2px"><div class="text-[18px] font-extrabold main-text">${attempted}/${t.qs.length}</div><div class="text-[10.5px] font-bold muted-text uppercase">${tr('Attempted','हल किए')}</div></div>
                <div class="soft-well p-3" style="border-radius:2px"><div class="text-[18px] font-extrabold main-text">${r.skip}</div><div class="text-[10.5px] font-bold muted-text uppercase">${tr('Skipped','छोड़े')}</div></div>
                <div class="soft-well p-3" style="border-radius:2px"><div class="text-[18px] font-extrabold main-text">${formatClock(r.timeSec||0)}</div><div class="text-[10.5px] font-bold muted-text uppercase">${tr('Time','समय')}</div></div>
              </div>
              <div class="space-y-2.5 pt-2">
                <button type="button" onclick="student.form(false)" class="primary-action w-full" style="border-radius:2px">${tr('Login to View Score & Solutions →','स्कोर व समाधान देखने के लिए लॉगिन करें →')}</button>
                <button type="button" onclick="student.form(true)" class="w-full py-3 text-[13.5px] font-bold main-text cursor-pointer" style="border:1px solid var(--border);border-radius:2px;background:var(--surface)">${tr('Create Free Account','मुफ़्त खाता बनाएँ')}</button>
              </div>
              <p class="text-[11.5px] muted-text">${tr('Correct/wrong answers stay locked until you sign in.','सही/गलत उत्तर लॉगिन के बाद ही खुलते हैं।')}</p>
              <a href="/free-tests" class="inline-block text-[12.5px] font-bold sub-text underline underline-offset-4 pt-1">← ${tr('Back to Free Zone','फ़्री ज़ोन पर वापस')}</a>
            </div>
          </div>`;
          return;
        }
        window._resTab = window._resTab || 'result';
        const pct = r.total ? Math.max(0,Math.min(1,r.score / r.total)) : 0;
        const acc = (r.cor + r.wrg) ? r.cor / (r.cor + r.wrg) : 0;
        const partialCount = t.qs.filter((q,i)=>{const g=gradeQuestion(q,r.answers?.[i]);return g.ok&&g.points<(q.marks??4);}).length;
        const pctile = Math.min(99.6, 58 + pct * 40).toFixed(2);
        const myRank = Math.max(1, Math.round(1200 - pct * 1193));
        const bySubj = {};
        t.qs.forEach((q, i) => {
          const sub=q.subj||'General', grade=gradeQuestion(q, r.answers?.[i]);
          bySubj[sub] = bySubj[sub] || { earned: 0, max: 0, correct: 0, total: 0 };
          bySubj[sub].total++; bySubj[sub].max += q.marks ?? 4; bySubj[sub].earned += grade.points;
          if (grade.label.startsWith('Correct')) bySubj[sub].correct++;
        });
        body.innerHTML = `<div class="fade-up space-y-4 analysis-shell ${window._resTab==='solutions'?'review-mode':''}" >
          <div class="flex items-center gap-3">
            <button onclick="closeExam()" class="gm-rect-btn gm-sq" aria-label="Back">${ICONS.arrowL(16)}</button>
            <div class="flex-1 min-w-0">
              <h2 class="text-[19px] font-extrabold main-text">${tr('Test Analysis','टेस्ट विश्लेषण')}</h2>
              <p class="text-[11.5px] muted-text">${escapeText(t.title)}</p>
            </div>
            <button aria-label="Share scorecard" onclick="shareResult()" class="gm-rect-btn gm-sq">${ICONS.share(15)}</button>
            <button onclick="launchMock(activeResult.test.id)" class="gm-rect-btn">${tr('Retry','दोबारा दें')}</button>
          </div>
          <div class="soft-well h-[42px] p-1 flex items-center">
            ${[['result',tr('Result','परिणाम')],['solutions',`${tr('Solutions','समाधान')} (${t.qs.length})`],['board',tr('Leaderboard','लीडरबोर्ड')]].map(([k,l])=>`<button onclick="window._resTab='${k}';renderTab();" class="flex-1 h-full text-[12px] cursor-pointer px-1 ${window._resTab===k?'soft-raised font-bold main-text':'muted-text font-semibold'}">${l}</button>`).join('')}
          </div>
          ${window._resTab === 'result' ? `
            <div class="soft-card rounded-[34px] p-6 flex flex-col items-center text-center">
              ${ringSvg(pct, `${r.score}`, `OF ${r.total}`, 130, 5.8)}
              <span class="text-[10.5px] font-extrabold tracking-widest muted-text mt-4">TEST SUBMITTED</span>
              <h3 class="text-[19px] font-extrabold main-text mt-1">${escapeText(t.title)}</h3>
              <p class="text-[12.5px] sub-text mt-1">Estimated percentile · ${pctile}% <span class="block text-[10.5px] opacity-75">Demo estimate, not live cohort data</span></p>
              <div class="grid grid-cols-4 gap-2 w-full mt-5">
                <div><div class="text-[18px] font-extrabold success-text">${r.cor}</div><div class="text-[10px] font-bold muted-text">${partialCount?'CREDITED':'CORRECT'}</div></div>
                <div><div class="text-[18px] font-extrabold accent-text">${r.wrg}</div><div class="text-[10px] font-bold muted-text">WRONG</div></div>
                <div><div class="text-[18px] font-extrabold muted-text">${r.skip}</div><div class="text-[10px] font-bold muted-text">SKIPPED</div></div>
                <div><div class="text-[18px] font-extrabold main-text">${Math.round(acc*100)}%</div><div class="text-[10px] font-bold muted-text">ACCURACY</div></div>
              </div>
              <div class="soft-well w-full rounded-[16px] px-4 py-2.5 flex justify-between items-center mt-4">
                <span class="text-[10.5px] font-extrabold muted-text">TIME TAKEN</span>
                <span class="text-[15px] font-extrabold main-text tabular-nums">${formatClock(r.timeSec || 0)}</span>
              </div>
              <div class="w-full flex items-center justify-center mt-3">
                <span class="px-3 py-1 rounded-full text-[11px] font-extrabold" style="background:${(r.violations||0)===0?'var(--success-soft)':'var(--accent-soft)'};color:${(r.violations||0)===0?'var(--success)':'var(--accent)'}">${(r.violations||0)===0?'🛡 Proctored Clean ✓':`⚠ Flagged · ${r.violations} warning${r.violations===1?'':'s'}`}</span>
              </div>
            </div>
            <div class="result-layout"><div class="result-main soft-card result-hero rounded-[28px] p-5 space-y-3">
              <div class="flex items-center justify-between gap-3"><h4 class="text-[15px] font-extrabold">Score breakdown</h4><span class="text-[10px] opacity-75">By subject</span></div>
              ${Object.entries(bySubj).map(([s, d]) => {
                const sp = d.max ? Math.max(0,d.earned) / d.max : 0;
                return `<div><div class="flex justify-between text-[12.5px] font-bold mb-1 gap-3"><span>${escapeText(s)}</span><span class="opacity-80">${Number(d.earned.toFixed(2))}/${Number(d.max.toFixed(2))} marks</span></div><div class="soft-well h-2 rounded-full overflow-hidden"><div class="h-full rounded-full" style="width:${Math.max(4,sp*100)}%;background:#fff"></div></div><small class="block mt-1 opacity-75">${d.correct}/${d.total} fully correct</small></div>`;
              }).join('')}
            </div><div class="result-subjects soft-card rounded-[28px] p-5 space-y-3"><div class="flex items-center justify-between"><h4 class="text-[15px] font-extrabold main-text">Answer summary</h4><span class="text-[10px] muted-text">${t.qs.length} questions</span></div><div class="grid grid-cols-3 gap-2 text-center"><div class="soft-well rounded-[16px] py-3"><b class="block text-[18px] success-text">${r.cor}</b><small>Credited</small></div><div class="soft-well rounded-[16px] py-3"><b class="block text-[18px] accent-text">${r.wrg}</b><small>Wrong</small></div><div class="soft-well rounded-[16px] py-3"><b class="block text-[18px] muted-text">${r.skip}</b><small>Skipped</small></div></div><button onclick="window._resTab='solutions';resultFilter='wrong';resultSubject='All';window._resPage=0;renderTab();" class="primary-action w-full mt-1">Review mistakes ${ICONS.arrowR(15)}</button></div></div>
          ` : window._resTab === 'solutions' ? `
            ${renderResultSolutions(r)}
          ` : `
            <div id="live-board" class="space-y-3">
              <div class="soft-card p-6 text-center"><p class="text-sm sub-text">${tr('Loading live leaderboard…','लाइव लीडरबोर्ड लोड हो रहा है…')}</p></div>
            </div>
          `}
        </div>`;
        if (window._resTab === 'board') {
          student.fetchStandings(t.id).then(data => {
            const box = document.getElementById('live-board');
            if (!box) return;
            if (!data.total) {
              box.innerHTML = `<div class="soft-card p-6 text-center space-y-2"><h4 class="font-extrabold main-text">${tr('No ranked attempts yet','अभी कोई रैंक एंट्री नहीं')}</h4><p class="text-[13px] sub-text">${tr('Sign in and submit this test to appear on the real leaderboard.','रियल लीडरबोर्ड पर दिखने के लिए लॉगिन करके टेस्ट जमा करें।')}</p></div>`;
              return;
            }
            box.innerHTML = `${data.rank != null ? `<div class="soft-card p-4 flex items-center gap-3" style="border:1.5px solid var(--text)">
                <div class="soft-well w-12 h-12 flex items-center justify-center text-[15px] font-extrabold main-text shrink-0">#${data.rank}</div>
                <div class="flex-1 min-w-0">
                  <div class="text-[10.5px] font-extrabold uppercase tracking-wider muted-text">${tr('YOUR LIVE RANK','आपकी लाइव रैंक')}</div>
                  <div class="text-[15px] font-extrabold main-text">#${data.rank} ${tr('of','में से')} ${data.total}${data.percentile != null ? ` · ${data.percentile}%ile` : ''}</div>
                </div>
                <div class="text-[15px] font-extrabold main-text">${data.best}/${r.total}</div>
              </div>` : ''}
              <div class="soft-card p-4 divide-y divider-line">
                ${data.top.map(row => `<div class="flex items-center gap-3 py-2.5 ${row.mine ? 'font-extrabold' : ''}">
                  <span class="w-7 text-[13px] font-extrabold muted-text">#${row.rank}</span>
                  <span class="soft-well w-8 h-8 flex items-center justify-center text-[12px] font-extrabold main-text shrink-0">${escapeText(row.label[0] || 'S')}</span>
                  <span class="flex-1 text-[13.5px] main-text truncate">${escapeText(row.label)}${row.mine ? ` (${tr('You','आप')})` : ''}</span>
                  <span class="text-[13px] font-extrabold main-text tabular-nums">${row.score}/${row.total}</span>
                </div>`).join('')}
              </div>`;
          }).catch(() => {
            const box = document.getElementById('live-board');
            if (box) box.innerHTML = `<div class="soft-card p-6 text-center"><p class="text-sm sub-text">${tr('Live leaderboard is unavailable right now.','लाइव लीडरबोर्ड अभी उपलब्ध नहीं है।')}</p></div>`;
          });
        }
        return;
      }

      /* ----- NORMAL TAB CHROME ----- */
      setChromeVisible(true, true);

      if (activeTab === 'home') {
        const exam = EXAMS.find(e => e.id === selectedExam);
        const batches = BATCHES.filter(b => listedBatch(b) && b.exam === selectedExam);
        const lastId = safeGet('softprep_last_' + selectedExam);
        const batch = batches.find(b => b.lectures.some(l => l.id === lastId))
          || batches.find(b => b.enrolled) || batches.find(b=>b.free) || batches[0] || {lectures:[]};
        const pending = batch.lectures.filter(l => !l.done);
        const lesson = pending.find(l => l.id === lastId) || pending[0] || batch.lectures[0] || {};
        const progress = 1 - pending.length / (batch.lectures.length||1);
        const position = Number(safeGet('softprep_playback_' + lesson.id));
        const playLabel = batch.id&&!batch.free&&!batch.enrolled ? tr('View batch','बैच देखें') : position > 0 && position < 100 ? tr('Resume', 'जारी रखें')
          : pending.length ? tr('Start lecture', 'शुरू करें') : tr('Replay', 'फिर देखें');
        const tests = examTests().filter(t => t.qs.length && (!t.isPro || hasPassPro)
          && !(Date.parse(t.unlockAt) > Date.now()));
        const resume = tests.find(t => t.id === savedMock?.testId);
        const next = resume || tests.find(t => !attempts[t.id]) || tests[0];
        const checks = todayChecks();
        const doneCount = dailyTasks.filter((_, i) => checks & (1 << i)).length;
        const shortcuts = [
          [tr('Mocks','मॉक'), ICONS.clipboard, 'openExamTests()'],
          ['DPP', ICONS.zap, `openStudyTools('${batch.id}', 'dpp')`],
          [tr('Doubts','डाउट्स'), ICONS.chat, "practiceTab='doubts';setTab('practice')"],
          [tr('Library','लाइब्रेरी'), ICONS.bookmark, "openStudyLibrary()"],
        ].filter(Boolean);

        const enrolledBatches = batches.filter(b => b.enrolled);
        const myTests = examTests().filter(t => t.qs.length && (attempts[t.id] || savedMock?.testId === t.id || !t.isPro || hasPassPro));
        const hour = new Date().getHours();
        const greet = hour < 12 ? tr('Good morning','सुप्रभात') : hour < 17 ? tr('Good afternoon','नमस्कार') : tr('Good evening','शुभ संध्या');
        const attemptList = Object.values(attempts);
        const avgPct = attemptList.length ? Math.round(attemptList.reduce((s, a) => s + (a.total ? a.score / a.total : 0), 0) / attemptList.length * 100) + '%' : '—';
        let streak = 0;
        if (student.user) {
          const d = new Date();
          for (let i = 0; i < 60; i++) {
            const key = 'day:' + student.day(d);
            if (student.progress[key]) { streak++; d.setDate(d.getDate() - 1); }
            else if (i === 0) { d.setDate(d.getDate() - 1); }
            else break;
          }
        }
        const kickerEl = document.getElementById('screen-kicker');
        const actionsEl = document.getElementById('screen-actions');
        const weekDays = [];
        const dayNames = isHindi ? ['र','सो','मं','बु','गु','शु','श'] : ['S','M','T','W','T','F','S'];
        for (let i = 6; i >= 0; i--) {
          const wd = new Date();
          wd.setDate(wd.getDate() - i);
          const iso = student.day(wd);
          const active = Boolean(student.progress?.['day:' + iso]) || (i === 0 && doneCount > 0);
          weekDays.push({ lbl: dayNames[wd.getDay()], active, today: i === 0 });
        }
        const aiUsed = Number(student.pass?.aiUsedToday || 0);
        const aiCapText = studentPlan === 'max'
          ? tr('OneAI Unlimited', 'OneAI अनलिमिटेड')
          : studentPlan === 'pro'
            ? `${aiUsed} / 50 ${tr('AI doubts today', 'AI डाउट आज')}`
            : `${aiUsed} / 5 ${tr('AI doubts today', 'AI डाउट आज')}`;
        const savedTestObj = savedMock ? ALL_TESTS.find(t => t.id === savedMock.testId) : null;
        const mistakeCount = Array.isArray(mistakeBook) ? mistakeBook.length : 0;
        if (kickerEl) kickerEl.textContent = `${exam.short.toUpperCase()} · ${EXAM_DAYS[selectedExam]} ${tr('DAYS LEFT','दिन बाकी')}`;
        if (actionsEl) actionsEl.innerHTML = `<button type="button" class="gm-rect-btn" onclick="openExamTests()">${ICONS.clipboard(14)} ${tr('All tests','सभी टेस्ट')}</button><button type="button" class="gm-rect-btn" onclick="openAiDoubtSolver()">OneAI</button>`;
        title.textContent = `${greet}, ${first}`;
        sub.textContent = `${exam.name} · ${tr('Your personal study workspace','आपका निजी स्टडी डैशबोर्ड')}`;
        body.innerHTML = `<div class="po-home-wrap">
          ${savedTestObj ? `<div class="po-resume-bar">
            <div class="min-w-0">
              <span class="po-pass-kicker" style="color:var(--sub);margin-bottom:2px">${tr('IN PROGRESS','जारी टेस्ट')}</span>
              <strong class="block truncate text-[14px] main-text">${escapeText(savedTestObj.title)}</strong>
            </div>
            <button type="button" class="gm-brief-cta" style="width:auto;padding:0 18px;min-height:38px;white-space:nowrap" onclick="resumeSavedMock()">${tr('Resume test','टेस्ट जारी रखें')} →</button>
          </div>` : ''}
          <div class="po-stat-strip">
            <div class="po-stat-cell"><span>${tr('Streak','लगातार दिन')}</span><b>${streak} ${tr(streak===1?'day':'days','दिन')}</b></div>
            <div class="po-stat-cell"><span>${tr('Tests taken','दिए गए टेस्ट')}</span><b>${attemptList.length}</b></div>
            <div class="po-stat-cell"><span>${tr('Average score','औसत स्कोर')}</span><b>${avgPct}</b></div>
            <div class="po-stat-cell"><span>${tr("Today's plan",'आज की योजना')}</span><b>${doneCount} / ${dailyTasks.length}</b></div>
          </div>
          ${studentDesign?.website?.resources?.length ? `<a class="study-shelf-shortcut" href="/library#folders">${ICONS.bookmark(20)}<strong>${tr('Study folders','स्टडी फ़ोल्डर')}</strong>${ICONS.arrowR()}</a>` : ''}
          <div class="po-home-widgets">
            <div class="po-week-strip">
              <span class="text-[11px] font-extrabold tracking-widest muted-text">${tr('LAST 7 DAYS','पिछले 7 दिन')}</span>
              <div class="po-week-cells">
                ${weekDays.map(d => `<span class="po-week-cell${d.active?' is-on':''}${d.today?' is-today':''}">${d.lbl}</span>`).join('')}
              </div>
            </div>
            ${mistakeCount > 0 ? `<button type="button" class="po-mistake-alert" onclick="practiceTab='mistakes';setTab('practice')">
              <span><strong>${mistakeCount} ${tr(mistakeCount===1?'mistake to revise':'mistakes to revise','गलतियाँ दोहरानी हैं')}</strong><small>${tr('Open Mistake Notebook','मिस्टेक नोटबुक खोलें')}</small></span>
              <span class="font-bold text-[12.5px] shrink-0">${tr('Revise','दोहराएँ')} →</span>
            </button>` : `<button type="button" class="po-mistake-alert" onclick="openAiDoubtSolver()">
              <span><strong>${aiCapText}</strong><small>${tr('Ask OneAI a doubt anytime','OneAI से कभी भी डाउट पूछें')}</small></span>
              <span class="font-bold text-[12.5px] shrink-0">OneAI →</span>
            </button>`}
          </div>
          <section class="po-pass-hero" data-section="your-pass">
            <div>
              <span class="po-pass-kicker">${tr('YOUR PASS','आपका पास')} · ${studentPlan==='max' ? 'PRO MAX · ONEAI UNLIMITED' : studentPlan==='pro' ? 'PASS PRO · ACTIVE' : (student.pass?.pendingRequest ? tr('PENDING ACTIVATION','सक्रियण बाकी') : 'FREE')}</span>
              <h3>${studentPlan==='max' ? 'PaperOne Pass Pro Max Active' : studentPlan==='pro' ? 'PaperOne Pass Pro Active' : tr('Unlock every Pro mock & OneAI Unlimited','सभी Pro मॉक और OneAI Unlimited अनलॉक करें')}</h3>
              <p>${studentPlan==='max' ? tr('Unlimited OneAI + all Pro test series unlocked across all 7 exams.','सभी 7 परीक्षाओं में अनलिमिटेड OneAI और सभी Pro टेस्ट सीरीज़ सक्रिय हैं।') : studentPlan==='pro' ? tr('Full access to cohort Pro tests + 50 OneAI doubts/day. Upgrade to Pro Max for OneAI Unlimited.','सभी कोहोर्ट Pro टेस्ट और 50 OneAI डाउट/दिन सक्रिय हैं।') : (student.pass?.pendingRequest ? tr('Upgrade request pending','अपग्रेड अनुरोध लंबित है') + ' · Ref: ' + student.pass.pendingRequest.refCode : tr('3 levels: Free (5 AI/day) · Pass Pro (50 AI/day) · Pro Max (OneAI Unlimited).','3 प्लान: Free (5 AI/दिन) · Pass Pro (50 AI/दिन) · Pro Max (OneAI अनलिमिटेड)।'))}</p>
              <div class="po-pass-perks">
                <span>✓ ${myTests.length} ${tr('tests unlocked','टेस्ट उपलब्ध')}</span>
                <span>✓ ${enrolledBatches.length} ${tr('batches enrolled','बैच सक्रिय')}</span>
                <span>✓ ${aiCapText}</span>
              </div>
            </div>
            <button type="button" class="po-pass-hero-cta" onclick="openPassProModal(null)">${studentPlan==='max' ? tr('Manage pass','पास देखें') : (student.pass?.pendingRequest ? tr('View request','अनुरोध देखें') : tr('View plans & upgrade','प्लान देखें व अपग्रेड'))} →</button>
          </section>
          <div class="home-layout">
            <div class="home-stack">
              <section data-section="lesson" class="study-hero soft-card">
                <p data-heading class="text-[11px] font-extrabold tracking-[.13em] sub-text">${tr('CONTINUE LEARNING','पढ़ाई जारी रखें')}</p>
                <div class="lesson-info">
                  <div>
                    <h3>${escapeText(lesson.title || tr('Explore your cohort','अपना कोहोर्ट शुरू करें'))}</h3>
                    <p class="text-[13px] font-medium mt-2 sub-text">${escapeText(batch.title || exam.name)}${lesson.dur ? ' · ' + escapeText(lesson.dur) : ''}</p>
                  </div>
                  ${ringSvg(progress, `${Math.round(progress * 100)}%`, tr('BATCH','बैच'), matchMedia('(min-width:960px)').matches ? 98 : 82)}
                </div>
                <div class="controls">
                  <button class="primary-action soft-tap" onclick="openPlayer('${batch.id}','${lesson.id}')">${ICONS.play(16)} ${playLabel}</button>
                  <button class="soft-raised soft-tap" onclick="openFocusTimer()">${ICONS.timer(18)} ${tr('Focus','फ़ोकस')}</button>
                </div>
              </section>
              <section data-section="plan" class="soft-card p-5">
                <div class="flex justify-between items-center">
                  <h3>${tr('Today’s plan','आज की योजना')}</h3>
                  <span class="text-[13px] font-bold sub-text">${doneCount} / ${dailyTasks.length}</span>
                </div>
                <div class="soft-well h-2 overflow-hidden my-3.5">
                  <div class="h-full" style="background:var(--accent);width:${100 * doneCount / dailyTasks.length}%"></div>
                </div>
                ${dailyTasks.map(([en, hi], i) => {
                  const done = Boolean(checks & (1 << i));
                  return `<button class="w-full flex gap-3 items-center min-h-[42px] text-left text-[14px] font-medium"
                    aria-pressed="${done}" onclick="toggleTask(${i})">
                    <span class="task-check">${done ? ICONS.check(14) : ''}</span>
                    <span class="${done ? 'line-through sub-text' : ''}">${tr(en,hi)}</span>
                  </button>`;
                }).join('')}
              </section>
            </div>
            <div class="home-stack">
              ${next ? `<section data-section="spotlight">
                <div class="flex justify-between items-center mb-3">
                  <h3>${resume ? tr('Resume test','टेस्ट जारी रखें') : tr('Next mock test', 'अगला टेस्ट')}</h3>
                  <button class="text-[13px] font-semibold" onclick="openExamTests()">${tr('All tests', 'सभी टेस्ट')} →</button>
                </div>
                <button class="soft-card soft-tap flex gap-3 items-center w-full text-left p-5" id="next-mock">
                  <span class="flex-1">
                    <strong class="leading-tight block text-[15.5px]">${escapeText(next.title)}</strong>
                    <span class="block sub-text text-[13px] mt-1.5">${next.qs.length} ${tr('questions','प्रश्न')} · ${next.mins} min · ${next.marks} ${tr('marks','अंक')}</span>
                  </span>
                  ${ICONS.arrowR()}
                </button>
              </section>` : ''}
              <div data-section="shortcuts" class="shortcut-grid">
                ${shortcuts.map(([label, icon, action]) => `
                  <button onclick="${action}" class="soft-tap">
                    <span class="soft-raised">${icon(20)}</span>${label}
                  </button>`).join('')}
              </div>
            </div>
          </div>
          <div class="po-owned-grid">
            <section class="soft-card p-5 flex flex-col">
              <div class="flex items-center justify-between gap-2 mb-3">
                <div>
                  <span class="gm-brief-kicker" style="margin-bottom:6px">${tr('YOUR BATCHES','आपके बैच')}</span>
                  <h3>${enrolledBatches.length} ${tr('enrolled','सक्रिय')}</h3>
                </div>
                <button type="button" class="text-[12.5px] font-bold" onclick="openMyBatches()">${tr('View all','सभी देखें')} →</button>
              </div>
              <div class="space-y-2 flex-1">
                ${enrolledBatches.length ? enrolledBatches.slice(0, 3).map(b => `<button type="button" onclick="openStudyTools('${b.id}','lectures')" class="po-owned-row">
                  <span class="po-owned-code">${b.initials}</span>
                  <span class="flex-1 min-w-0 text-left"><strong class="block truncate text-[13.5px]">${escapeText(b.title)}</strong><small class="block sub-text text-[12px]">${b.free?tr('Free enrolled','मुफ़्त जुड़ा'):tr('Purchased','खरीदा')} · ${b.lectures.length} ${tr('lectures','लेक्चर')}</small></span>
                  ${ICONS.chevR(15)}
                </button>`).join('') : `<div class="po-owned-empty"><p>${tr('No batch enrolled yet.','अभी कोई बैच जॉइन नहीं किया है।')}</p><button type="button" class="gm-rect-btn mt-2" onclick="openAllBatches()">${tr('Explore batches','बैच देखें')} →</button></div>`}
              </div>
            </section>
            <section class="soft-card p-5 flex flex-col">
              <div class="flex items-center justify-between gap-2 mb-3">
                <div>
                  <span class="gm-brief-kicker" style="margin-bottom:6px">${tr('YOUR TESTS','आपके टेस्ट')}</span>
                  <h3>${myTests.length} ${tr('available','उपलब्ध')}</h3>
                </div>
                <button type="button" class="text-[12.5px] font-bold" onclick="openMyTests()">${tr('View all','सभी देखें')} →</button>
              </div>
              <div class="space-y-2 flex-1">
                ${myTests.length ? myTests.slice(0, 3).map(t => {
                  const a = attempts[t.id];
                  const isSaved = savedMock?.testId === t.id;
                  return `<button type="button" onclick="${isSaved?'resumeSavedMock()':`briefingOrigin='home';openTestBriefing('${t.id}')`}" class="po-owned-row">
                    <span class="flex-1 min-w-0 text-left"><strong class="block truncate text-[13.5px]">${escapeText(t.title)}</strong><small class="block sub-text text-[12px]">${a ? `${tr('Score','स्कोर')} ${a.score}/${a.total}` : (isSaved ? tr('In progress','जारी') : (t.isPro ? 'Pass Pro' : tr('Free','मुफ़्त')))}</small></span>
                    <span class="text-[12px] font-bold shrink-0">${isSaved ? tr('Resume','जारी रखें') : (a ? tr('Retry','फिर दें') : tr('Start','शुरू'))} →</span>
                  </button>`;
                }).join('') : `<div class="po-owned-empty"><p>${tr('No unlocked tests yet.','अभी कोई अनलॉक टेस्ट नहीं है।')}</p><button type="button" class="gm-rect-btn mt-2" onclick="openExamTests()">${tr('Browse tests','टेस्ट देखें')} →</button></div>`}
              </div>
            </section>
          </div>
        </div>`;
        if(!batch.id){
          const lessonBlock=body.querySelector('[data-section=lesson]');
          const fallback=document.createElement('button');
          fallback.className='study-no-class';
          fallback.innerHTML='<span>'+tr('Practice for','तैयारी')+' '+escapeText(exam.name)+'</span><strong>'+tr('Explore tests','टेस्ट देखें')+' →</strong>';
          fallback.onclick=openExamTests;
          lessonBlock.replaceChildren(fallback);
          const links=body.querySelector('[data-section=shortcuts]');
          links.children[1].hidden=true;
          links.children[1].style.display='none';
          links.classList.add('three-links');
          body.querySelector('[data-section=batches]')?.remove();
        } else {
          const live=batches.find(b=>b.live);
          if(live){
            const row=document.createElement('section');
            row.dataset.section='upcoming';
            const heading=document.createElement('h3');
            heading.textContent=tr('Live classes','लाइव क्लास');
            const button=document.createElement('button');
            button.className='design-card soft-card';
            button.textContent=live.title;
            button.onclick=()=>openStudyTools(live.id,'lectures');
            row.append(heading,button);body.querySelector('.home-layout').append(row);
          }
        }
        if (next) document.getElementById('next-mock').onclick = resume ? resumeSavedMock : () => launchMock(next.id);
      }

      else if (activeTab === 'batches') {
        const kickerEl = document.getElementById('screen-kicker');
        const actionsEl = document.getElementById('screen-actions');
        if (kickerEl) kickerEl.textContent = `${selectedExam.toUpperCase()} · ${tr('COURSES','बैच')}`;
        if (actionsEl) actionsEl.innerHTML = `<button type="button" class="gm-rect-btn" onclick="openExamTests()">${tr('Test series','टेस्ट सीरीज़')} →</button>`;
        renderBatches(body,title,sub);
      }

      else if (activeTab === 'tests') {
        const kickerEl = document.getElementById('screen-kicker');
        const actionsEl = document.getElementById('screen-actions');
        const exam = EXAMS.find(e => e.id === selectedExam) || EXAMS[0];
        if (kickerEl) kickerEl.textContent = `${exam.short.toUpperCase()} · ${tr('TEST SERIES','टेस्ट सीरीज़')}`;
        if (actionsEl) actionsEl.innerHTML = `<button type="button" class="gm-rect-btn" onclick="openCustomTestModal()">+ ${tr('Custom drill','कस्टम टेस्ट')}</button>`;
        renderInAppTests(body, title, sub);
      }
      else if (activeTab === 'library') {
        const kicker=document.getElementById('screen-kicker');
        const actions=document.getElementById('screen-actions');
        if(kicker)kicker.textContent=tr('STUDY RESOURCES','अध्ययन सामग्री');
        if(actions)actions.innerHTML='<a href="/library" class="gm-rect-btn">'+tr('Browse resources','सभी सामग्री')+' →</a>';
        renderLibrary(body,title,sub);
      }

      else if (activeTab === 'practice') {
        const kickerEl = document.getElementById('screen-kicker');
        const actionsEl = document.getElementById('screen-actions');
        if (kickerEl) kickerEl.textContent = `${selectedExam.toUpperCase()} · ${tr('DAILY REVISION','दैनिक अभ्यास')}`;
        if (actionsEl) actionsEl.innerHTML = `<button type="button" class="gm-rect-btn" onclick="openAiDoubtSolver()">OneAI</button>`;
        title.textContent = tr('Practice','अभ्यास');
        sub.textContent = tr('Flashcards, mistake notebook & OneAI doubts','फ़्लैशकार्ड, मिस्टेक नोटबुक और OneAI डाउट्स');
        const fc = FLASHCARDS[fcIdx];
        body.innerHTML = `<div class="space-y-4">
          <div class="soft-well h-[42px] p-1 flex items-center">
            <button onclick="practiceTab='cards';renderTab();" class="flex-1 h-full text-[12px] cursor-pointer px-1 ${practiceTab==='cards'?'soft-raised font-bold main-text':'muted-text font-semibold'}">${tr('Flashcards','फ़्लैशकार्ड')}</button>
            <button onclick="practiceTab='mistakes';renderTab();" class="flex-1 h-full text-[12px] cursor-pointer px-1 ${practiceTab==='mistakes'?'soft-raised font-bold main-text':'muted-text font-semibold'}">${tr('Mistakes','गलतियाँ')} (${mistakeBook.length})</button>
            <button onclick="practiceTab='doubts';renderTab();" class="flex-1 h-full text-[12px] cursor-pointer px-1 ${practiceTab==='doubts'?'soft-raised font-bold main-text':'muted-text font-semibold'}">${tr('Doubts','डाउट्स')}</button>
          </div>
          ${practiceTab === 'mistakes' ? `
            ${mistakeBook.length ? mistakeBook.map((m, i) => `<div class="soft-card rounded-[26px] p-4 space-y-2.5">
              <div class="flex items-center gap-2">
                <span class="px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold accent-text" style="background:var(--accent-soft)">${m.tag}</span>
                <span class="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold muted-text" style="background:var(--recessed)">${escapeText(m.subj)}</span>
                <div class="flex-1"></div>
                <button onclick="mistakeBook.splice(${i},1);saveMistakes();toast('${tr('Marked mastered!','मास्टर मार्क किया!')}');renderTab();" class="gm-rect-btn" style="height:30px;padding:0 10px;font-size:11px" title="Mark mastered">✓ ${tr('Clear','हटाएँ')}</button>
              </div>
              <p class="text-[13.5px] font-bold main-text leading-snug">${escapeText(m.q)}</p>
              <div class="soft-well rounded-[16px] p-3 text-[12px] space-y-1">
                <div class="font-bold success-text">Correct: ${escapeText(m.ansText)}</div>
                <div class="font-semibold accent-text">You picked: ${escapeText(m.userPick)}</div>
                <div class="sub-text leading-relaxed">${escapeText(m.exp || '')}</div>
              </div>
            </div>`).join('') : `<div class="soft-card rounded-[28px] p-7 text-center space-y-2">
              <div class="text-[28px]">✓</div>
              <div class="text-[15px] font-extrabold main-text">Mistake Notebook is Clean!</div>
              <p class="text-[12px] sub-text">Wrong or skipped questions from any mock test automatically collect here for smart revision.</p>
            </div>`}
          ` : practiceTab === 'cards' ? `
            <div onclick="fcFlip=!fcFlip;renderTab();" class="soft-card rounded-[34px] p-7 min-h-[246px] flex flex-col items-center justify-center text-center cursor-pointer">
              <div class="flex gap-2 mb-5">
                <span class="px-3 py-0.5 rounded-full text-[11px] font-extrabold accent-text" style="background:var(--accent-soft)">${fc.subj}</span>
                <span class="px-3 py-0.5 rounded-full text-[11px] font-bold muted-text" style="background:var(--recessed)">${fc.topic}</span>
              </div>
              ${!fcFlip
                ? `<h3 class="text-[20px] font-extrabold main-text leading-snug mb-2">${fc.front}</h3><p class="text-[12px] muted-text">Tap card to reveal formula</p>`
                : `<div class="soft-well px-5 py-3 rounded-[20px] accent-text font-extrabold text-[17px] mb-3">${fc.formula}</div><p class="text-[13px] sub-text leading-relaxed">${fc.back}</p>`}
            </div>
            <div class="flex items-center justify-center gap-5">
              <button onclick="fcFlip=false;fcIdx=(fcIdx-1+FLASHCARDS.length)%FLASHCARDS.length;renderTab();" class="soft-btn-circle w-11 h-11 rounded-full flex items-center justify-center main-text cursor-pointer">${ICONS.arrowL(18)}</button>
              <div class="flex gap-2">${FLASHCARDS.map((_,i)=>`<span class="dot-pill ${i===fcIdx?'active':''}" onclick="fcFlip=false;fcIdx=${i};renderTab();"></span>`).join('')}</div>
              <button onclick="fcFlip=false;fcIdx=(fcIdx+1)%FLASHCARDS.length;renderTab();" class="soft-btn-circle w-11 h-11 rounded-full flex items-center justify-center cursor-pointer">${ICONS.arrowR(18,'var(--accent)')}</button>
            </div>
            <div class="flex items-center justify-between pt-2">
              <h4 class="text-[16px] font-extrabold main-text">${tr('Revision PDFs & Mind Maps','रिवीज़न PDF व माइंड मैप')}</h4>
              <div class="soft-well rounded-full p-0.5 flex items-center text-[11px]">
                <button onclick="notesFilter='all';renderTab();" class="px-2.5 py-1 rounded-full cursor-pointer ${notesFilter==='all'?'soft-raised font-extrabold main-text':'muted-text font-semibold'}">${tr('All','सभी')}</button>
                <button onclick="notesFilter='saved';renderTab();" class="px-2.5 py-1 rounded-full cursor-pointer ${notesFilter==='saved'?'soft-raised font-extrabold main-text':'muted-text font-semibold'}">${tr('Saved','सेव्ड')}</button>
              </div>
            </div>
            ${noteList(NOTES.filter(n => notesFilter === 'all' || n.saved)) || `<div class="soft-card rounded-[22px] p-5 text-center text-[12.5px] muted-text">${tr('No saved PDFs yet — tap bookmark on any sheet!','अभी कोई सेव्ड PDF नहीं है')}</div>`}
          ` : `
            <div class="grid grid-cols-2 gap-2.5">
              <button onclick="openAskDoubt()" class="soft-raised soft-tap rounded-[22px] p-3.5 text-left cursor-pointer">
                <div class="text-[13px] font-extrabold main-text">+ Ask Faculty</div>
                <div class="text-[11px] muted-text mt-0.5">Verified in ~15 min</div>
              </button>
              <button onclick="openAiDoubtSolver()" class="soft-raised soft-tap rounded-[22px] p-3.5 text-left cursor-pointer" style="border:1.5px solid var(--accent-soft)">
                <div class="text-[13px] font-extrabold accent-text">✦ Ask OneAI</div>
                <div class="text-[11px] muted-text mt-0.5">Step-by-step formula</div>
              </button>
            </div>
            ${DOUBTS.map((d,index)=>`<div class="soft-card rounded-[26px] p-4 space-y-2.5">
              <div class="flex items-center gap-2.5">
                <span class="soft-well w-8 h-8 rounded-full flex items-center justify-center text-[10.5px] font-extrabold main-text">${escapeText(d.init)}</span>
                <div class="flex-1"><div class="text-[12.5px] font-bold main-text">${escapeText(d.author)}</div><div class="text-[11px] muted-text">${escapeText(d.subj)} · ${d.time}</div></div>
              </div>
              <p class="text-[13.5px] font-bold main-text leading-snug">${escapeText(d.q)}</p>
              <div class="soft-well rounded-[18px] p-3"><div class="text-[11px] font-extrabold accent-text mb-0.5">${d.by}</div><div class="text-[12.5px] sub-text leading-relaxed">${escapeText(d.ans)}</div></div>
              <button onclick="const x=DOUBTS[${index}];x.voted=!x.voted;x.votes+=x.voted?1:-1;renderTab();" class="px-3 py-1.5 rounded-full text-[11.5px] font-bold flex items-center gap-1.5 cursor-pointer ${d.voted?'soft-well accent-text':'soft-raised sub-text'}">${ICONS.thumb(13)} ${d.votes} helpful</button>
            </div>`).join('')}
          `}
        </div>`;
      }

      else if (activeTab === 'profile') {
        const kickerEl = document.getElementById('screen-kicker');
        const actionsEl = document.getElementById('screen-actions');
        if (kickerEl) kickerEl.textContent = tr('ACCOUNT & SETTINGS','खाता और सेटिंग्स');
        if (actionsEl) actionsEl.innerHTML = `<button type="button" class="gm-rect-btn" onclick="resetOnboarding()">${tr('Switch cohort','कोहोर्ट बदलें')}</button>`;
        title.textContent = 'Profile';
        sub.textContent = 'Progress, history & preferences';
        const initials = userName.split(/\s+/).map(s=>s[0]||'').join('').slice(0,2).toUpperCase() || 'AS';
        body.innerHTML = `<div class="fade-up space-y-4">
          <div class="soft-card rounded-[34px] p-6 flex flex-col items-center text-center">
            <div class="relative w-[96px] h-[96px] flex items-center justify-center mb-3">
              <div class="soft-well absolute inset-0 rounded-full"></div>
              <div class="soft-raised w-[68px] h-[68px] rounded-full flex items-center justify-center text-[21px] font-extrabold accent-text relative z-10">${escapeText(initials)}</div>
            </div>
            <h3 class="text-[21px] font-extrabold main-text">${escapeText(userName)}</h3>
            <p class="text-[12.5px] sub-text">${escapeText(userEmail.endsWith('@phone.paperone.local') ? student.user?.phone || 'Phone account' : userEmail)||"Guest profile"}${student.progress?.phone && !userEmail.endsWith('@phone.paperone.local') ? ' · ' + escapeText(student.progress.phone) : ''}</p>
            <div class="flex flex-wrap justify-center gap-2 mt-4">
              ${student.user
                ? `<button class="gm-rect-btn" onclick="openEditProfileModal()">${tr('Edit profile','प्रोफ़ाइल बदलें')}</button><button class="gm-rect-btn" onclick="student.sync()"><span id="student-status">${student.status}</span> ↻</button>`
                : `<button class="gm-brief-cta" style="width:auto;padding:0 22px;min-height:40px" onclick="editProfile()">${tr('Sign in to sync progress','प्रगति सेव करने हेतु लॉगिन करें')}</button>`}
            </div>
          </div>
          ${student.user?student.report():`<section class="soft-card rounded-[26px] p-5 space-y-3"><h3 class="font-bold">Guest results</h3>${Object.values(attempts).map(a=>`<p>${escapeText(a.test.title)} · ${a.score}/${a.total}</p>`).join('')||'<p class="sub-text text-sm">Sign in before starting a test to save results across devices.</p>'}</section>`}

          <!-- Dedicated App Settings Section -->
          <div class="soft-card rounded-[28px] p-4 space-y-2">
            <div class="flex justify-between items-center px-1 mb-1">
              <h4 class="text-[15.5px] font-extrabold main-text">${tr('App Settings','ऐप सेटिंग्स')}</h4>
              <span class="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold accent-text" style="background:var(--accent-soft)">v2.0</span>
            </div>

            <!-- Appearance (Auto / Light / Dark with circular reveal animation) -->
            <div class="py-2.5 px-1 border-b divider-line space-y-2.5">
              <div class="flex items-center justify-between">
                <span class="flex items-center gap-3"><span class="soft-well w-9 h-9 rounded-full flex items-center justify-center">${isDark?ICONS.moon(15):ICONS.sun(15)}</span><span class="text-left"><span class="block text-[13.5px] font-bold main-text">${tr('Appearance','थीम / रंग')}</span><span class="block text-[11.5px] muted-text">${themeMode==='system'?tr('Matching device theme','सिस्टम थीम के अनुसार'):(isDark?tr('Deep Charcoal Dark','डार्क मोड'):tr('Warm Stone Light','लाइट मोड'))}</span></span></span>
              </div>
              <div class="soft-well h-[38px] rounded-full p-1 flex items-center">
                ${[['system',tr('Auto','ऑटो')],['light',tr('Light','लाइट')],['dark',tr('Dark','डार्क')]].map(([m,lbl])=>`<button onclick="setThemeMode('${m}', event)" class="flex-1 h-full rounded-full text-[11.5px] cursor-pointer transition-all ${themeMode===m?'soft-raised font-extrabold main-text':'muted-text font-semibold'}">${lbl}</button>`).join('')}
              </div>
            </div>

            <!-- Language (EN / HI with animated lang-swap) -->
            <div class="py-2.5 px-1 border-b divider-line flex items-center justify-between gap-2">
              <span class="flex items-center gap-3"><span class="soft-well w-9 h-9 rounded-full flex items-center justify-center text-[11px] font-extrabold accent-text">${isHindi?'हिं':'EN'}</span><span class="text-left"><span class="block text-[13.5px] font-bold main-text">${tr('Language','भाषा')}</span><span class="block text-[11.5px] muted-text">${isHindi?'हिन्दी सक्रिय':'English active'}</span></span></span>
              <div class="soft-well h-[34px] rounded-full p-0.5 flex items-center text-[11px]">
                <button onclick="if(isHindi) toggleLanguage();" class="px-3 h-full rounded-full cursor-pointer ${!isHindi?'soft-raised font-extrabold main-text':'muted-text font-semibold'}">EN</button>
                <button onclick="if(!isHindi) toggleLanguage();" class="px-3 h-full rounded-full cursor-pointer ${isHindi?'soft-raised font-extrabold main-text':'muted-text font-semibold'}">हिं</button>
              </div>
            </div>

            <!-- PaperOne Pass / Plan -->
            <button onclick="openPassProModal(null)" class="w-full flex items-center justify-between py-2.5 px-1 border-b divider-line cursor-pointer">
              <span class="flex items-center gap-3"><span class="soft-well w-9 h-9 rounded-full flex items-center justify-center text-[11px] font-extrabold main-text">${studentPlan==='max'?'MAX':studentPlan==='pro'?'PRO':'01'}</span><span class="text-left"><span class="block text-[13.5px] font-bold main-text">${tr('PaperOne Pass','पेपरवन पास')}</span><span class="block text-[11.5px] muted-text">${studentPlan==='max'?'Pass Pro Max · OneAI Unlimited':studentPlan==='pro'?'Pass Pro · 50 OneAI/day':(student.pass?.pendingRequest?tr('Request pending','अनुरोध लंबित')+' · '+student.pass.pendingRequest.refCode:tr('Free · 5 OneAI/day · Tap to upgrade','Free · अपग्रेड करने हेतु टैप करें'))}</span></span></span>
              ${ICONS.chevR(16,'var(--muted)')}
            </button>

            <!-- Target Cohort -->
            <button onclick="openExamModal()" class="w-full flex items-center justify-between py-2.5 px-1 border-b divider-line cursor-pointer">
              <span class="flex items-center gap-3"><span class="po-exam-icon-box" style="width:36px;height:36px">${examIcon(selectedExam, 16)}</span><span class="text-left"><span class="block text-[13.5px] font-bold main-text">${tr('Target Cohort','लक्ष्य कोहोर्ट')}</span><span class="block text-[11.5px] muted-text">${escapeText((EXAMS.find(e=>e.id===selectedExam)||EXAMS[0]).name)} · ${tr('Tap to switch','बदलने के लिए टैप करें')}</span></span></span>
              ${ICONS.chevR(16,'var(--muted)')}
            </button>

            <!-- OneAI Floating Assistant toggle -->
            <div class="py-2.5 px-1 border-b divider-line flex items-center justify-between gap-2">
              <span class="flex items-center gap-3"><span class="soft-well w-9 h-9 flex items-center justify-center"><img src="/oneai.png" width="18" height="18" alt="" /></span><span class="text-left"><span class="block text-[13.5px] font-bold main-text">${tr('OneAI Assistant','OneAI सहायक')}</span><span class="block text-[11.5px] muted-text">${oneAiEnabled?tr('Floating AI button shown','फ्लोटिंग AI बटन चालू'):tr('Floating AI button hidden','फ्लोटिंग AI बटन बंद')}</span></span></span>
              <button onclick="setOneAiEnabled(!oneAiEnabled)" class="soft-switch ${oneAiEnabled?'on':''}" aria-label="Toggle OneAI assistant"><span class="knob"></span></button>
            </div>

            <!-- Haptic Feedback toggle -->
            <div class="py-2.5 px-1 border-b divider-line flex items-center justify-between gap-2">
              <span class="flex items-center gap-3"><span class="soft-well w-9 h-9 rounded-full flex items-center justify-center">${ICONS.zap(15,'var(--accent)')}</span><span class="text-left"><span class="block text-[13.5px] font-bold main-text">${tr('Haptic Feedback','हैप्टिक वाइब्रेशन')}</span><span class="block text-[11.5px] muted-text">${hapticsEnabled?tr('Tactile tap vibration ON','टैप पर हल्का वाइब्रेशन चालू'):tr('Vibration OFF','वाइब्रेशन बंद')}</span></span></span>
              <button onclick="hapticsEnabled=!hapticsEnabled;safeSet('softprep_haptics',hapticsEnabled?'1':'0');if(hapticsEnabled)haptic('medium');toast(hapticsEnabled?'Haptics ON':'Haptics OFF');renderTab();" class="soft-switch ${hapticsEnabled?'on':''}" aria-label="Toggle haptics"><span class="knob"></span></button>
            </div>

            <!-- Study Reminders toggle -->
            <div class="py-2.5 px-1 border-b divider-line flex items-center justify-between gap-2">
              <span class="flex items-center gap-3"><span class="soft-well w-9 h-9 rounded-full flex items-center justify-center">${ICONS.timer(15,'var(--accent)')}</span><span class="text-left"><span class="block text-[13.5px] font-bold main-text">${tr('Study Reminders','पढ़ाई रिमाइंडर')}</span><span class="block text-[11.5px] muted-text">${remindersEnabled?tr('Daily 7 PM live class alert','रोज़ शाम 7 बजे अलर्ट'):tr('Reminders paused','अलर्ट बंद')}</span></span></span>
              <button onclick="haptic('select');remindersEnabled=!remindersEnabled;safeSet('softprep_reminders',remindersEnabled?'1':'0');toast(remindersEnabled?'Reminders ON':'Reminders OFF');renderTab();" class="soft-switch ${remindersEnabled?'on':''}" aria-label="Toggle reminders"><span class="knob"></span></button>
            </div>

            <!-- Reports & Notes -->
            <button onclick="haptic('select');setTab('tests')" class="w-full flex items-center justify-between py-2.5 px-1 border-b divider-line cursor-pointer">
              <span class="flex items-center gap-3"><span class="soft-well w-9 h-9 rounded-full flex items-center justify-center">${ICONS.clipboard(16,'var(--accent)')}</span><span class="text-left"><span class="block text-[13.5px] font-bold main-text">${tr('All Test Reports','सभी टेस्ट रिपोर्ट')}</span><span class="block text-[11.5px] muted-text">${Object.keys(attempts).length} ${tr('completed · View analysis','पूर्ण · विश्लेषण देखें')}</span></span></span>
              ${ICONS.chevR(16,'var(--muted)')}
            </button>
            <button onclick="haptic('select');practiceTab='cards';setTab('practice')" class="w-full flex items-center justify-between py-2.5 px-1 border-b divider-line cursor-pointer">
              <span class="flex items-center gap-3"><span class="soft-well w-9 h-9 rounded-full flex items-center justify-center">${ICONS.bookmark(15,'var(--accent)',false)}</span><span class="text-left"><span class="block text-[13.5px] font-bold main-text">${tr('Saved PDF Notes','सेव्ड PDF नोट्स')}</span><span class="block text-[11.5px] muted-text">${NOTES.filter(n=>n.saved).length} ${tr('offline sheets saved','शीट सेव्ड')}</span></span></span>
              ${ICONS.chevR(16,'var(--muted)')}
            </button>

            <!-- Re-open 1st-time Cohort Onboarding -->
            <button onclick="resetOnboarding()" class="w-full flex items-center justify-between py-2.5 px-1 cursor-pointer">
              <span class="flex items-center gap-3"><span class="soft-well w-9 h-9 rounded-full flex items-center justify-center">${ICONS.flag(15,'var(--accent)')}</span><span class="text-left"><span class="block text-[13.5px] font-bold main-text">${tr('Replay Cohort Setup','कोहोर्ट सेटअप फिर देखें')}</span><span class="block text-[11.5px] muted-text">${tr('Preview first-time install picker','पहली बार वाला कोहोर्ट स्क्रीन')}</span></span></span>
              ${ICONS.chevR(16,'var(--muted)')}
            </button>
          </div>

          ${student.user?.authProvider === 'password' ? `<button class="gm-rect-btn w-full" onclick="student.backupCode()">${tr('Create backup code','बैकअप कोड बनाएं')}</button>` : ''}
          ${student.user ? `<button class="gm-rect-btn w-full" onclick="student.logoutOthers()">${tr('Sign out other devices','बाकी डिवाइस से साइन आउट करें')}</button>` : ''}
          <button ${student.user?'':'hidden'} onclick="signOut()" class="soft-raised soft-tap w-full py-3.5 rounded-full text-[13.5px] font-extrabold accent-text flex items-center justify-center gap-2 cursor-pointer">${ICONS.logout(17,'var(--accent)')} ${tr('Sign out to Login Screen','लॉगिन स्क्रीन पर लौटें')}</button>
        </div>`;
      }
      arrangeStudentPage(body,title,activeTab);
    }

    // Optional live sync when served from Bun + Hono backend (/api/bootstrap)
    function applyTaxonomy(rows){
      if(!Array.isArray(rows)||!rows.length)return;
      const groups=rows.filter(r=>/^[a-z0-9_-]{1,40}$/.test(r.id)).map(r=>({...r,sub:r.subtitle}));
      if(!groups.length)return;
      EXAMS.splice(0,EXAMS.length,...groups);
      for(const group of groups)EXAM_DAYS[group.id]=group.daysLeft;
      if(!groups.some(g=>g.id===selectedExam))selectedExam=groups[0].id;
      document.getElementById('exam-pill-label').textContent=EXAMS.find(e=>e.id===selectedExam).short;
    }
    async function hydrateFromApi() {
      try {
        if (!/^https?:/.test(window.location.protocol)) return;
        const r = await fetch('/api/bootstrap', { cache: 'no-store',signal:AbortSignal.timeout(7500) });
        if (!r.ok) return;
        const data = await r.json();
        if(activeTest||preTest||activeResult||playerState)return;
        if(typeof data.announcement==='string'){
          liveAnnouncement=data.announcement;
          safeSet('softprep_announcement',liveAnnouncement);
        }
        applyTaxonomy(data.taxonomy);
        safeSet('paperone.web.config',JSON.stringify({taxonomy:data.taxonomy,presentation:data.presentation}));
        if(data.policy)safeSet('softprep_proctor_policy',JSON.stringify(data.policy));
        if (data.policy) proctorPolicy = { ...proctorPolicy, ...data.policy };
        if (Array.isArray(data.tests)) {

          for(let i=ALL_TESTS.length-1;i>=0;i--){
            if(syncedIds.has(ALL_TESTS[i].id))ALL_TESTS.splice(i,1);
          }
          // Removing a published replacement restores the original bundled paper.
          for(const seed of window.paperCatalog.papers){
            if(!ALL_TESTS.some(t=>t.id===seed.id)) ALL_TESTS.push(seed);
          }
          syncedIds.clear();
          catalogSynced=true;
          safeSet('softprep_published_tests',JSON.stringify(data.tests));
          data.tests.slice().reverse().forEach(t => {
            addPublishedTest(t);
          });
        }
        applyStudentLayout(data.presentation);
        syncDoubts();
        const appView = document.getElementById('app-view');
        if (appView && !appView.classList.contains('hidden')) renderTab();
        return true;
      } catch {return false;}
    }

    // Keep the study view usable after a rendering failure.
    window.addEventListener('error', () => {
      const box = document.getElementById('tab-content');
      if (box && !box.innerHTML.trim()) {
        box.innerHTML = `<div class="soft-card rounded-[24px] p-5 text-center space-y-2"><div class="text-[14px] font-extrabold accent-text">Recovering View...</div><button onclick="renderNav('home');setTab('home');" class="soft-raised px-4 py-2 rounded-full text-[12px] font-bold main-text cursor-pointer">Reload Home</button></div>`;
      }
    });
    const _rawRenderTab = renderTab;
    renderTab = function () {
      try { _rawRenderTab(); renderLessonPlan(); } catch (err) {
        const box = document.getElementById('tab-content');
        if (box) box.innerHTML = `<div class="soft-card rounded-[24px] p-5 text-center space-y-2"><div class="text-[14px] font-extrabold accent-text">Couldn't render screen</div><div class="text-[11.5px] muted-text">${err && err.message ? err.message : 'Unexpected error'}</div><button onclick="activeTab='home';renderNav('home');_rawRenderTab();" class="soft-raised px-4 py-2 rounded-full text-[12px] font-bold main-text cursor-pointer">Back to Home</button></div>`;
      }
    };
    const _exInit = EXAMS.find(e => e.id === selectedExam) || EXAMS[0];
    const _pillEl = document.getElementById('exam-pill-label');
    if (_pillEl) _pillEl.textContent = _exInit.short;
    const _langBtn = document.getElementById('lang-toggle-btn');
    if (_langBtn) _langBtn.textContent = isHindi ? 'हिं' : 'EN';
    window.addEventListener('focus',()=>{
      if(!activeTest&&!preTest&&!playerState&&!activeResult&&!document.querySelector('#modal-backdrop:not(.hidden)')&&!document.querySelector('.paper-reader[open]'))hydrateFromApi();
    });
    async function startStudy(){
      syncFromAdminPortal();
      try{
        const cached=JSON.parse(safeGet('paperone.web.config','{}'));
        applyTaxonomy(cached.taxonomy);
        applyStudentLayout(cached.presentation);
      }catch{}
      const [online]=await Promise.all([hydrateFromApi(),student.restore()]);
      student.apply();
      if(student.user)savedMock=loadSavedMock();
      if((lease.email&&lease.email!==profileEmail())||(purchaseSession&&purchaseSession.email!==profileEmail()))clearStudyAccess();
      const params=new URLSearchParams(location.search);
      const tab=params.get('tab')||location.pathname.split('/')[2]||'home';
      if (requiresAccount(tab)||(!student.user&&params.get('cohort')==='1')) return requestAccount();
      if (tab==='account' && (!student.user || params.has('preview')&&parent!==window)) {
        document.getElementById('study-loading').classList.add('hidden');
        document.getElementById('app-view').classList.remove('hidden');
        student.renderAuth(params.get('mode')==='register');
        return;
      }
      // A deep link can open another exam without changing the student's chosen cohort.
      const profileExam=student.user ? student.progress.exam||safeGet('softprep_cohort','') : '';
      const target=(tab==='home'||tab==='profile'||tab==='account' ? profileExam : params.get('exam')||profileExam)||'jee';
      mistakeBook=loadMistakes();
      const chosen=EXAMS.find(e=>e.id===target)||EXAMS[0];
      chooseCohort(chosen.id,false);
      hasChosenCohort=true;
      safeSet('softprep_cohort_done','1');
      if (student.user) {
        try {
          const rawPending = sessionStorage.getItem('paperone_pending_result');
          if (rawPending) {
            const pending = JSON.parse(rawPending);
            sessionStorage.removeItem('paperone_pending_result');
            const original = ALL_TESTS.find(t => t.id === pending?.testId);
            const order=pending?.order;
            const pendingTest=!order?original:original && Array.isArray(order) &&
              order.length===original.qs.length && new Set(order).size===order.length &&
              order.every(i=>Number.isInteger(i)&&i>=0&&i<order.length)
              ? {...original,order,qs:order.map(i=>original.qs[i])} : null;
            if (pendingTest && pending?.res) {
              attempts[pendingTest.id] = { ...pending.res, test: pendingTest };
              student.record(pendingTest, pending.res);
              document.getElementById('study-loading').classList.add('hidden');
              document.getElementById('app-view').classList.remove('hidden');
              activeTab = 'tests';
              activeTest = null;
              activeResult = { test: pendingTest, ...pending.res, locked: false };
              window._resTab = 'result'; window._resPage = 0; resultFilter = 'all'; resultSubject = 'All';
              renderTab();
              syncNotifications();
              student.refreshPass?.();
              refreshPdfs();
              return;
            }
          }
        } catch {}
      }
      if(tab==='library'){
        document.getElementById('study-loading').classList.add('hidden');
        document.getElementById('app-view').classList.remove('hidden');
        setTab('library',false);
        const pdf=params.get('pdf');
        if(pdf){
          await refreshPdfs();
          if(NOTES.some(note=>note.id===pdf))await readPaper(pdf);
          else toast(tr('PDF unavailable. Check your batch access.','PDF उपलब्ध नहीं है। अपना बैच एक्सेस जाँचें।'));
        }
        return;
      }
      const needsCohort = params.get('cohort')==='1' || (student.user && !student.progress.exam && !params.has('exam') && !params.has('test') && !params.has('batch'));
      if (needsCohort) {
        document.getElementById('study-loading').classList.add('hidden');
        document.getElementById('app-view').classList.add('hidden');
        document.getElementById('cohort-view').classList.remove('hidden');
        renderCohortView();
        syncThemeIcons();
        refreshPdfs();
        return;
      }
      document.getElementById('study-loading').classList.add('hidden');
      document.getElementById('app-view').classList.remove('hidden');
      const paper=listedPapers().find(t=>t.id===params.get('test')&&t.exam===selectedExam);
      const course=BATCHES.find(b=>b.id===params.get('batch')&&b.exam===selectedExam&&listedBatch(b));
      if(paper){
        briefingOrigin='tests';
        openTestBriefing(paper.id);
      }else if(course){
        setTab('batches');
        openStudyTools(course.id,'lectures');
      }else{
        if(tab==='doubts') practiceTab='doubts';
        const targetTab=['doubts','oneai'].includes(tab)?'practice':studyTabs.includes(tab)?tab:'home';
        setTab(targetTab,false);
        if(tab==='oneai')openAiDoubtSolver();
        else if(params.has('test')||params.has('batch'))toast('This item is no longer listed.');
      }
      syncNotifications();
      student.refreshPass?.();
      if(!online)toast('Offline · Showing available study content');
      refreshPdfs();
    }
    if('serviceWorker' in navigator)navigator.serviceWorker.register('/reader-sw.js').catch(()=>{});
    document.addEventListener('click',e=>{
      if (e.target.closest?.('dialog')) return;
      const scan=e.target.closest?.('[data-scan]');
      if (!scan && !e.target.matches?.('img[alt="Question diagram"],img[alt="Solution diagram"],img[alt^="Option "]')) return;
      const dialog=document.createElement('dialog');
      dialog.style.cssText='width:95vw;max-width:1300px;max-height:92dvh;background:var(--bg);color:var(--text);border-radius:20px;padding:16px;margin:auto';
      dialog.innerHTML='<div class="flex items-center justify-between mb-3"><button class="p-3" aria-label="Zoom out">−</button><strong>100%</strong><button class="p-3" aria-label="Zoom in">+</button><button class="p-3" aria-label="Close image">✕</button></div><section style="overflow:auto;max-height:70dvh"></section>';
      const img=document.createElement('img');
      img.src=scan ? scan.dataset.scan : e.target.src;
      img.alt=scan?.getAttribute('aria-label')||e.target.alt;
      img.style.cssText='width:100%;max-height:none;max-width:none;height:auto';
      dialog.querySelector('section').append(img);
      let zoom=1;
      dialog.querySelectorAll('button').forEach((button,i)=>button.onclick=()=>{
        if(i===2)return dialog.close();
        zoom=Math.min(4,Math.max(1,zoom + (i ? 0.5 : -0.5)));
        img.style.width=zoom*100+'%';dialog.querySelector('strong').textContent=zoom*100+'%';
      });
      dialog.onclose=()=>dialog.remove();
      document.body.append(dialog);dialog.showModal();
    });
    let oneAiEnabled = safeGet('softprep_oneai_enabled', '1') !== '0';
    function applyOneAiPref() {
      document.body.classList.toggle('oneai-hidden', !oneAiEnabled);
    }
    function setOneAiEnabled(on) {
      haptic('select');
      oneAiEnabled = !!on;
      safeSet('softprep_oneai_enabled', oneAiEnabled ? '1' : '0');
      applyOneAiPref();
      toast(oneAiEnabled ? tr('OneAI button enabled','OneAI बटन चालू') : tr('OneAI button hidden','OneAI बटन बंद'));
      renderTab();
    }
    applyTheme();
    applyOneAiPref();
    startStudy();
