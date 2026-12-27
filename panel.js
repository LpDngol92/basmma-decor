
const firebaseConfig = {
  apiKey: "AIzaSyC0hGvWzpb0UxA_RrYn-0PQKyaATXavEGY",
  authDomain: "mydecor-b29bd.firebaseapp.com",
  databaseURL: "https://mydecor-b29bd-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "mydecor-b29bd",
  storageBucket: "mydecor-b29bd.firebasestorage.app",
  messagingSenderId: "302609299720",
  appId: "1:302609299720:web:e086b600c3ee824acd54bd"
};
firebase.initializeApp(firebaseConfig);
const db = firebase.database();
const auth = firebase.auth();
const DB_PATH = 'site_v28';

let currentData = {};
let openState = { nesteds: new Set() };
const PAGE_NAMES = { home:'الرئيسية', store:'المتجر', works:'أعمالنا', catalogs:'الكتالوجات', contact:'اتصل بنا' };

function escA(v){ return String(v===undefined||v===null?'':v).replace(/"/g,'&quot;').replace(/</g,'&lt;'); }
function val(k, d){ const v = currentData[k]; return (v===undefined||v===null||v==='') ? (d||'') : v; }
function numOrStr(v){
  v = String(v===undefined||v===null?'':v).trim();
  if(v==='') return '';
  if(/^[0-9]+(\.[0-9]+)?$/.test(v)) return parseFloat(v);
  return v;
}
let toastTimer=null;
function showToast(msg, isError){
  const t = document.getElementById('toastMsg');
  t.innerText = msg;
  t.className = 'toast show ' + (isError?'err':'ok');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>{ t.className='toast'; }, 2800);
}
function flashBar(){
  const b = document.getElementById('refreshBar');
  b.classList.add('show');
  setTimeout(()=>b.classList.remove('show'), 900);
}
function openLightbox(url){ if(!url) return; document.getElementById('lightboxImg').src=url; document.getElementById('lightbox').style.display='flex'; }

/* ================= IDENTITY MODEL — كل نصوص الموقع ================= */
const IDENTITY_GROUPS = [
{ title:'الهوية والتواصل', icon:'fas fa-id-card', fields:[
  {k:'site_name', p:'اسم الموقع', d:'بصمه غير'},
  {k:'site_subtitle', p:'الوصف الفرعي (تحت الاسم)', d:'ATELIER LUXE • JEDDAH', dir:'ltr'},
  {k:'site_logo_url', p:'رابط شعار الموقع (اختياري)', d:'', dir:'ltr'},
  {k:'phone_display', p:'رقم الهاتف المعروض', d:'0541780995', dir:'ltr'},
  {k:'whatsapp_num', p:'رقم الواتساب (دولي)', d:'966541780995', dir:'ltr'},
  {k:'topbar_badge_text', p:'شارة الشريط العلوي', d:'ديكور خشب - تنفيذ فاخر'},
  {k:'topbar_location_text', p:'نص الموقع الجغرافي', d:'جدة - المملكة العربية السعودية'},
  {k:'location_url', p:'رابط المتجر على خرائط جوجل', d:'', dir:'ltr', wide:true},
  {k:'about_text', p:'نبذة المتجر (تظهر في التذييل)', d:'استوديو تصميم وتنفيذ ديكورات معارض ومحلات تجارية بجدة — خشب، دواليب، أرفف، كاونترات، مكتبات تلفزيون بتشطيب فاخر.', type:'area', wide:true},
  {k:'footer_text', p:'نص حقوق النشر (التذييل)', d:'© 2025 بصمه غير - جميع الحقوق محفوظة', wide:true},
]},
{ title:'الواجهة الرئيسية (هيرو)', icon:'fas fa-bolt', fields:[
  {k:'hero_badge', p:'شارة الهيرو', d:'متاحون الآن • رد فوري على واتساب', wide:true},
  {k:'hero_title1', p:'العنوان — كلمة 1', d:'نصنع'},
  {k:'hero_title_highlight', p:'العنوان — الكلمة المذهّبة', d:'بصمة'},
  {k:'hero_title2', p:'العنوان — كلمة 2', d:'لا تُنسى'},
  {k:'hero_title_suffix', p:'العنوان — التكملة', d:'لمساحتك التجارية'},
  {k:'hero_desc', p:'وصف الهيرو', d:'ديكورات خشب فاخرة، دواليب عرض، أرفف، كاونترات استقبال ومكتبات تلفزيون — تصميم وتنفيذ بإتقان يليق بعلامتك.', type:'area', wide:true},
  {k:'hero_btn1_text', p:'زر 1 — النص', d:'تسوق الآن'},
  {k:'hero_btn1_page', p:'زر 1 — الوجهة', type:'page'},
  {k:'hero_btn2_text', p:'زر 2 — النص', d:'شاهد أعمالنا'},
  {k:'hero_btn2_page', p:'زر 2 — الوجهة', type:'page'},
  {k:'hero_btn3_text', p:'زر 3 — النص', d:'الكتالوجات'},
  {k:'hero_btn3_page', p:'زر 3 — الوجهة', type:'page'},
  {k:'hero_stat1_value', p:'إحصائية 1 — القيمة', d:'+500'},
  {k:'hero_stat1_label', p:'إحصائية 1 — الوصف', d:'مشروع منجز'},
  {k:'hero_stat1_icon', p:'إحصائية 1 — أيقونة', d:'fas fa-award', dir:'ltr'},
  {k:'hero_stat2_value', p:'إحصائية 2 — القيمة (تقييم)', d:'4.9'},
  {k:'hero_stat2_label', p:'إحصائية 2 — الوصف', d:'رضا العملاء'},
  {k:'hero_stat2_icon', p:'إحصائية 2 — أيقونة', d:'fas fa-star', dir:'ltr'},
  {k:'hero_stat3_value', p:'إحصائية 3 — القيمة', d:'24h'},
  {k:'hero_stat3_label', p:'إحصائية 3 — الوصف', d:'رد سريع'},
  {k:'hero_stat3_icon', p:'إحصائية 3 — أيقونة', d:'fas fa-clock', dir:'ltr'},
  {k:'google_rating', p:'تقييم قوقل (مثل 4.9)', d:'', dir:'ltr'},
  {k:'google_count', p:'عدد تقييمات قوقل', d:'', dir:'ltr'},
  {k:'google_url', p:'رابط مراجعات قوقل', d:'', dir:'ltr', wide:true},
]},
{ title:'الصفحة الرئيسية v4 (فصول + شريط حركة)', icon:'fas fa-bookmark', fields:[
  {k:'marquee_text', p:'نص الشريط المتحرك (افصل بعلاقة ✦)', d:'بصمة غير ✦ ديكور معارض ✦ محلات تجارية ✦ خشب فاخر ✦ تنفيذ احترافي ✦ جدة', wide:true},
  {k:'hero_scroll_text', p:'نص مؤشر التمرير بالهيرو', d:'مرر للأسفل'},
  {k:'hero_photo_text', p:'زر صورة الهيرو (أسفل اليسار)', d:'من أحدث أعمالنا — اضغط للاستعراض', wide:true},
  {k:'home_about_title', p:'بطاقة من نحن — العنوان', d:'من نحن'},
  {k:'home_about_sub', p:'بطاقة من نحن — سطر فرعي (اختياري)', d:''},
  {k:'home_ch1_more', p:'الفصل 01 — رابط المزيد', d:'كل المنتجات'},
  {k:'home_ch2_more', p:'الفصل 02 — رابط المزيد', d:'عرض المتجر'},
  {k:'home_ch3_more', p:'الفصل 03 — رابط المزيد', d:'كل الألبومات'},
  {k:'home_ch1_title', p:'الفصل 01 — العنوان (الأقسام)', d:'تسوّق حسب القسم'},
  {k:'home_ch1_sub', p:'الفصل 01 — الوصف', d:'اختر قسمك — رفرف الصور تستكشف لك التشكيلة', wide:true},
  {k:'home_ch2_title', p:'الفصل 02 — العنوان (وصل حديثاً)', d:'وصل حديثاً'},
  {k:'home_ch2_sub', p:'الفصل 02 — الوصف', d:'أحدث ما أضفناه للمعرض — اسحب يميناً للتنقل', wide:true},
  {k:'home_ch3_title', p:'الفصل 03 — العنوان (الأعمال)', d:'من معرض أعمالنا'},
  {k:'home_ch3_sub', p:'الفصل 03 — الوصف', d:'لقطات من مشاريع منفذة — كل بطاقة تفتح ألبوم كاملاً', wide:true},
  {k:'home_ch4_title', p:'الفصل 04 — العنوان (لماذا نحن)', d:'لماذا بصمة غير؟'},
  {k:'home_ch4_sub', p:'الفصل 04 — الوصف', d:'أربع التزامات نوقعها معك قبل أن نبدأ', wide:true},
  {k:'quote_label', p:'الاقتباس — الترويسة الصغيرة', d:'نبذتنا'},
  {k:'quote_text', p:'نص الاقتباس الكبير (اتركه فارغ = نبذة المتجر)', d:'', type:'area', wide:true},
  {k:'home_cta_title', p:'شريط الدعوة — العنوان', d:'جاهز نبدأ مشروعك؟', wide:true},
  {k:'home_cta_sub', p:'شريط الدعوة — الوصف', d:'استشارة مجانية، تصميم مبدئي، وعرض سعر يوصلك خلال 24 ساعة', type:'area', wide:true},
  {k:'home_cta_btn', p:'شريط الدعوة — نص الزر', d:'ابدأ عبر واتساب'},
]},
{ title:'شريط المميزات (4 بطاقات)', icon:'fas fa-layer-group', fields:[
  {k:'feature1_icon', p:'مميز 1 — أيقونة', d:'fas fa-pencil-ruler', dir:'ltr'},
  {k:'feature1_title', p:'مميز 1 — العنوان', d:'تصميم 3D مجاني'},
  {k:'feature1_desc', p:'مميز 1 — الوصف', d:'معاينة واقعية قبل التنفيذ'},
  {k:'feature2_icon', p:'مميز 2 — أيقونة', d:'fas fa-hammer', dir:'ltr'},
  {k:'feature2_title', p:'مميز 2 — العنوان', d:'تنفيذ متقن'},
  {k:'feature2_desc', p:'مميز 2 — الوصف', d:'نجارون محترفون بدقة مليمترية'},
  {k:'feature3_icon', p:'مميز 3 — أيقونة', d:'fas fa-truck', dir:'ltr'},
  {k:'feature3_title', p:'مميز 3 — العنوان', d:'نخدمكم في جميع مناطق المملكة'},
  {k:'feature3_desc', p:'مميز 3 — الوصف', d:'توصيل وتركيب احترافي'},
  {k:'feature4_icon', p:'مميز 4 — أيقونة', d:'fas fa-shield-alt', dir:'ltr'},
  {k:'feature4_title', p:'مميز 4 — العنوان', d:'ضمان سنة'},
  {k:'feature4_desc', p:'مميز 4 — الوصف', d:'صيانة ومتابعة ما بعد التسليم'},
]},
{ title:'عناوين ونصوص الصفحات', icon:'fas fa-file-lines', fields:[
  {k:'store_eyebrow', p:'متجر — الترويسة الصغيرة', d:'المتجر'},
  {k:'store_title', p:'متجر — العنوان', d:'جميع المنتجات'},
  {k:'store_sub', p:'متجر — الوصف', d:'صورة + وصف + سعر لكل منتج — اضغط على أي منتج لعرض التفاصيل أو اطلبه مباشرة عبر واتساب', type:'area', wide:true},
  {k:'works_eyebrow', p:'أعمالنا — الترويسة', d:'معرض الأعمال'},
  {k:'works_title', p:'أعمالنا — العنوان', d:'أعمالنا'},
  {k:'works_sub', p:'أعمالنا — الوصف', d:'ألبومات مصنفة — كل ألبوم يضم صور المشروع كاملة مع التقييمات وعدد المشاهدات', type:'area', wide:true},
  {k:'catalogs_eyebrow', p:'كتالوجات — الترويسة', d:'كتالوجات'},
  {k:'catalogs_title', p:'كتالوجات — العنوان', d:'الكتالوجات'},
  {k:'catalogs_sub', p:'كتالوجات — الوصف', d:'تصفح كتالوجاتنا التفاعلية — أفكار، مقاسات، وخامات متنوعة لإلهام مشروعك القادم', type:'area', wide:true},
  {k:'contact_eyebrow', p:'اتصل بنا — الترويسة', d:'تواصل معنا'},
  {k:'contact_title', p:'اتصل بنا — العنوان', d:'اتصل بنا'},
  {k:'contact_sub', p:'اتصل بنا — الوصف', d:'نرد خلال دقائق — اختر وسيلتك المفضلة أو زرنا في جدة', type:'area', wide:true},
  {k:'partners_title', p:'شريط الشركاء — الاسم', d:'شركاء النجاح'},
]},
{ title:'التذييل وشرائط الدعوة', icon:'fas fa-bars-progress', fields:[
  {k:'footer_cta_title', p:'شريط CTA — العنوان', d:'هل لديك فكرة لمشروعك القادم؟', wide:true},
  {k:'footer_cta_sub', p:'شريط CTA — الوصف', d:'نحوّل أفكارك إلى واقع فاخر — استشارة مجانية + عرض سعر خلال 24 ساعة', type:'area', wide:true},
  {k:'footer_cta_btn', p:'شريط CTA — نص الزر', d:'تواصل واتساب'},
  {k:'footer_hours_title', p:'تذييل — عنوان أوقات العمل', d:'أوقات العمل'},
  {k:'footer_contact_title', p:'تذييل — عنوان التواصل', d:'تواصل معنا'},
  {k:'footer_why_title', p:'تذييل — عنوان لماذا نحن', d:'لماذا نحن؟'},
  {k:'footer_why_items', p:'تذييل — مزايا (كل سطر ميزة)', d:'تنفيذ بدقة مليمترية\nخامات خشب فاخرة\nتسليم في الوقت\nضمان ما بعد التسليم', type:'area', wide:true},
  {k:'chat_widget_title', p:'اسم خدمة العملاء (الدردشة)', d:'خدمة العملاء'},
]},
{ title:'أسماء التبويبات ونصوص ثابتة', icon:'fas fa-signature', fields:[
  {k:'nav_home', p:'اسم تبويب: الرئيسية', d:'الرئيسية'},
  {k:'nav_store', p:'اسم تبويب: المتجر', d:'المتجر'},
  {k:'nav_works', p:'اسم تبويب: أعمالنا', d:'أعمالنا'},
  {k:'nav_catalogs', p:'اسم تبويب: الكتالوجات', d:'الكتالوجات'},
  {k:'nav_contact', p:'اسم تبويب: اتصل بنا', d:'اتصل بنا'},
  {k:'search_head_ph', p:'Placeholder بحث الهيدر', d:'ابحث عن منتج أو تصميم...', wide:true},
  {k:'search_store_ph', p:'Placeholder بحث المتجر', d:'ابحث عن منتج... (مثال: رف، كاونتر، مكتبة)', wide:true},
  {k:'store_closed_title', p:'عنوان شاشة إغلاق المتجر', d:'المتجر مغلق حالياً'},
  {k:'store_closed_wa_btn', p:'زر واتساب شاشة الإغلاق', d:'تواصل واتساب'},
  {k:'store_note_text', p:'ملاحظة نافذة المنتج السريعة', d:'💬 عند الضغط على طلب واتساب سيتم إرسال تفاصيل المنتج + رابط صورته مباشرة إلى رقمنا', type:'area', wide:true},
  {k:'lbl_prev', p:'عرض الصور — زر السابق', d:'السابق'},
  {k:'lbl_next', p:'عرض الصور — زر التالي', d:'التالي'},
  {k:'lbl_ask', p:'عرض الصور — زر الاستفسار', d:'استفسار'},
  {k:'chat_input_ph', p:'الدردشة — placeholder الإدخال', d:'اكتب رسالتك...'},
]},
];

/* ================= SECTIONS ================= */
const SECTIONS = [
  { id:'overview',    name:'نظرة عامة',      icon:'fas fa-gauge-high',    desc:'ملخص حالة الموقع والمتجر',        render: renderOverview },
  { id:'identity',    name:'الهوية والنصوص', icon:'fas fa-pen-nib',       desc:'تحكم بكل حرف يظهر في الموقع',    render: renderIdentity },
  { id:'slider',      name:'سلايدر الرئيسية',icon:'fas fa-images',        desc:'صور الواجهة في الصفحة الرئيسية', render: renderSlider },
  { id:'splash',      name:'شاشة البداية',   icon:'fas fa-film',          desc:'صور/فيديوهات القصص عند الدخول',  render: renderSplash },
  { id:'albums',      name:'الألبومات',      icon:'fas fa-folder-open',   desc:'معرض الأعمال والتقييمات',        render: renderAlbums },
  { id:'store',       name:'المتجر',         icon:'fas fa-store',         desc:'الأقسام والمنتجات + فتح/إغلاق',  render: renderStore },
  { id:'social',      name:'روابط التواصل',  icon:'fas fa-share-nodes',   desc:'انستقرام، تيك توك، سناب وغيرها', render: renderSocialLinks },
  { id:'partners',    name:'الشركاء',        icon:'fas fa-handshake',     desc:'شريط شركاء النجاح',              render: renderPartners },
  { id:'catalogs',    name:'الكتالوجات',     icon:'fas fa-book-open',     desc:'كتالوجات HTML التفاعلية',         render: renderCatalogs },
  { id:'schedule',    name:'أوقات العمل',    icon:'fas fa-clock',         desc:'الفترات الصباحية والمسائية',      render: renderSchedule },
  { id:'popup',       name:'فقاعة الترحيب',  icon:'fas fa-comment-dots',  desc:'الرسالة المنبثبة للزوار',         render: renderPopup },
  { id:'map',        name:'خريطة المشاريع', icon:'fas fa-map-location-dot', desc:'إضافة مشاريع حسب المدينة', render: renderMap },
  { id:'maintenance', name:'وضع الصيانة',    icon:'fas fa-shield-halved', desc:'إغلاق الموقع مؤقتاً مع عدّاد',    render: renderMaintenance },
  { id:'chat',        name:'الدردشة',        icon:'fas fa-comments',      desc:'تفعيل ورسائل الدردشة المباشرة',  render: renderChat },
  { id:'design',      name:'تخصيص التصميم',  icon:'fas fa-paintbrush',    desc:'ضع كود CSS ويتحدث الموقع فوراً للزوار', render: renderDesign },
  { id:'inbox',       name:'صندوق المحادثات', icon:'fas fa-inbox',        desc:'محادثات الزوار — خاصة ولا يراها غيرك', render: renderInbox },
  { id:'security',    name:'الحماية والنسخ',  icon:'fas fa-lock',         desc:'حالة الحماية + نسخة احتياطية بضغطة',  render: renderSecurity },
];

function buildShell(){
  const nav = document.getElementById('sideNav');
  const panels = document.getElementById('panels');
  nav.innerHTML = SECTIONS.map(s=>`<button class="nav-btn" id="nav-${s.id}" onclick="showSection('${s.id}')"><i class="${s.icon}"></i> ${s.name}</button>`).join('');
  panels.innerHTML = SECTIONS.map(s=>`<section class="panel" id="panel-${s.id}"><div id="body-${s.id}"></div></section>`).join('');
}
window.showSection = function(id){
  document.querySelectorAll('.panel').forEach(p=>p.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b=>b.classList.remove('active'));
  const el = document.getElementById('panel-'+id); if(!el) return;
  el.classList.add('active');
  document.getElementById('nav-'+id).classList.add('active');
  const s = SECTIONS.find(x=>x.id===id);
  document.getElementById('secTitle').innerText = s.name;
  document.getElementById('secDesc').innerText = s.desc;
};

/* ================= AUTH + DATA ================= */
window.doLogin = function(){
  auth.signInWithEmailAndPassword(document.getElementById('loginEmail').value, document.getElementById('loginPassword').value)
    .then(()=>{ document.getElementById('loginScreen').style.display='none'; document.getElementById('adminPanel').style.display='grid'; })
    .catch(err=>showToast('خطأ في الدخول: '+err.message, true));
};
window.doLogout = function(){ auth.signOut().then(()=>location.reload()); };
auth.onAuthStateChanged(user=>{
  if(user && user.isAnonymous){ return; } // هوية زائر مجهولة (من دردشة الموقع) — ليست حساب المشرف
  if(user){
    document.getElementById('loginScreen').style.display='none';
    document.getElementById('adminPanel').style.display='grid';
    buildShell();
    showSection('overview');
    loadData();
  }
});

function restoreOpenState(){
  openState.nesteds.forEach(id=>{ const el=document.getElementById('nested-'+id); if(el) el.closest('.acc').classList.add('open'); });
}
window.toggleNested = function(id){
  const el = document.getElementById('nested-'+id);
  if(!el) return;
  const acc = el.closest('.acc');
  const willOpen = !acc.classList.contains('open');
  acc.classList.toggle('open', willOpen);
  if(willOpen) openState.nesteds.add(id); else openState.nesteds.delete(id);
};

function loadData(silent){
  if(silent) flashBar();
  const scroll = window.scrollY;
  db.ref(DB_PATH).once('value', snap=>{
    currentData = snap.val() || {};
    SECTIONS.forEach(s=>{ try{ s.render(); }catch(e){ console.error(s.id, e); } });
    restoreOpenState();
    if(!silent) showSection('overview');
    window.scrollTo(0, scroll);
  }).catch(err=>showToast('خطأ في الاتصال: '+err.message, true));
}


const MAP_CITIES = [
  {id:'riyadh', name:'الرياض', region:'الرياض' },
  {id:'kharj', name:'الخرج', region:'الرياض' },
  {id:'dawadmi', name:'الدوادمي', region:'الرياض' },
  {id:'majmah', name:'المجمعة', region:'الرياض' },
  {id:'zulfi', name:'الزلفي', region:'الرياض' },
  {id:'wadi_dawasir', name:'وادي الدواسر', region:'الرياض' },
  {id:'jeddah', name:'جدة', region:'مكة المكرمة' },
  {id:'makkah', name:'مكة المكرمة', region:'مكة المكرمة' },
  {id:'taif', name:'الطائف', region:'مكة المكرمة' },
  {id:'rabigh', name:'رابغ', region:'مكة المكرمة' },
  {id:'qunfudhah', name:'القنفذة', region:'مكة المكرمة' },
  {id:'madinah', name:'المدينة المنورة', region:'المدينة المنورة' },
  {id:'yanbu', name:'ينبع', region:'المدينة المنورة' },
  {id:'ula', name:'العلا', region:'المدينة المنورة' },
  {id:'buraidah', name:'بريدة', region:'القصيم' },
  {id:'unaizah', name:'عنيزة', region:'القصيم' },
  {id:'rass', name:'الرس', region:'القصيم' },
  {id:'dammam', name:'الدمام', region:'الشرقية' },
  {id:'khobar', name:'الخبر', region:'الشرقية' },
  {id:'dhahran', name:'الظهران', region:'الشرقية' },
  {id:'jubail', name:'الجبيل', region:'الشرقية' },
  {id:'ahsa', name:'الأحساء', region:'الشرقية' },
  {id:'hafar', name:'حفر الباطن', region:'الشرقية' },
  {id:'qatif', name:'القطيف', region:'الشرقية' },
  {id:'abha', name:'أبها', region:'عسير' },
  {id:'khamis', name:'خميس مشيط', region:'عسير' },
  {id:'bisha', name:'بيشة', region:'عسير' },
  {id:'mohayil', name:'محايل عسير', region:'عسير' },
  {id:'tabuk', name:'تبوك', region:'تبوك' },
  {id:'duba', name:'ضباء', region:'تبوك' },
  {id:'wajh', name:'الوجه', region:'تبوك' },
  {id:'hail', name:'حائل', region:'حائل' },
  {id:'baqaa', name:'بقعاء', region:'حائل' },
  {id:'jazan', name:'جازان', region:'جازان' },
  {id:'sabia', name:'صبيا', region:'جازان' },
  {id:'abuarish', name:'أبو عريش', region:'جازان' },
  {id:'najran', name:'نجران', region:'نجران' },
  {id:'sharurah', name:'شرورة', region:'نجران' },
  {id:'baha', name:'الباحة', region:'الباحة' },
  {id:'baljurashi', name:'بلجرشي', region:'الباحة' },
  {id:'sakaka', name:'سكاكا', region:'الجوف' },
  {id:'qurayyat', name:'القريات', region:'الجوف' },
  {id:'dumat', name:'دومة الجندل', region:'الجوف' },
  {id:'arar', name:'عرعر', region:'الحدود الشمالية' },
  {id:'rafha', name:'رفحاء', region:'الحدود الشمالية' },
  {id:'turaif', name:'طريف', region:'الحدود الشمالية' },
  {id:'khafji', name:'الخفجي', region:'الشرقية' },
  {id:'nuayriyah', name:'النعيرية', region:'الشرقية' },
  {id:'buqayq', name:'بقيق', region:'الشرقية' },
  {id:'zulm', name:'ظلم', region:'مكة المكرمة' },
  {id:'laith', name:'الليث', region:'مكة المكرمة' },
];

function isMapEnabled(){ return currentData.map_enabled !== false; }
function toggleMapEnabled(){
  const v=!isMapEnabled();
  db.ref(`${DB_PATH}/map_enabled`).set(v).then(()=>{ showToast(v?'✅ تم فتح الخريطة':'🔒 تم إغلاق الخريطة'); loadData(true); });
}

/* ================= MAP — خريطة المدن ================= */
function renderMap(){
  const raw = currentData.map_projects || {};
  const list = Array.isArray(raw) ? raw : Object.keys(raw).map(k=> ({_id:k, ...raw[k]}));
  const counts={}; MAP_CITIES.forEach(c=> counts[c.id]=0); list.forEach(p=>{ const key=p.region||p.city; if(key && counts[key]!==undefined) counts[key]++; });
  const total=list.length;
  const enabled = isMapEnabled();
  const regionsHtml = MAP_CITIES.map(c=> `<span style="display:inline-flex;align-items:center;gap:6px;background:${counts[c.id]>0?'var(--brand-soft)':'#fff'};border:1px solid var(--line);padding:5px 12px;border-radius:99px;font-size:.74rem;font-weight:700">${c.name} <b style="background:${counts[c.id]>0?'var(--brand)':'var(--line)'};color:${counts[c.id]>0?'#fff':'var(--muted)'};padding:1px 8px;border-radius:99px;font-size:.68rem">${counts[c.id]||0}</b></span>`).join(' ');
  const cards = list.length ? list.map(p=>{
    const cityName = (MAP_CITIES.find(c=>c.id===p.region||c.id===p.city)||{}).name || p.region || p.city || '—';
    const cover = p.cover || (p.images&&p.images[0]) || '';
    const imgs = (p.images||[]).length;
    return `<div class="prod-card">
      <img class="prod-thumb" src="${escA(cover)}" onerror="this.src='https://via.placeholder.com/110'" onclick="openLightbox('${escA(cover)}')">
      <div class="prod-fields">
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <b style="flex:1">${escA(p.name||'بدون اسم')}</b>
          <span style="background:var(--brand-soft);border:1px solid #efe2cd;padding:3px 10px;border-radius:99px;font-size:.7rem;font-weight:700"><i class="fas fa-map-pin" style="color:var(--brand)"></i> ${escA(cityName)}</span>
          <span style="background:var(--bg);border:1px solid var(--line);padding:3px 10px;border-radius:99px;font-size:.7rem">${imgs} صورة</span>
        </div>
        <div class="prod-row3">
          <div class="fld"><label>اسم المشروع</label><input id="map_name_${p._id}" value="${escA(p.name||'')}" placeholder="مثال: معرض العطور - الرياض بارك"></div>
          <div class="fld"><label>المدينة</label><select id="map_region_${p._id}">${(()=>{let g={}; MAP_CITIES.forEach(c=>{(g[c.region]=g[c.region]||[]).push(c)}); let cur=p.region||p.city; return Object.keys(g).map(reg=> `<optgroup label="${reg}">${g[reg].map(c=> `<option value="${c.id}" ${cur===c.id?'selected':''}>${c.name}</option>`).join('')}</optgroup>`).join('')})()}</select></div>
          <div class="fld"><label>صورة الغلاف</label><input id="map_cover_${p._id}" value="${escA(p.cover||'')}" dir="ltr" placeholder="https://..."></div>
        </div>
        <div class="fld"><label>روابط الصور (كل رابط في سطر)</label><textarea id="map_images_${p._id}" rows="2" class="mono" dir="ltr">${escA((p.images||[]).join('\n'))}</textarea></div>
        <div class="btn-row">
          <button class="btn sm" onclick="saveMapProject('${p._id}')"><i class="fas fa-floppy-disk"></i> حفظ</button>
          <button class="btn ghost sm" onclick="previewMapProject('${p._id}')"><i class="fas fa-eye"></i> معاينة</button>
          <button class="btn red sm" onclick="deleteMapProject('${p._id}')"><i class="fas fa-trash"></i> حذف</button>
        </div>
      </div>
    </div>`;
  }).join('') : '<div class="empty">لا توجد مشاريع بعد — أضف أول مشروع بالأسفل</div>';

  document.getElementById('body-map').innerHTML = `
    <div class="status-band ${enabled?'open':'closed'}" style="margin-bottom:14px">
      <div><b>${enabled?'🟢 خريطة الأعمال مفتوحة':'🔴 خريطة الأعمال مغلقة'}</b><small>${enabled?'الزوار يرون الخريطة ويستعرضون المدن':'الزوار لا يرون الخريطة — تظهر رسالة مغلقة'}</small></div>
      <button class="btn sm ${enabled?'red':'green'}" onclick="toggleMapEnabled()"><i class="fas ${enabled?'fa-eye-slash':'fa-eye'}"></i> ${enabled?'إغلاق الخريطة':'فتح الخريطة'}</button>
    </div>
    <div class="hint" style="margin-bottom:14px">💡 إغلاق الخريطة يخفيها من الرئيسية ومن صفحة #map بدون حذف البيانات.</div>
    <div class="stats">
      <div class="stat"><div class="ico" style="background:#faf3e9;color:#b0722a"><i class="fas fa-map-location-dot"></i></div><div><b>${total}</b><span>إجمالي المشاريع على الخريطة</span></div></div>
      <div class="stat"><div class="ico" style="background:#e9f7ef;color:#15803d"><i class="fas fa-layer-group"></i></div><div><b>${Object.values(counts).filter(v=>v>0).length} / ${MAP_CITIES.length}</b><span>مدن مغطاة</span></div></div>
      <div class="stat"><div class="ico" style="background:#e8effd;color:#2563eb"><i class="fas fa-images"></i></div><div><b>${list.reduce((s,p)=> s + ((p.images||[]).length||0),0)}</b><span>إجمالي الصور</span></div></div>
    </div>
    <div class="card">
      <div class="card-head"><h3><i class="fas fa-chart-simple"></i> توزيع المشاريع حسب المدينة</h3></div>
      <div style="display:flex;flex-wrap:wrap;gap:8px">${regionsHtml}</div>
    </div>
    <div class="card">
      <div class="card-head"><h3><i class="fas fa-plus"></i> إضافة مشروع جديد للخريطة</h3></div>
      <div class="grid2">
        <div class="fld"><label>اسم المشروع *</label><input id="newMapName" placeholder="مثال: ستاند شركة X - معرض الرياض"></div>
        <div class="fld"><label>المدينة *</label><select id="newMapRegion">${(()=>{let g={}; MAP_CITIES.forEach(c=>{(g[c.region]=g[c.region]||[]).push(c)}); return Object.keys(g).map(reg=> `<optgroup label="${reg}">${g[reg].map(c=> `<option value="${c.id}">${c.name}</option>`).join('')}</optgroup>`).join('')})()}</select></div>
      </div>
      <div class="grid2" style="margin-top:10px">
        <div class="fld"><label>صورة الغلاف (رابط)</label><input id="newMapCover" dir="ltr" placeholder="https://... (اختياري)"></div>
        <div class="fld"><label>روابط الصور — كل رابط في سطر *</label><textarea id="newMapImages" rows="3" class="mono" dir="ltr" placeholder="https://example.com/1.jpg\nhttps://example.com/2.jpg"></textarea></div>
      </div>
      <div class="btn-row" style="margin-top:12px">
        <button class="btn" onclick="addMapProject()"><i class="fas fa-plus"></i> إضافة المشروع</button>
      </div>
      <div class="hint">💡 التسلسل: <b>الخريطة → المدينة → قائمة المشاريع (بالاسم) → الضغط على الاسم يفتح معرض الصور</b></div>
    </div>
    <div class="card">
      <div class="card-head"><h3><i class="fas fa-list"></i> كل المشاريع (${total})</h3><small>اضغط حفظ بعد التعديل</small></div>
      ${cards}
    </div>
  `;
}
window.addMapProject = function(){
  const name=document.getElementById('newMapName').value.trim();
  const region=document.getElementById('newMapRegion').value;
  const cover=document.getElementById('newMapCover').value.trim();
  const imgsTxt=document.getElementById('newMapImages').value.trim();
  if(!name){ showToast('أدخل اسم المشروع', true); return; }
  const images = imgsTxt.split(/\r?\n/).map(s=>s.trim()).filter(s=> s.length>0);
  if(!images.length){ showToast('أدخل رابط صورة واحدة على الأقل', true); return; }
  const data={ name, region, cover: cover||images[0], images, createdAt: Date.now() };
  db.ref(`${DB_PATH}/map_projects`).push(data).then(()=>{ showToast('✅ تمت إضافة المشروع'); loadData(true); }).catch(e=> showToast(e.message,true));
};
window.saveMapProject = function(id){
  const name=document.getElementById('map_name_'+id).value.trim();
  const region=document.getElementById('map_region_'+id).value;
  const cover=document.getElementById('map_cover_'+id).value.trim();
  const imgsTxt=document.getElementById('map_images_'+id).value.trim();
  const images = imgsTxt.split(/\r?\n/).map(s=>s.trim()).filter(s=> s.length>0);
  if(!name){ showToast('اسم المشروع مطلوب', true); return; }
  db.ref(`${DB_PATH}/map_projects/${id}`).update({ name, region, cover: cover||images[0]||'', images }).then(()=> showToast('✅ تم الحفظ')).catch(e=> showToast(e.message,true));
};
window.deleteMapProject = function(id){
  if(!confirm('حذف هذا المشروع من الخريطة؟')) return;
  db.ref(`${DB_PATH}/map_projects/${id}`).remove().then(()=>{ showToast('تم الحذف'); loadData(true); });
};
window.previewMapProject = function(id){
  const raw=currentData.map_projects||{}; const p=raw[id]; if(!p) return;
  const cover=p.cover|| (p.images&&p.images[0])||''; if(cover) openLightbox(cover);
};

/* ================= 1. OVERVIEW ================= */
function renderOverview(){
  const d = currentData;
  const cats = d.store_categories || {};
  let products = 0;
  Object.keys(cats).forEach(cid=>{ if(cats[cid].imgs) products += Object.keys(cats[cid].imgs).length; });
  const splashTotal = (d.splash_items||[]).length + (d.splash_media_url?1:0) + (d.splash_stories_videos||[]).length;
  const closed = d.store_closed===true;
  const stat = (ico,color,soft,v,l)=>`<div class="stat"><div class="ico" style="background:${soft};color:${color}"><i class="${ico}"></i></div><div><b>${v}</b><span>${l}</span></div></div>`;
  document.getElementById('body-overview').innerHTML = `
    <div class="stats">
      ${stat('fas fa-folder',      '#2563eb','#e8effd', Object.keys(d.albums||{}).length, 'ألبومات الأعمال')}
      ${stat('fas fa-boxes-stacked','#b0722a','#faf3e9', products, 'منتج في المتجر')}
      ${stat('fas fa-share-nodes', '#7c3aed','#f1eafd', (d.social_links||[]).length + ((d.insta_url?1:0)+(d.tiktok_url?1:0)+(d.snap_url?1:0)), 'روابط التواصل')}
      ${stat('fas fa-film',        '#0891b2','#e2f6fb', splashTotal, 'عناصر شاشة البداية')}
      ${stat('fas fa-book-open',   '#15803d','#e9f7ef', Object.keys(d.catalogs||{}).length, 'الكتالوجات')}
      ${stat('fas fa-map-location-dot','#b0722a','#faf3e9', Object.keys(d.map_projects||{}).length, 'مشروع على الخريطة')}
      ${stat('fas fa-handshake',   '#db2777','#fce7f3', Object.keys(d.partners||{}).length, 'الشركاء')}
    </div>
    <div class="status-band ${closed?'closed':'open'}">
      <div><b>${closed?'🔴 المتجر مغلق الآن':'🟢 المتجر مفتوح الآن'}</b>
      <small>${closed?'الزوار يرون رسالة الإغلاق فقط':'الزوار يرون كل المنتجات ويطلبون عبر واتساب'}</small></div>
      <button class="btn sm" onclick="showSection('store')"><i class="fas fa-sliders"></i> إدارة المتجر</button>
    </div>
    <div class="card">
      <div class="card-head"><h3><i class="fas fa-wand-magic-sparkles"></i> وصول سريع</h3></div>
      <div class="btn-row">
        <button class="btn ghost" onclick="showSection('identity')"><i class="fas fa-pen-nib"></i> تعديل نصوص الموقع</button>
        <button class="btn ghost" onclick="showSection('slider')"><i class="fas fa-images"></i> سلايدر الرئيسية</button>
        <button class="btn ghost" onclick="showSection('splash')"><i class="fas fa-film"></i> شاشة البداية</button>
        <button class="btn ghost" onclick="showSection('albums')"><i class="fas fa-folder-open"></i> الألبومات</button>
        <button class="btn ghost" onclick="showSection('maintenance')"><i class="fas fa-shield-halved"></i> الصيانة</button>
      </div>
      <div class="hint"><i class="fas fa-circle-info"></i> كل تعديل يُحفظ مباشرة في نفس قاعدة البيانات القديمة (<b>site_v28</b>) — الموقع يتحدث فوراً عند الحفظ.</div>
    </div>`;
}

/* ================= 2. IDENTITY ================= */
function idnField(f){
  const v = escA(currentData[f.k] !== undefined && currentData[f.k] !== null ? currentData[f.k] : '');
  const dir = f.dir ? `dir="${f.dir}"` : '';
  const ph = `placeholder="${escA(f.d||'')}"`;
  if(f.type==='page'){
    const sel = ['home','store','works','catalogs','contact'].map(pg=>`<option value="${pg}" ${v===pg?'selected':''}>${PAGE_NAMES[pg]} (#${pg})</option>`).join('');
    return `<div class="fld"><label>${f.p}</label><select id="idn_${f.k}" ${dir}>${sel}</select></div>`;
  }
  if(f.type==='area'){
    const raw = (currentData[f.k]!==undefined&&currentData[f.k]!==null)?String(currentData[f.k]).replace(/&/g,'&amp;').replace(/</g,'&lt;'):'';
    return `<div class="fld ${f.wide?'wide':''}"><label>${f.p}</label><textarea rows="2" id="idn_${f.k}" ${dir} ${ph}>${raw}</textarea></div>`;
  }
  return `<div class="fld ${f.wide?'wide':''}"><label>${f.p}</label><input id="idn_${f.k}" value="${v}" ${dir} ${ph}></div>`;
}
function renderIdentity(){
  const groups = IDENTITY_GROUPS.map(g=>`
    <div class="card">
      <div class="card-head"><h3><i class="${g.icon}"></i> ${g.title}</h3><small>${g.fields.length} حقل</small></div>
      <div class="grid2">${g.fields.map(idnField).join('')}</div>
    </div>`).join('');
  document.getElementById('body-identity').innerHTML = `
    ${groups}
    <div class="btn-row" style="position:sticky;bottom:0;background:linear-gradient(transparent,var(--bg) 40%);padding:14px 0 6px;margin-top:16px">
      <button class="btn" onclick="saveIdentity()"><i class="fas fa-floppy-disk"></i> حفظ كل النصوص</button>
      <button class="btn ghost" onclick="loadData(true)"><i class="fas fa-rotate"></i> استرجاع المحفوظ</button>
    </div>
    <div class="hint">💡 الحقول الفارغة تظهر في الموقع بالنص الافتراضي المكتوب داخل الحقل (placeholder). <b>كل حرف هنا يظهر في الموقع فوراً.</b></div>`;
}
window.saveIdentity = function(){
  const updates = {};
  IDENTITY_GROUPS.forEach(g=>g.fields.forEach(f=>{
    const el = document.getElementById('idn_'+f.k);
    if(el) updates[f.k] = el.value;
  }));
  db.ref(DB_PATH).update(updates).then(()=>showToast('✅ تم حفظ كل النصوص — الموقع يتحدث فوراً'))
    .catch(()=>showToast('فشل الحفظ', true));
};

/* ================= 3. SLIDER ================= */
function renderSlider(){
  const slider = currentData.home_slider || { enabled:false, title:'', duration:5, images:[] };
  const imgs = (slider.images||[]).map((img,idx)=>`
    <div class="img-chip"><img src="${escA(img.url)}" onclick="openLightbox('${escA(img.url)}')"><button class="x" onclick="removeSliderImage(${idx})">✕</button></div>`).join('');
  document.getElementById('body-slider').innerHTML = `
    <div class="card">
      <div class="card-head"><h3><i class="fas fa-images"></i> سلايدر الصفحة الرئيسية</h3>
        <label class="switch"><input type="checkbox" id="sliderEnabled" ${slider.enabled?'checked':''}><span></span></label></div>
      <div class="grid2">
        <div class="fld"><label>عنوان السلايدر</label><input id="sliderTitle" value="${escA(slider.title||'')}" placeholder="أحدث أعمالنا"></div>
        <div class="fld"><label>مدة العرض (ثانية)</label><input type="number" id="sliderDuration" value="${slider.duration||5}"></div>
      </div>
      <hr class="sep">
      <div class="imgs">${imgs || '<div class="empty">لا توجد صور بعد — أضف صوراً بالأسفل</div>'}</div>
      <div class="grid2">
        <div class="fld"><label>إضافة صورة مفردة</label><input id="newSliderImage" placeholder="https://..." dir="ltr"></div>
        <div class="fld" style="justify-content:flex-end"><button class="btn" onclick="addSliderImage()"><i class="fas fa-plus"></i> إضافة صورة</button></div>
      </div>
      <div class="add-box">
        <label><i class="fas fa-layer-group"></i> إضافة عدة صور دفعة واحدة (كل رابط في سطر)</label>
        <textarea id="bulkSliderImages" rows="5" class="mono" placeholder="https://example.com/1.jpg&#10;https://example.com/2.jpg"></textarea>
        <div class="btn-row"><button class="btn" onclick="addBulkSliderImages()"><i class="fas fa-plus"></i> إضافة الكل</button>
        <button class="btn green" onclick="saveSlider()"><i class="fas fa-floppy-disk"></i> حفظ السلايدر</button></div>
      </div>
    </div>`;
}
window.addSliderImage = function(){
  const url = document.getElementById('newSliderImage').value.trim();
  if(!url){ showToast('أدخل رابط الصورة', true); return; }
  const images = [...(currentData.home_slider && currentData.home_slider.images || []), { url }];
  db.ref(`${DB_PATH}/home_slider/images`).set(images).then(()=>{ loadData(true); showToast('تمت إضافة الصورة'); });
};
window.addBulkSliderImages = function(){
  const text = document.getElementById('bulkSliderImages').value;
  const urls = text.split(/\r?\n/).map(s=>s.trim()).filter(u=>u.startsWith('http'));
  if(!urls.length){ showToast('لا توجد روابط صالحة', true); return; }
  const all = [...(currentData.home_slider && currentData.home_slider.images || []), ...urls.map(url=>({url}))];
  db.ref(`${DB_PATH}/home_slider/images`).set(all).then(()=>{ loadData(true); showToast(`تمت إضافة ${urls.length} صورة`); });
};
window.removeSliderImage = function(idx){
  const images = [...(currentData.home_slider && currentData.home_slider.images || [])];
  images.splice(idx,1);
  db.ref(`${DB_PATH}/home_slider/images`).set(images).then(()=>loadData(true));
};
window.saveSlider = function(){
  db.ref(`${DB_PATH}/home_slider`).set({
    enabled: document.getElementById('sliderEnabled').checked,
    title: document.getElementById('sliderTitle').value,
    duration: parseInt(document.getElementById('sliderDuration').value)||5,
    images: (currentData.home_slider && currentData.home_slider.images) || []
  }).then(()=>showToast('✅ تم حفظ السلايدر'));
};

/* ================= 4. SPLASH ================= */
function isVid(u){ return /\.(mp4|webm|mov|ogg|mkv)$/i.test(u); }
function renderSplash(){
  const d = currentData;
  const items = d.splash_items||[], mediaUrl = d.splash_media_url||null, videos = d.splash_stories_videos||[];
  const total = items.length + (mediaUrl?1:0) + videos.length;
  let grid = items.map((it,idx)=>`<div class="img-chip"><img src="${escA(it.url)}" onclick="openLightbox('${escA(it.url)}')"><button class="x" onclick="removeSplashItem(${idx})">✕</button>${it.type==='video'||isVid(it.url)?'<button class="lbl">فيديو</button>':''}</div>`).join('');
  if(mediaUrl) grid += `<div class="img-chip" style="border-color:var(--brand)"><img src="${escA(mediaUrl)}" onclick="openLightbox('${escA(mediaUrl)}')"><button class="x" onclick="clearSplashMedia()">✕</button><button class="lbl" style="background:var(--brand)">مفردة</button></div>`;
  videos.forEach((v,idx)=>{ grid += `<div class="img-chip" style="border-color:#0891b2"><img src="${escA(v)}" onclick="openLightbox('${escA(v)}')"><button class="x" onclick="removeSplashVideo(${idx})">✕</button><button class="lbl" style="background:#0891b2">فيديو</button></div>`; });
  document.getElementById('body-splash').innerHTML = `
    <div class="card">
      <div class="card-head"><h3><i class="fas fa-film"></i> شاشة البداية (قصص)</h3>
        <label class="switch"><input type="checkbox" id="splashEnabled" ${d.splash_enabled!==false?'checked':''}><span></span></label></div>
      <div class="grid2">
        <div class="fld"><label>مدة العرض لكل عنصر (ثانية)</label><input type="number" id="splashDuration" value="${d.splash_duration||5}"></div>
        <div class="fld" style="flex-direction:row;align-items:center;gap:10px;padding-top:18px"><input type="checkbox" id="splashShowSkip" ${d.splash_show_skip===true?'checked':''} style="width:20px;height:20px"> <label style="font-size:.8rem">إظهار زر التخطي</label></div>
      </div>
      <div class="hint">📊 الإجمالي: <b>${total}</b> عنصر (${items.length} متعدد ${mediaUrl?'+ 1 مفردة':''} ${videos.length?`+ ${videos.length} فيديو قصص`:''})</div>
      <hr class="sep">
      <div class="imgs">${grid || '<div class="empty">لا توجد عناصر</div>'}</div>
      <button class="btn red sm" onclick="clearAllSplashData()"><i class="fas fa-trash-can"></i> مسح كل عناصر البداية (${total})</button>
    </div>
    <div class="card">
      <div class="card-head"><h3><i class="fas fa-plus"></i> إضافة عناصر</h3></div>
      <div class="grid2">
        <div class="fld"><label>صورة/فيديو مفرد (splash_items)</label><input id="newSplashItem" placeholder="https://..." dir="ltr"></div>
        <div class="fld" style="justify-content:flex-end"><button class="btn" onclick="addSplashItem()"><i class="fas fa-plus"></i> إضافة</button></div>
      </div>
      <div class="add-box">
        <label>إضافة عدة عناصر دفعة واحدة</label>
        <textarea id="bulkSplashItems" rows="4" class="mono" placeholder="https://example.com/1.jpg&#10;https://example.com/video.mp4"></textarea>
        <button class="btn" onclick="addBulkSplashItems()"><i class="fas fa-layer-group"></i> إضافة الكل</button>
      </div>
      <hr class="sep">
      <div class="grid2">
        <div class="fld"><label>فيديو قصص (splash_stories_videos)</label><input id="newSplashVideo" placeholder="https://...mp4" dir="ltr"></div>
        <div class="fld" style="justify-content:flex-end"><button class="btn" onclick="addSplashVideo()"><i class="fas fa-video"></i> إضافة فيديو</button></div>
      </div>
      <hr class="sep">
      <div class="grid2">
        <div class="fld"><label>صورة مفردة (splash_media_url)</label><input id="splashMediaUrl" value="${escA(mediaUrl||'')}" placeholder="https://..." dir="ltr"></div>
        <div class="fld btn-row" style="justify-content:flex-end"><button class="btn green" onclick="saveSplashMedia()"><i class="fas fa-floppy-disk"></i> حفظ</button><button class="btn red" onclick="clearSplashMedia()"><i class="fas fa-trash"></i> حذف</button></div>
      </div>
      <hr class="sep">
      <button class="btn" onclick="saveSplash()"><i class="fas fa-floppy-disk"></i> حفظ إعدادات شاشة البداية</button>
    </div>`;
}
window.clearAllSplashData = function(){
  const items=(currentData.splash_items||[]).length, media=currentData.splash_media_url?1:0, vids=(currentData.splash_stories_videos||[]).length;
  const total=items+media+vids;
  if(!total){ showToast('لا توجد عناصر'); return; }
  if(!confirm(`حذف جميع عناصر شاشة البداية (${total})؟`)) return;
  const updates={};
  updates[`${DB_PATH}/splash_items`]=[];
  updates[`${DB_PATH}/splash_media_url`]=null;
  updates[`${DB_PATH}/splash_stories_videos`]=[];
  db.ref().update(updates).then(()=>{ showToast('تم المسح'); loadData(true); });
};
window.addSplashItem = function(){
  const url=document.getElementById('newSplashItem').value.trim();
  if(!url){ showToast('أدخل رابطاً', true); return; }
  const items=currentData.splash_items||[];
  items.push({ url, type: isVid(url)?'video':'image' });
  db.ref(`${DB_PATH}/splash_items`).set(items).then(()=>loadData(true));
};
window.addBulkSplashItems = function(){
  const urls=document.getElementById('bulkSplashItems').value.split(/\r?\n/).map(s=>s.trim()).filter(u=>u.startsWith('http'));
  if(!urls.length){ showToast('لا توجد روابط صالحة', true); return; }
  const all=[...(currentData.splash_items||[]), ...urls.map(u=>({url:u,type:isVid(u)?'video':'image'}))];
  db.ref(`${DB_PATH}/splash_items`).set(all).then(()=>{ loadData(true); showToast(`تمت إضافة ${urls.length}`); });
};
window.removeSplashItem = function(idx){
  const items=currentData.splash_items||[]; items.splice(idx,1);
  db.ref(`${DB_PATH}/splash_items`).set(items).then(()=>loadData(true));
};
window.saveSplashMedia = function(){
  const url=document.getElementById('splashMediaUrl').value.trim();
  if(!url){ showToast('أدخل رابط الصورة', true); return; }
  db.ref(`${DB_PATH}/splash_media_url`).set(url).then(()=>{ showToast('تم الحفظ'); loadData(true); });
};
window.clearSplashMedia = function(){
  if(!confirm('حذف الصورة المفردة؟')) return;
  db.ref(`${DB_PATH}/splash_media_url`).set(null).then(()=>{ showToast('تم الحذف'); loadData(true); });
};
window.addSplashVideo = function(){
  const url=document.getElementById('newSplashVideo').value.trim();
  if(!url){ showToast('أدخل رابط الفيديو', true); return; }
  const videos=currentData.splash_stories_videos||[]; videos.push(url);
  db.ref(`${DB_PATH}/splash_stories_videos`).set(videos).then(()=>loadData(true));
};
window.removeSplashVideo = function(idx){
  const videos=currentData.splash_stories_videos||[]; videos.splice(idx,1);
  db.ref(`${DB_PATH}/splash_stories_videos`).set(videos).then(()=>loadData(true));
};
window.saveSplash = function(){
  db.ref(DB_PATH).update({
    splash_enabled: document.getElementById('splashEnabled').checked,
    splash_show_skip: document.getElementById('splashShowSkip').checked,
    splash_duration: parseInt(document.getElementById('splashDuration').value)||5
  }).then(()=>showToast('✅ تم الحفظ'));
};

/* ================= 5. ALBUMS ================= */
function renderAlbums(){
  const albums = currentData.albums||{};
  let html = '';
  Object.keys(albums).forEach(albumId=>{
    const album = albums[albumId]||{};
    const imgIds = Object.keys(album.imgs||{});
    const grid = imgIds.map(imgId=>`<div class="img-chip"><img src="${escA((album.imgs[imgId]||{}).url)}" onclick="openLightbox('${escA((album.imgs[imgId]||{}).url)}')"><button class="x" onclick="deleteImageFromAlbum('${albumId}','${imgId}')">✕</button></div>`).join('');
    html += `
    <div class="acc">
      <div class="acc-head" onclick="toggleNested('album_${albumId}')"><span><i class="fas fa-folder" style="color:var(--brand);margin-left:6px"></i> ${escA(album.name||'ألبوم')}</span>
        <span style="display:flex;align-items:center;gap:10px"><span class="cnt">${imgIds.length} صورة • ⭐ ${album.rating_count||0} • 👁 ${album.views||0}</span><i class="fas fa-chevron-down arr"></i></span></div>
      <div class="acc-body" id="nested-album_${albumId}">
        <div class="grid2">
          <div class="fld"><label>اسم الألبوم</label><input id="albumName_${albumId}" value="${escA(album.name||'')}"></div>
          <div class="fld btn-row" style="justify-content:flex-end;padding-top:18px">
            <button class="btn sm" onclick="updateAlbumName('${albumId}')"><i class="fas fa-floppy-disk"></i> تحديث الاسم</button>
            <button class="btn sm red" onclick="deleteAlbum('${albumId}')"><i class="fas fa-trash"></i> حذف الألبوم</button></div>
        </div>
        <hr class="sep">
        <div class="imgs">${grid || '<div class="empty">لا توجد صور في هذا الألبوم</div>'}</div>
        <div class="grid2">
          <div class="fld"><label>إضافة صورة مفردة</label><input id="albumImgUrl_${albumId}" placeholder="https://..." dir="ltr"></div>
          <div class="fld" style="justify-content:flex-end"><button class="btn" onclick="addImageToAlbum('${albumId}')"><i class="fas fa-plus"></i> إضافة صورة</button></div>
        </div>
        <div class="add-box">
          <label>إضافة عدة صور دفعة واحدة (كل رابط سطر)</label>
          <textarea id="bulkAlbumImgs_${albumId}" rows="4" class="mono" placeholder="https://...1.jpg&#10;https://...2.jpg"></textarea>
          <button class="btn" onclick="addBulkImagesToAlbum('${albumId}')"><i class="fas fa-layer-group"></i> إضافة الكل</button>
        </div>
      </div>
    </div>`;
  });
  document.getElementById('body-albums').innerHTML = `
    <div class="card">
      <div class="card-head"><h3><i class="fas fa-folder-open"></i> الألبومات (${Object.keys(albums).length})</h3></div>
      ${html || '<div class="empty">لا توجد ألبومات — أنشئ ألبوماً جديداً بالأسفل</div>'}
      <div class="add-box green">
        <label>➕ ألبوم جديد</label>
        <div class="btn-row"><input id="newAlbumName" placeholder="اسم الألبوم" style="flex:1"><button class="btn green" onclick="addAlbum()"><i class="fas fa-plus"></i> إنشاء</button></div>
      </div>
    </div>`;
}
window.addAlbum = function(){
  const name = document.getElementById('newAlbumName').value.trim();
  if(!name){ showToast('أدخل اسم الألبوم', true); return; }
  db.ref(`${DB_PATH}/albums/${Date.now()}`).set({ name, imgs:{} }).then(()=>{ loadData(true); showToast('تم إنشاء الألبوم'); });
};
window.updateAlbumName = function(id){ db.ref(`${DB_PATH}/albums/${id}/name`).set(document.getElementById('albumName_'+id).value).then(()=>showToast('تم التحديث')); };
window.deleteAlbum = function(id){ if(confirm('حذف الألبوم بكل صوره؟')) db.ref(`${DB_PATH}/albums/${id}`).remove().then(()=>loadData(true)); };
window.addImageToAlbum = function(albumId){
  const url = document.getElementById('albumImgUrl_'+albumId).value.trim();
  if(!url){ showToast('أدخل رابط الصورة', true); return; }
  db.ref(`${DB_PATH}/albums/${albumId}/imgs`).push({ url }).then(()=>loadData(true));
};
window.addBulkImagesToAlbum = function(albumId){
  const urls = document.getElementById('bulkAlbumImgs_'+albumId).value.split(/\r?\n/).map(s=>s.trim()).filter(u=>u.startsWith('http'));
  if(!urls.length){ showToast('لا توجد روابط صالحة', true); return; }
  const updates={};
  urls.forEach((u,i)=>{ updates[`${DB_PATH}/albums/${albumId}/imgs/${Date.now()+'_'+i}`]={url:u}; });
  db.ref().update(updates).then(()=>{ loadData(true); showToast(`تمت إضافة ${urls.length} صورة`); });
};
window.deleteImageFromAlbum = function(albumId,imgId){ db.ref(`${DB_PATH}/albums/${albumId}/imgs/${imgId}`).remove().then(()=>loadData(true)); };

/* ================= 6. STORE ================= */
function renderStore(){
  const d = currentData;
  const cats = d.store_categories||{};
  const closed = d.store_closed===true;
  let total = 0;
  Object.keys(cats).forEach(cid=>{ if(cats[cid].imgs) total+=Object.keys(cats[cid].imgs).length; });
  let html = `
    <div class="status-band ${closed?'closed':'open'}">
      <div><b>${closed?'🔴 المتجر مغلق الآن':'🟢 المتجر مفتوح الآن'}</b>
      <small>${closed?'الزوار يرون رسالة الإغلاق فقط ولا يرون أي منتج':'الزوار يرون كل المنتجات ويقدرون يطلبون عبر واتساب'}</small></div>
      <label class="switch" title="فتح / إغلاق المتجر"><input type="checkbox" id="storeClosedToggle" ${closed?'checked':''} onchange="saveStoreStatus()"><span></span></label>
    </div>
    <div class="card">
      <div class="card-head"><h3><i class="fas fa-message"></i> رسالة الإغلاق</h3><small>تظهر للزوار عند إغلاق المتجر</small></div>
      <textarea id="storeClosedMsg" rows="2" placeholder="مثال: 🛍️ قريباً — نجهز لكم تشكيلة جديدة">${escA(d.store_closed_message||'')}</textarea>
      <button class="btn sm" style="margin-top:10px" onclick="saveStoreStatus()"><i class="fas fa-floppy-disk"></i> حفظ الحالة والرسالة</button>
      <div class="hint">💡 الإغلاق خاص بقسم المتجر فقط — باقي الموقع يعمل طبيعياً.</div>
    </div>
    <div class="card">
      <div class="card-head"><h3><i class="fas fa-store"></i> الأقسام والمنتجات</h3>
        <span style="display:flex;gap:8px"><span class="cnt" style="background:var(--bg);border:1px solid var(--line);border-radius:99px;padding:3px 12px;font-size:.72rem;font-weight:700">📁 ${Object.keys(cats).length} قسم</span>
        <span class="cnt" style="background:var(--bg);border:1px solid var(--line);border-radius:99px;padding:3px 12px;font-size:.72rem;font-weight:700">📦 ${total} منتج</span></span></div>`;
  Object.keys(cats).forEach(catId=>{
    const cat = cats[catId]||{};
    const pids = Object.keys(cat.imgs||{});
    let prods = '';
    pids.forEach(imgId=>{
      const p = cat.imgs[imgId]||{};
      prods += `
      <div class="prod-card">
        <img class="prod-thumb" src="${escA(p.url||'')}" onclick="openLightbox('${escA(p.url||'')}')" onerror="this.style.opacity=.25">
        <div class="prod-fields">
          <input type="text" id="eUrl_${catId}_${imgId}" value="${escA(p.url||'')}" placeholder="🔗 رابط الصورة" dir="ltr">
          <input type="text" id="eName_${catId}_${imgId}" value="${escA(p.name||'')}" placeholder="📌 اسم المنتج">
          <textarea id="eDesc_${catId}_${imgId}" rows="2" placeholder="📝 الوصف">${escA(p.desc||'')}</textarea>
          <div class="prod-row3">
            <input type="text" id="ePrice_${catId}_${imgId}" value="${escA(p.price===undefined||p.price===null?'':p.price)}" placeholder="💰 السعر">
            <input type="text" id="eOld_${catId}_${imgId}" value="${escA(p.oldPrice===undefined||p.oldPrice===null?'':p.oldPrice)}" placeholder="💸 قبل الخصم">
            <input type="text" id="eBadge_${catId}_${imgId}" value="${escA(p.badge||'')}" placeholder="🏷️ شارة">
          </div>
          <div class="btn-row">
            <button class="btn sm green" onclick="updateStoreProduct('${catId}','${imgId}')"><i class="fas fa-floppy-disk"></i> حفظ التعديل</button>
            <button class="btn sm red" onclick="deleteStoreProduct('${catId}','${imgId}')"><i class="fas fa-trash"></i> حذف</button>
          </div>
        </div>
      </div>`;
    });
    html += `
      <div class="acc">
        <div class="acc-head" onclick="toggleNested('store_${catId}')"><span><i class="fas fa-tag" style="color:var(--brand);margin-left:6px"></i> ${escA(cat.name||'قسم')}</span>
          <span style="display:flex;align-items:center;gap:10px"><span class="cnt">${pids.length} منتج</span><i class="fas fa-chevron-down arr"></i></span></div>
        <div class="acc-body" id="nested-store_${catId}">
          <div class="grid2">
            <div class="fld"><label>اسم القسم</label><input id="catName_${catId}" value="${escA(cat.name||'')}"></div>
            <div class="fld btn-row" style="justify-content:flex-end;padding-top:18px">
              <button class="btn sm" onclick="updateStoreCat('${catId}')"><i class="fas fa-floppy-disk"></i> تحديث الاسم</button>
              <button class="btn sm red" onclick="deleteStoreCat('${catId}')"><i class="fas fa-trash"></i> حذف القسم</button></div>
          </div>
          <hr class="sep">
          <div>${prods || '<div class="empty">لا توجد منتجات في هذا القسم</div>'}</div>
          <div class="add-box green">
            <label>➕ إضافة منتج جديد (صورة + اسم + وصف + سعر)</label>
            <input type="text" id="pUrl_${catId}" placeholder="🔗 رابط الصورة * (إلزامي)" dir="ltr">
            <input type="text" id="pName_${catId}" placeholder="📌 اسم المنتج (مثال: رف خشبي فاخر)">
            <textarea id="pDesc_${catId}" placeholder="📝 وصف المنتج (الخامة، المقاس، التفاصيل...)"></textarea>
            <div class="prod-row3">
              <input type="text" id="pPrice_${catId}" placeholder="💰 السعر (مثال: 1200)">
              <input type="text" id="pOld_${catId}" placeholder="💸 قبل الخصم (اختياري)">
              <input type="text" id="pBadge_${catId}" placeholder="🏷️ شارة (جديد/حصري)">
            </div>
            <button class="btn green" onclick="addStoreProductFull('${catId}')"><i class="fas fa-plus"></i> إضافة المنتج للقاعدة</button>
          </div>
          <div class="add-box">
            <label>⚡ إضافة عدة صور دفعة واحدة (كل رابط سطر — تُنشأ منتجات بلا وصف ثم تعدّلها)</label>
            <textarea id="bulkStoreImgs_${catId}" rows="3" class="mono" placeholder="https://example.com/p1.jpg&#10;https://example.com/p2.jpg"></textarea>
            <button class="btn" onclick="addBulkStoreProducts('${catId}')"><i class="fas fa-layer-group"></i> إضافة دفعة واحدة</button>
          </div>
        </div>
      </div>`;
  });
  html += `
      <div class="add-box green">
        <label>➕ قسم جديد</label>
        <div class="btn-row"><input id="newCatName" placeholder="اسم القسم (مثال: كاونترات استقبال)" style="flex:1"><button class="btn green" onclick="addStoreCat()"><i class="fas fa-plus"></i> إضافة قسم</button></div>
      </div>
    </div>`;
  document.getElementById('body-store').innerHTML = html;
}
window.saveStoreStatus = function(){
  const closed = document.getElementById('storeClosedToggle') ? document.getElementById('storeClosedToggle').checked : false;
  const msgEl = document.getElementById('storeClosedMsg');
  const msg = msgEl ? msgEl.value.trim() : '';
  db.ref(DB_PATH).update({ store_closed: closed, store_closed_message: msg })
    .then(()=>{ showToast(closed?'🔴 تم إغلاق المتجر':'🟢 المتجر مفتوح'); loadData(true); })
    .catch(()=>showToast('فشل الحفظ — تحقق من الاتصال', true));
};
window.addStoreCat = function(){
  const name = document.getElementById('newCatName').value.trim();
  if(!name){ showToast('أدخل اسم القسم', true); return; }
  db.ref(`${DB_PATH}/store_categories/${Date.now()}`).set({ name, imgs:{} }).then(()=>{ loadData(true); showToast('تمت إضافة القسم'); });
};
window.updateStoreCat = function(id){ db.ref(`${DB_PATH}/store_categories/${id}/name`).set(document.getElementById('catName_'+id).value).then(()=>showToast('تم التحديث')); };
window.deleteStoreCat = function(id){ if(confirm('حذف القسم بكل منتجاته؟')) db.ref(`${DB_PATH}/store_categories/${id}`).remove().then(()=>loadData(true)); };
window.addStoreProductFull = function(catId){
  const url = document.getElementById('pUrl_'+catId).value.trim();
  if(!url){ showToast('رابط الصورة إلزامي', true); return; }
  const obj = {
    url,
    name: document.getElementById('pName_'+catId).value.trim(),
    desc: document.getElementById('pDesc_'+catId).value.trim(),
    price: numOrStr(document.getElementById('pPrice_'+catId).value),
    oldPrice: numOrStr(document.getElementById('pOld_'+catId).value),
    badge: document.getElementById('pBadge_'+catId).value.trim()
  };
  db.ref(`${DB_PATH}/store_categories/${catId}/imgs`).push(obj).then(()=>{ loadData(true); showToast('✅ تمت إضافة المنتج — ظهر في الموقع مباشرة'); });
};
window.addStoreProduct = function(catId){
  const el = document.getElementById('catImgUrl_'+catId);
  const url = el ? el.value.trim() : '';
  if(!url){ showToast('أدخل رابط الصورة', true); return; }
  db.ref(`${DB_PATH}/store_categories/${catId}/imgs`).push({ url, name:'', desc:'', price:'', oldPrice:'', badge:'' }).then(()=>loadData(true));
};
window.updateStoreProduct = function(catId,imgId){
  const obj = {
    url: document.getElementById('eUrl_'+catId+'_'+imgId).value.trim(),
    name: document.getElementById('eName_'+catId+'_'+imgId).value.trim(),
    desc: document.getElementById('eDesc_'+catId+'_'+imgId).value.trim(),
    price: numOrStr(document.getElementById('ePrice_'+catId+'_'+imgId).value),
    oldPrice: numOrStr(document.getElementById('eOld_'+catId+'_'+imgId).value),
    badge: document.getElementById('eBadge_'+catId+'_'+imgId).value.trim()
  };
  if(!obj.url){ showToast('رابط الصورة إلزامي', true); return; }
  db.ref(`${DB_PATH}/store_categories/${catId}/imgs/${imgId}`).update(obj).then(()=>showToast('✅ تم حفظ المنتج — تحدّث في الموقع مباشرة'));
};
window.addBulkStoreProducts = function(catId){
  const urls = document.getElementById('bulkStoreImgs_'+catId).value.split(/\r?\n/).map(s=>s.trim()).filter(u=>u.startsWith('http'));
  if(!urls.length){ showToast('لا توجد روابط صالحة', true); return; }
  const updates={};
  urls.forEach((u,i)=>{ updates[`${DB_PATH}/store_categories/${catId}/imgs/${Date.now()+'_'+i}`]={url:u,name:'',desc:'',price:'',oldPrice:'',badge:''}; });
  db.ref().update(updates).then(()=>{ loadData(true); showToast(`تمت إضافة ${urls.length} منتج — عدّل بياناتها`); });
};
window.deleteStoreProduct = function(catId,imgId){ if(confirm('حذف هذا المنتج نهائياً؟')) db.ref(`${DB_PATH}/store_categories/${catId}/imgs/${imgId}`).remove().then(()=>loadData(true)); };

/* ================= 7. SOCIAL ================= */
function renderSocialLinks(){
  const d = currentData;
  const links = d.social_links||[];
  const cards = links.map((l,idx)=>`
    <div class="link-card">
      <div class="grid2">
        <div class="fld"><label>المنصة</label><input id="extra_plat_${idx}" value="${escA(l.platform||'')}" placeholder="مثال: فيسبوك"></div>
        <div class="fld"><label>الرابط</label><input id="extra_url_${idx}" value="${escA(l.url||'')}" placeholder="https://..." dir="ltr"></div>
      </div>
      <div><button class="btn sm red" onclick="removeExtraLink(${idx})"><i class="fas fa-trash"></i> حذف الرابط</button></div>
    </div>`).join('');
  document.getElementById('body-social').innerHTML = `
    <div class="card">
      <div class="card-head"><h3><i class="fas fa-share-nodes"></i> الروابط الأساسية</h3></div>
      <div class="grid2">
        <div class="fld"><label><i class="fab fa-instagram"></i> انستقرام</label><input id="instaUrl" value="${escA(d.insta_url||'')}" placeholder="https://instagram.com/..." dir="ltr"></div>
        <div class="fld"><label><i class="fab fa-tiktok"></i> تيك توك</label><input id="tiktokUrl" value="${escA(d.tiktok_url||'')}" placeholder="https://tiktok.com/..." dir="ltr"></div>
        <div class="fld"><label><i class="fab fa-snapchat"></i> سناب شات</label><input id="snapUrl" value="${escA(d.snap_url||'')}" placeholder="https://snapchat.com/..." dir="ltr"></div>
      </div>
    </div>
    <div class="card">
      <div class="card-head"><h3><i class="fas fa-link"></i> روابط إضافية (${links.length})</h3></div>
      <div id="extraLinksList">${cards || '<div class="empty">لا توجد روابط إضافية</div>'}</div>
      <div class="add-box">
        <label>➕ إضافة عدة روابط دفعة واحدة (كل سطر: المنصة|الرابط)</label>
        <textarea id="bulkExtraLinks" rows="4" class="mono" placeholder="فيسبوك|https://facebook.com/...&#10;X|https://x.com/..."></textarea>
        <div class="btn-row"><button class="btn" onclick="addBulkExtraLinks()"><i class="fas fa-layer-group"></i> إضافة دفعة</button>
        <button class="btn green" onclick="saveAllSocial()"><i class="fas fa-floppy-disk"></i> حفظ الكل</button></div>
      </div>
    </div>`;
}
window.addBulkExtraLinks = function(){
  const lines = document.getElementById('bulkExtraLinks').value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  const newLinks=[];
  lines.forEach(line=>{
    const parts = line.split('|');
    if(parts.length>=2) newLinks.push({ platform:parts[0].trim(), url:parts.slice(1).join('|').trim() });
    else if(line.startsWith('http')) newLinks.push({ platform:'رابط', url:line });
  });
  if(!newLinks.length){ showToast('لم يتم العثور على روابط صالحة', true); return; }
  const all=[...(currentData.social_links||[]), ...newLinks];
  db.ref(`${DB_PATH}/social_links`).set(all).then(()=>{ loadData(true); showToast('تمت الإضافة'); });
};
window.removeExtraLink = function(idx){
  const current=currentData.social_links||[]; current.splice(idx,1);
  db.ref(`${DB_PATH}/social_links`).set(current).then(()=>loadData(true));
};
window.saveAllSocial = function(){
  const newLinks=[];
  document.querySelectorAll('#extraLinksList .link-card').forEach((item,i)=>{
    const plat=document.getElementById('extra_plat_'+i), url=document.getElementById('extra_url_'+i);
    if(plat&&url&&plat.value.trim()) newLinks.push({ platform:plat.value.trim(), url:url.value.trim() });
  });
  db.ref(DB_PATH).update({
    insta_url: document.getElementById('instaUrl').value,
    tiktok_url: document.getElementById('tiktokUrl').value,
    snap_url: document.getElementById('snapUrl').value,
    social_links: newLinks
  }).then(()=>{ showToast('✅ تم حفظ جميع الروابط'); loadData(true); });
};

/* ================= 8. PARTNERS ================= */
function renderPartners(){
  const partners = currentData.partners||{};
  const cards = Object.keys(partners).map(pid=>{
    const p = partners[pid];
    return `<div class="link-card">
      <img src="${escA(p.url||'')}" onerror="this.style.opacity=.2">
      <div class="grid2">
        <div class="fld"><label>رابط الصورة</label><input id="partnerUrl_${pid}" value="${escA(p.url||'')}" dir="ltr"></div>
        <div class="fld"><label>الرابط عند الضغط (اختياري)</label><input id="partnerLink_${pid}" value="${escA(p.link||'')}" dir="ltr"></div>
      </div>
      <div class="btn-row"><button class="btn sm" onclick="updatePartner('${pid}')"><i class="fas fa-floppy-disk"></i> حفظ</button>
      <button class="btn sm red" onclick="deletePartner('${pid}')"><i class="fas fa-trash"></i> حذف</button></div>
    </div>`;
  }).join('');
  document.getElementById('body-partners').innerHTML = `
    <div class="card">
      <div class="card-head"><h3><i class="fas fa-handshake"></i> شركاء النجاح (${Object.keys(partners).length})</h3></div>
      ${cards || '<div class="empty">لا يوجد شركاء بعد</div>'}
      <div class="grid2" style="margin-top:12px">
        <div class="fld"><label>إضافة شريك مفرد — رابط الصورة</label><input id="newPartnerUrl" placeholder="https://...logo.png" dir="ltr"></div>
        <div class="fld"><label>رابط الشريك (اختياري)</label><input id="newPartnerLink" placeholder="https://..." dir="ltr"></div>
      </div>
      <button class="btn sm" style="margin-top:10px" onclick="addPartner()"><i class="fas fa-plus"></i> إضافة شريك</button>
    </div>
    <div class="card">
      <div class="card-head"><h3><i class="fas fa-layer-group"></i> إضافة دفعة واحدة</h3></div>
      <div class="add-box">
        <label>كل سطر: رابط_الصورة|الرابط_الاختياري</label>
        <textarea id="bulkPartners" rows="4" class="mono" placeholder="https://example.com/logo1.png|https://site1.com&#10;https://example.com/logo2.png"></textarea>
        <button class="btn" onclick="addBulkPartners()"><i class="fas fa-plus"></i> إضافة جميع الشركاء</button>
      </div>
    </div>`;
}
window.updatePartner = function(pid){
  db.ref(`${DB_PATH}/partners/${pid}`).update({
    url: document.getElementById('partnerUrl_'+pid).value.trim(),
    link: document.getElementById('partnerLink_'+pid).value.trim() || null
  }).then(()=>{ showToast('تم الحفظ'); loadData(true); });
};
window.addBulkPartners = function(){
  const lines = document.getElementById('bulkPartners').value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  const updates={}; let count=0;
  lines.forEach(line=>{
    const parts=line.split('|');
    const imgUrl=parts[0].trim();
    if(!imgUrl.startsWith('http')) return;
    updates[`${DB_PATH}/partners/${Date.now()+'_'+count}`]={ url:imgUrl, link: parts.length>1 ? parts[1].trim() : null };
    count++;
  });
  if(!count){ showToast('لا توجد روابط صالحة', true); return; }
  db.ref().update(updates).then(()=>{ loadData(true); showToast(`تمت إضافة ${count} شريك`); });
};
window.addPartner = function(){
  const url=document.getElementById('newPartnerUrl').value.trim();
  if(!url){ showToast('أدخل رابط الصورة', true); return; }
  const link=document.getElementById('newPartnerLink').value.trim();
  db.ref(`${DB_PATH}/partners/${Date.now()}`).set({ url, link: link||null }).then(()=>loadData(true));
};
window.deletePartner = function(id){ if(confirm('حذف الشريك؟')) db.ref(`${DB_PATH}/partners/${id}`).remove().then(()=>loadData(true)); };
window.saveAllPartners = function(){ loadData(true); showToast('تم الحفظ'); };

/* ================= 9. CATALOGS ================= */
function renderCatalogs(){
  const catalogs = currentData.catalogs||{};
  const cards = Object.keys(catalogs).map(id=>{
    const c=catalogs[id];
    const raw=(c.code||'').replace(/&/g,'&amp;').replace(/</g,'&lt;');
    return `<div class="acc open" style="margin-bottom:12px">
      <div class="acc-head"><span><i class="fas fa-book" style="color:var(--brand);margin-left:6px"></i> ${escA(c.name||'كتالوج')}</span>
        <span style="display:flex;gap:8px">
          <button class="btn sm" onclick="updateCatalogName('${id}')">💾 الاسم</button>
          <button class="btn sm" onclick="updateCatalogCode('${id}')">💾 الكود</button>
          <button class="btn sm red" onclick="deleteCatalog('${id}')"><i class="fas fa-trash"></i></button></span></div>
      <div class="acc-body" style="display:block">
        <div class="fld" style="margin-bottom:10px"><label>اسم الكتالوج</label><input id="catalogName_${id}" value="${escA(c.name||'')}"></div>
        <div class="fld"><label>كود HTML</label><textarea id="catalogCode_${id}" rows="5" class="mono">${raw}</textarea></div>
      </div></div>`;
  }).join('');
  document.getElementById('body-catalogs').innerHTML = `
    <div class="card">
      <div class="card-head"><h3><i class="fas fa-book-open"></i> الكتالوجات (${Object.keys(catalogs).length})</h3></div>
      ${cards || '<div class="empty">لا توجد كتالوجات</div>'}
      <div class="add-box green">
        <label>➕ كتالوج جديد</label>
        <input type="text" id="newCatalogName" placeholder="اسم الكتالوج">
        <textarea id="newCatalogCode" rows="4" class="mono" placeholder="&lt;div&gt;كود HTML...&lt;/div&gt;"></textarea>
        <button class="btn green" onclick="addCatalog()"><i class="fas fa-plus"></i> إضافة كتالوج</button>
      </div>
    </div>`;
}
window.addCatalog = function(){
  const n=document.getElementById('newCatalogName').value.trim();
  const c=document.getElementById('newCatalogCode').value;
  if(!n){ showToast('أدخل اسم الكتالوج', true); return; }
  db.ref(`${DB_PATH}/catalogs/${Date.now()}`).set({name:n, code:c}).then(()=>loadData(true));
};
window.updateCatalogName = function(id){ db.ref(`${DB_PATH}/catalogs/${id}/name`).set(document.getElementById('catalogName_'+id).value).then(()=>showToast('تم التحديث')); };
window.updateCatalogCode = function(id){ db.ref(`${DB_PATH}/catalogs/${id}/code`).set(document.getElementById('catalogCode_'+id).value).then(()=>showToast('تم التحديث')); };
window.deleteCatalog = function(id){ if(confirm('حذف الكتالوج؟')) db.ref(`${DB_PATH}/catalogs/${id}`).remove().then(()=>loadData(true)); };

/* ================= 10. SCHEDULE ================= */
function renderSchedule(){
  const sched = currentData.work_schedule||{};
  const days = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
  let html='';
  for(let i=0;i<=6;i++){
    const d = sched[i] || { active:false, s1_s:'09:00', s1_e:'17:00', s2_a:false, s2_s:'', s2_e:'' };
    html += `
    <div class="day-card">
      <div class="day-head"><input type="checkbox" id="dayActive_${i}" ${d.active?'checked':''}> ${days[i]}
        <span style="margin-right:auto"><label class="switch" style="width:42px;height:24px"><input type="checkbox" id="s2a_${i}" ${d.s2_a?'checked':''} onchange="toggleEvening(${i})"><span></span></label></span>
        <small style="color:var(--muted);font-weight:500">مسائي</small></div>
      <div class="time-row"><i class="fas fa-sun" style="color:var(--brand)"></i> <input type="time" id="s1s_${i}" value="${d.s1_s}"> <span>إلى</span> <input type="time" id="s1e_${i}" value="${d.s1_e}"></div>
      <div class="time-row" id="evening_${i}" style="${d.s2_a?'display:flex':'display:none'};margin-top:8px"><i class="fas fa-moon" style="color:#64748b"></i> <input type="time" id="s2s_${i}" value="${d.s2_s}"> <span>إلى</span> <input type="time" id="s2e_${i}" value="${d.s2_e}"></div>
    </div>`;
  }
  document.getElementById('body-schedule').innerHTML = `
    <div class="card">
      <div class="card-head"><h3><i class="fas fa-clock"></i> أوقات العمل الأسبوعية</h3><small>تظهر في تذييل الموقع وصفحة التواصل</small></div>
      ${html}
      <button class="btn" onclick="saveSchedule()"><i class="fas fa-floppy-disk"></i> حفظ أوقات العمل</button>
    </div>`;
}
window.toggleEvening = function(i){ const el=document.getElementById('evening_'+i); if(el) el.style.display = document.getElementById('s2a_'+i).checked ? 'flex':'none'; };
window.saveSchedule = function(){
  const sch={};
  for(let i=0;i<=6;i++){
    sch[i] = {
      active: document.getElementById('dayActive_'+i).checked,
      s1_s: document.getElementById('s1s_'+i).value,
      s1_e: document.getElementById('s1e_'+i).value,
      s2_a: document.getElementById('s2a_'+i).checked,
      s2_s: document.getElementById('s2s_'+i).value,
      s2_e: document.getElementById('s2e_'+i).value
    };
  }
  db.ref(`${DB_PATH}/work_schedule`).set(sch).then(()=>showToast('✅ تم حفظ أوقات العمل'));
};

/* ================= 11. POPUP ================= */
function renderPopup(){
  const d = currentData;
  document.getElementById('body-popup').innerHTML = `
    <div class="card">
      <div class="card-head"><h3><i class="fas fa-comment-dots"></i> فقاعة الترحيب</h3>
        <label class="switch"><input type="checkbox" id="popupEnabled" ${d.popup_enabled?'checked':''}><span></span></label></div>
      <div class="grid2">
        <div class="fld wide"><label>نص الفقاعة</label><input id="popupMessage" value="${escA(d.popup_message||'')}" placeholder="مثال: 🎁 عرض خاص هذا الأسبوع على التصاميم الخشبية"></div>
        <div class="fld"><label>مدة الظهور (ثانية)</label><input type="number" id="popupDuration" value="${d.popup_duration||8}"></div>
      </div>
      <button class="btn" style="margin-top:12px" onclick="savePopup()"><i class="fas fa-floppy-disk"></i> حفظ</button>
    </div>`;
}
window.savePopup = function(){
  db.ref(DB_PATH).update({
    popup_enabled: document.getElementById('popupEnabled').checked,
    popup_message: document.getElementById('popupMessage').value,
    popup_duration: parseInt(document.getElementById('popupDuration').value)||8
  }).then(()=>showToast('✅ تم الحفظ'));
};

/* ================= 12. MAINTENANCE ================= */
function renderMaintenance(){
  const d = currentData;
  document.getElementById('body-maintenance').innerHTML = `
    <div class="card" style="${d.maintenance_mode?'border-color:var(--bad);box-shadow:0 0 0 3px rgba(220,38,38,.08)':''}">
      <div class="card-head"><h3><i class="fas fa-shield-halved" style="${d.maintenance_mode?'color:var(--bad)':''}"></i> وضع الصيانة</h3>
        <label class="switch"><input type="checkbox" id="maintenanceMode" ${d.maintenance_mode?'checked':''}><span></span></label></div>
      <div class="grid2">
        <div class="fld wide"><label>عنوان الصيانة</label><input id="maintenanceTitle" value="${escA(d.maintenance_title||'')}" placeholder="الموقع في صيانة"></div>
        <div class="fld wide"><label>رسالة الصيانة</label><textarea id="maintenanceMsg" rows="2" placeholder="نعمل على تحسين تجربتك، سنعود قريباً">${escA(d.maintenance_message||'')}</textarea></div>
      </div>
      <hr class="sep">
      <div class="card-head" style="margin-bottom:8px"><small>⏱ تحديد مدة للصيانة (اختياري) — ينتهي تلقائياً ويعود الموقع</small></div>
      <div class="time-row"><input type="number" id="hoursInput" placeholder="ساعات" value="0" style="width:90px"><span>ساعة</span>
        <input type="number" id="minutesInput" placeholder="دقائق" value="0" style="width:90px"><span>دقيقة</span>
        <input type="number" id="secondsInput" placeholder="ثواني" value="0" style="width:90px"><span>ثانية</span></div>
      <button class="btn" style="margin-top:14px" onclick="saveMaintenance()"><i class="fas fa-floppy-disk"></i> حفظ</button>
    </div>`;
}
window.saveMaintenance = function(){
  const active = document.getElementById('maintenanceMode').checked;
  let until = null;
  if(active){
    const h=parseInt(document.getElementById('hoursInput').value)||0;
    const m=parseInt(document.getElementById('minutesInput').value)||0;
    const s=parseInt(document.getElementById('secondsInput').value)||0;
    const ms=(h*3600+m*60+s)*1000;
    if(ms>0) until = Date.now()+ms;
  }
  db.ref(DB_PATH).update({
    maintenance_mode: active,
    maintenance_title: document.getElementById('maintenanceTitle').value,
    maintenance_message: document.getElementById('maintenanceMsg').value,
    maintenance_until: until
  }).then(()=>{ showToast('✅ تم حفظ وضع الصيانة'); loadData(true); });
};

/* ================= تخصيص التصميم (CSS مخصص) ================= */
const CSS_DRAFT_KEY = 'bsm_custom_css_draft';
const CSS_PREVIEW_KEY = 'bsm_custom_css_preview';
const CSS_MAX_LEN = 150000;
const CSS_HISTORY_KEEP = 30;
function cssFmtDate(ts){ try{ return new Date(ts).toLocaleString('ar-SA',{dateStyle:'medium',timeStyle:'short'}); }catch(e){ return ''; } }
function renderDesign(){
  const c = currentData.custom_css || {};
  const enabled = c.enabled !== false && !!(c.css||'').trim();
  let draft = null; try{ draft = localStorage.getItem(CSS_DRAFT_KEY); }catch(e){}
  const value = (draft !== null && draft !== (c.css||'')) ? draft : (c.css||'');
  const hasDraft = draft !== null && draft !== (c.css||'');
  const hist = Object.entries(currentData.custom_css_history || {}).map(([k,v])=>({k, ...v})).sort((a,b)=>(b.savedAt||0)-(a.savedAt||0));
  document.getElementById('body-design').innerHTML = `
    <div class="card">
      <div class="card-head"><h3><i class="fas fa-paintbrush"></i> كود CSS المخصص</h3>
        <label class="switch" title="تشغيل/إيقاف الكود المخصص للزوار"><input type="checkbox" id="customCssEnabled" ${c.enabled!==false?'checked':''} onchange="toggleCustomCss(this.checked)"><span></span></label></div>
      <p style="margin:0 0 10px;color:var(--muted,#666);font-size:.85rem">
        الكود يُطبّق <b>فوق</b> ستايل الموقع الأصلي ولا يغيّره. امسح الكود أو أطفئ الزر ويرجع الموقع لشكله الأصلي فوراً.
        الحالة الآن: ${enabled ? '<b style="color:#16a34a">🟢 مفعّل عند الزوار</b>' : '<b style="color:#b91c1c">⚪ غير مفعّل</b>'}
        ${c.updatedAt ? ` — آخر نشر: ${cssFmtDate(c.updatedAt)}` : ''}
      </p>
      ${hasDraft ? '<p style="margin:0 0 8px;color:#b45309;font-size:.85rem">✏️ عندك تعديلات غير منشورة (محفوظة كمسودة على هذا الجهاز).</p>' : ''}
      <textarea id="customCssInput" dir="ltr" spellcheck="false" rows="18"
        style="width:100%;box-sizing:border-box;font-family:Consolas,Menlo,monospace;font-size:13px;line-height:1.5;direction:ltr;text-align:left;tab-size:2;white-space:pre;background:#0f172a;color:#e2e8f0;border-radius:10px;padding:12px;border:1px solid #334155"
        placeholder="/* مثال */\n.hero h1 { color: #b8860b; }\nbody { font-size: 17px; }">${String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}</textarea>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        <button class="btn" onclick="saveCustomCss()"><i class="fas fa-cloud-arrow-up"></i> حفظ ونشر للزوار</button>
        <button class="btn" style="background:#475569" onclick="previewCustomCss()"><i class="fas fa-eye"></i> معاينة (لك فقط)</button>
        <button class="btn" style="background:#64748b" onclick="discardCssDraft()"><i class="fas fa-rotate-left"></i> تجاهل التعديلات غير المنشورة</button>
      </div>
      <small style="display:block;margin-top:8px;color:var(--muted,#666)">💡 المعاينة تفتح الموقع بالكود الجديد في تبويب جديد بدون ما يشوفه أحد غيرك. CSS فقط — لا يُقبل JavaScript.</small>
    </div>
    <div class="card" style="margin-top:14px">
      <div class="card-head"><h3><i class="fas fa-clock-rotate-left"></i> سجل النسخ المنشورة</h3><small>آخر ${CSS_HISTORY_KEEP} نسخة</small></div>
      ${hist.length ? `<div style="display:flex;flex-direction:column;gap:6px">${hist.map((h,i)=>`
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border:1px solid #e5e7eb;border-radius:8px">
          <span>${i===0?'🟢 ':''}${cssFmtDate(h.savedAt)} — ${(h.css||'').length} حرف${(h.css||'').trim()?'':' (فارغ — الشكل الأصلي)'}</span>
          <span style="display:flex;gap:6px">
            <button class="btn" style="padding:4px 10px;background:#475569" onclick="loadCssVersion('${h.k}')"><i class="fas fa-pen"></i> تحميل للمحرر</button>
            <button class="btn" style="padding:4px 10px" onclick="restoreCssVersion('${h.k}')"><i class="fas fa-rotate-left"></i> استرجاع ونشر</button>
          </span>
        </div>`).join('')}</div>` : '<p style="color:var(--muted,#666);margin:0">لا توجد نسخ منشورة بعد.</p>'}
    </div>`;
  const ta = document.getElementById('customCssInput');
  ta.addEventListener('input', ()=>{ try{ localStorage.setItem(CSS_DRAFT_KEY, ta.value); }catch(e){} });
  ta.addEventListener('keydown', e=>{ if(e.key==='Tab'){ e.preventDefault(); const s=ta.selectionStart, en=ta.selectionEnd; ta.value=ta.value.slice(0,s)+'  '+ta.value.slice(en); ta.selectionStart=ta.selectionEnd=s+2; try{ localStorage.setItem(CSS_DRAFT_KEY, ta.value); }catch(_){} } });
}
function cssCheck(css){
  if(css.length > CSS_MAX_LEN) return 'الكود كبير جداً (الحد '+CSS_MAX_LEN+' حرف)';
  if(/<\s*\/?\s*(script|style|iframe)/i.test(css)) return 'الكود يحتوي على وسوم HTML — ضع كود CSS فقط بدون <style> أو <script>';
  if(/javascript\s*:|expression\s*\(/i.test(css)) return 'الكود يحتوي على JavaScript — غير مسموح';
  const open=(css.match(/\{/g)||[]).length, close=(css.match(/\}/g)||[]).length;
  if(open!==close) return 'عدد الأقواس { } غير متساوي ('+open+' فتح / '+close+' إغلاق) — راجع الكود';
  return null;
}
function publishCss(css, enabled, msg){
  const now = Date.now();
  const updates = {};
  updates[`${DB_PATH}/custom_css`] = { css, enabled, updatedAt: now };
  const hk = db.ref(`${DB_PATH}/custom_css_history`).push().key;
  updates[`${DB_PATH}/custom_css_history/${hk}`] = { css, savedAt: now };
  const old = Object.entries(currentData.custom_css_history || {}).sort((a,b)=>(b[1].savedAt||0)-(a[1].savedAt||0)).slice(CSS_HISTORY_KEEP-1);
  old.forEach(([k])=>{ updates[`${DB_PATH}/custom_css_history/${k}`] = null; });
  return db.ref().update(updates).then(()=>{ try{ localStorage.removeItem(CSS_DRAFT_KEY); }catch(e){} showToast(msg); loadData(true); })
    .catch(err=>showToast('❌ لم يتم الحفظ: '+err.message, true));
}
window.saveCustomCss = function(){
  const css = document.getElementById('customCssInput').value;
  const err = cssCheck(css); if(err){ showToast('⚠️ '+err, true); return; }
  publishCss(css, document.getElementById('customCssEnabled').checked, '✅ تم النشر — الموقع تحدّث عند كل الزوار');
};
window.previewCustomCss = function(){
  const css = document.getElementById('customCssInput').value;
  const err = cssCheck(css); if(err){ showToast('⚠️ '+err, true); return; }
  try{ localStorage.setItem(CSS_PREVIEW_KEY, css); }catch(e){ showToast('تعذّر حفظ المعاينة', true); return; }
  window.open('/?css_preview=1#home', '_blank');
};
window.discardCssDraft = function(){ try{ localStorage.removeItem(CSS_DRAFT_KEY); }catch(e){} renderDesign(); showToast('تمت إعادة المحرر للنسخة المنشورة'); };
window.toggleCustomCss = function(on){
  db.ref(`${DB_PATH}/custom_css/enabled`).set(on).then(()=>{ showToast(on?'🟢 تم تشغيل الكود المخصص':'⚪ تم إيقاف الكود المخصص — الموقع بشكله الأصلي'); loadData(true); })
    .catch(err=>showToast('❌ '+err.message, true));
};
window.loadCssVersion = function(k){
  const h = (currentData.custom_css_history||{})[k]; if(!h) return;
  document.getElementById('customCssInput').value = h.css || '';
  try{ localStorage.setItem(CSS_DRAFT_KEY, h.css || ''); }catch(e){}
  showToast('تم تحميل النسخة في المحرر — اضغط معاينة أو حفظ ونشر');
};
window.restoreCssVersion = function(k){
  const h = (currentData.custom_css_history||{})[k]; if(!h) return;
  publishCss(h.css || '', true, '✅ تم استرجاع النسخة ونشرها');
};

/* ================= صندوق المحادثات (chat_v1 — خاص بالمشرف) ================= */
const CHAT_ROOT = 'chat_v1';
let inboxTickets = {}, inboxOpenId = null, inboxMsgRef = null, inboxTicketsRef = null;
function inboxEsc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function inboxTime(ts){ try{ return new Date(ts).toLocaleString('ar-SA',{dateStyle:'short',timeStyle:'short'}); }catch(e){ return ''; } }
function renderInbox(){
  const online = !!(currentData.chat_admin_status && currentData.chat_admin_status.isOnline);
  document.getElementById('body-inbox').innerHTML = `
    <div class="card">
      <div class="card-head"><h3><i class="fas fa-inbox"></i> محادثات الزوار</h3>
        <label style="display:flex;align-items:center;gap:8px;font-size:.85rem">${online?'🟢 متصل للزوار':'⚪ غير متصل'}
          <span class="switch"><input type="checkbox" ${online?'checked':''} onchange="setAdminOnline(this.checked)"><span></span></span></label></div>
      <p style="margin:0 0 10px;color:var(--muted,#666);font-size:.85rem">🔒 المحادثات محمية: كل زائر يشوف محادثته فقط، وأنت تشوف الكل.</p>
      <div style="display:grid;grid-template-columns:minmax(220px,1fr) 2fr;gap:12px;min-height:420px">
        <div id="inboxList" style="border:1px solid #e5e7eb;border-radius:10px;overflow:auto;max-height:520px"><p style="padding:12px;color:#888">جاري التحميل...</p></div>
        <div id="inboxChat" style="border:1px solid #e5e7eb;border-radius:10px;display:flex;flex-direction:column;max-height:520px">
          <div style="margin:auto;color:#888;padding:20px">اختر محادثة من القائمة</div></div>
      </div>
    </div>`;
  if(inboxTicketsRef) inboxTicketsRef.off();
  inboxTicketsRef = db.ref(`${CHAT_ROOT}/tickets`);
  inboxTicketsRef.on('value', snap=>{ inboxTickets = snap.val() || {}; drawInboxList(); if(inboxOpenId) drawInboxHeader(); }, err=>{ const l=document.getElementById('inboxList'); if(l) l.innerHTML='<p style="padding:12px;color:#b91c1c">تعذّر التحميل: '+inboxEsc(err.message)+'</p>'; });
  if(inboxOpenId && inboxTickets[inboxOpenId]) openInboxTicket(inboxOpenId);
}
function drawInboxList(){
  const l = document.getElementById('inboxList'); if(!l) return;
  const arr = Object.entries(inboxTickets).map(([k,v])=>({k,...v})).sort((a,b)=>(b.lastMessageAt||0)-(a.lastMessageAt||0));
  if(!arr.length){ l.innerHTML='<p style="padding:12px;color:#888">لا توجد محادثات.</p>'; return; }
  l.innerHTML = arr.map(t=>`<div onclick="openInboxTicket('${inboxEsc(t.k)}')" style="padding:10px 12px;border-bottom:1px solid #f1f5f9;cursor:pointer;${t.k===inboxOpenId?'background:#fef3c7':''}">
      <div style="display:flex;justify-content:space-between;gap:6px"><b>${inboxEsc(t.visitorName||'زائر')}</b><small style="color:${t.status==='open'?'#16a34a':'#888'}">${t.status==='open'?'مفتوحة':'مغلقة'}</small></div>
      <small style="color:#888">${inboxTime(t.lastMessageAt||t.createdAt)}</small></div>`).join('');
}
function drawInboxHeader(){
  const t = inboxTickets[inboxOpenId]; const h = document.getElementById('inboxHead'); if(!t||!h) return;
  h.innerHTML = `<b>${inboxEsc(t.visitorName||'زائر')}</b> <small style="color:#888">${t.status==='open'?'مفتوحة':'مغلقة'}</small>
    <span style="margin-inline-start:auto;display:flex;gap:6px">
      <button class="btn" style="padding:4px 10px;background:#475569" onclick="setTicketStatus('${inboxEsc(inboxOpenId)}','${t.status==='open'?'closed':'open'}')">${t.status==='open'?'إغلاق':'إعادة فتح'}</button>
      <button class="btn" style="padding:4px 10px;background:#b45309" onclick="blockTicketVisitor('${inboxEsc(inboxOpenId)}')">حظر</button>
      <button class="btn" style="padding:4px 10px;background:#b91c1c" onclick="deleteTicket('${inboxEsc(inboxOpenId)}')">حذف</button></span>`;
}
window.openInboxTicket = function(id){
  inboxOpenId = id; drawInboxList();
  const c = document.getElementById('inboxChat'); if(!c) return;
  c.innerHTML = `<div id="inboxHead" style="display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid #e5e7eb"></div>
    <div id="inboxMsgs" style="flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:6px;background:#f8fafc"></div>
    <div style="display:flex;gap:6px;padding:10px;border-top:1px solid #e5e7eb">
      <input id="inboxReply" placeholder="اكتب ردك..." style="flex:1" onkeydown="if(event.key==='Enter'){event.preventDefault();sendInboxReply();}">
      <button class="btn" onclick="sendInboxReply()"><i class="fas fa-paper-plane"></i> إرسال</button></div>`;
  drawInboxHeader();
  if(inboxMsgRef) inboxMsgRef.off();
  inboxMsgRef = db.ref(`${CHAT_ROOT}/messages/${id}`).orderByChild('timestamp');
  inboxMsgRef.on('value', snap=>{
    const box = document.getElementById('inboxMsgs'); if(!box) return;
    const msgs = []; snap.forEach(ch=>{ msgs.push({k:ch.key, ...ch.val()}); });
    box.innerHTML = msgs.length ? msgs.map(m=>{ const mine = m.sender==='admin';
      return `<div style="align-self:${mine?'flex-start':'flex-end'};max-width:75%;background:${mine?'#fde68a':'#fff'};border:1px solid #e5e7eb;border-radius:10px;padding:6px 10px">
        <div style="font-size:.7rem;color:#888">${inboxEsc(m.senderName|| (mine?'الدعم':'زائر'))} · ${inboxTime(m.timestamp)}</div>
        <div style="white-space:pre-wrap">${inboxEsc(m.message)}</div></div>`; }).join('') : '<p style="color:#888">لا توجد رسائل.</p>';
    box.scrollTop = box.scrollHeight;
    const upd = {}; msgs.forEach(m=>{ if(m.sender==='visitor' && !m.read) upd[`${CHAT_ROOT}/messages/${id}/${m.k}/read`] = true; });
    if(Object.keys(upd).length) db.ref().update(upd).catch(()=>{});
  });
};
window.sendInboxReply = function(){
  const inp = document.getElementById('inboxReply'); const text = (inp.value||'').trim(); if(!text || !inboxOpenId) return;
  const now = Date.now();
  const data = { id: String(now), sender:'admin', senderName: currentData.chat_widget_title || 'خدمة العملاء', message: text, timestamp: now, read:false };
  db.ref(`${CHAT_ROOT}/messages/${inboxOpenId}`).push(data)
    .then(()=>db.ref(`${CHAT_ROOT}/tickets/${inboxOpenId}`).update({ lastMessageAt: now }))
    .then(()=>{ inp.value=''; }).catch(err=>showToast('❌ '+err.message, true));
};
window.setTicketStatus = function(id, st){ db.ref(`${CHAT_ROOT}/tickets/${id}/status`).set(st).catch(err=>showToast('❌ '+err.message,true)); };
window.deleteTicket = function(id){
  if(!confirm('حذف المحادثة نهائياً؟ لا يمكن التراجع.')) return;
  db.ref().update({ [`${CHAT_ROOT}/tickets/${id}`]:null, [`${CHAT_ROOT}/messages/${id}`]:null })
    .then(()=>{ if(inboxMsgRef) inboxMsgRef.off(); inboxOpenId=null; renderInbox(); showToast('تم حذف المحادثة'); })
    .catch(err=>showToast('❌ '+err.message,true));
};
window.blockTicketVisitor = function(id){
  const t = inboxTickets[id]; if(!t) return;
  const reason = prompt('سبب الحظر:', 'إزعاج'); if(reason===null) return;
  db.ref(`${DB_PATH}/blocked_list/list`).transaction(list=>{ list = Array.isArray(list)?list:(list?Object.values(list):[]); list.push({ visitor_id: t.visitorId||'', name: t.visitorName||'', reason, at: Date.now() }); return list; })
    .then(()=>{ db.ref(`${CHAT_ROOT}/tickets/${id}/status`).set('closed'); showToast('🚫 تم حظر الزائر'); })
    .catch(err=>showToast('❌ '+err.message,true));
};
window.setAdminOnline = function(on){
  db.ref(`${DB_PATH}/chat_admin_status`).set({ isOnline: !!on, lastChanged: Date.now() }).then(()=>{ showToast(on?'🟢 صرت متصل للزوار':'⚪ صرت غير متصل'); loadData(true); })
    .catch(err=>showToast('❌ '+err.message,true));
};

/* ================= الحماية والنسخ الاحتياطي ================= */
function renderSecurity(){
  let last = null; try{ last = localStorage.getItem('bsm_last_backup'); }catch(e){}
  document.getElementById('body-security').innerHTML = `
    <div class="card">
      <div class="card-head"><h3><i class="fas fa-lock"></i> حالة الحماية</h3></div>
      <ul style="margin:0;padding-inline-start:18px;line-height:2">
        <li>✅ تعديل الموقع لحسابك فقط — أي محاولة من غيرك تُرفض من Firebase نفسه</li>
        <li>✅ الزوار: تصفح + مشاهدة +1 + تقييم 1-5 + دردشة فقط (بدون مسح أو تعديل)</li>
        <li>✅ محادثات الزوار خاصة: كل زائر يرى محادثته فقط</li>
        <li>✅ بيانات الزيارات القديمة نُقلت لمكان خاص لا يراه أحد غيرك</li>
        <li>✅ صلاحية التعديل مربوطة بحسابك أنت بالذات — حتى لو أحد سوّى حساب ما يقدر يلمس شي</li>
      </ul>
    </div>
    <div class="card" style="margin-top:14px">
      <div class="card-head"><h3><i class="fas fa-download"></i> نسخة احتياطية</h3></div>
      <p style="margin:0 0 10px;color:var(--muted,#666);font-size:.85rem">تنزّل ملف فيه كل محتوى الموقع + المحادثات. احتفظ فيه بمكان آمن. ننصح بنسخة كل أسبوع.
        ${last?`<br>آخر نسخة من هذا الجهاز: <b>${inboxTime(+last)}</b>`:''}</p>
      <button class="btn" onclick="downloadFullBackup()"><i class="fas fa-download"></i> تنزيل نسخة احتياطية الآن</button>
    </div>`;
}
window.downloadFullBackup = async function(){
  try{
    showToast('جاري تجهيز النسخة...');
    const [site, chat, priv] = await Promise.all([
      db.ref(DB_PATH).once('value'), db.ref(CHAT_ROOT).once('value'), db.ref('private_v28').once('value').catch(()=>null)]);
    const data = { exported_at: new Date().toISOString(), [DB_PATH]: site.val(), [CHAT_ROOT]: chat.val(), private_v28: priv ? priv.val() : null };
    const blob = new Blob([JSON.stringify(data, null, 1)], {type:'application/json'});
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = 'basmma_backup_' + new Date().toISOString().slice(0,10) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    try{ localStorage.setItem('bsm_last_backup', String(Date.now())); }catch(e){}
    showToast('✅ تم تنزيل النسخة الاحتياطية'); renderSecurity();
  }catch(err){ showToast('❌ '+err.message, true); }
};

/* ================= 13. CHAT ================= */
function renderChat(){
  const d = currentData;
  document.getElementById('body-chat').innerHTML = `
    <div class="card">
      <div class="card-head"><h3><i class="fas fa-comments"></i> دردشة الموقع</h3>
        <label class="switch"><input type="checkbox" id="chatEnabled" ${d.chat_enabled!==false?'checked':''}><span></span></label></div>
      <div class="grid2">
        <div class="fld wide"><label>اسم خدمة العملاء</label><input id="chatWidgetTitle" value="${escA(d.chat_widget_title||'')}" placeholder="خدمة العملاء"></div>
        <div class="fld wide"><label>رسالة الترحيب (تظهر لأول زيارة)</label><input id="chatWelcomeMsg" value="${escA(d.chat_welcome_msg||'')}" placeholder="مرحباً! كيف يمكنني مساعدتك؟"></div>
        <div class="fld wide"><label>رسالة عدم الاتصال</label><input id="chatOfflineMsg" value="${escA(d.chat_offline_msg||'')}" placeholder="المشرف غير متصل حالياً"></div>
      </div>
      <button class="btn" style="margin-top:12px" onclick="saveChat()"><i class="fas fa-floppy-disk"></i> حفظ</button>
      <div class="hint">💬 المحادثات نفسها تُدار من نظام التذاكر: <b>chat_tickets / chat_messages</b> — لم يتم تغيير أي مسار.</div>
    </div>`;
}
window.saveChat = function(){
  db.ref(DB_PATH).update({
    chat_enabled: document.getElementById('chatEnabled').checked,
    chat_widget_title: document.getElementById('chatWidgetTitle').value,
    chat_welcome_msg: document.getElementById('chatWelcomeMsg').value,
    chat_offline_msg: document.getElementById('chatOfflineMsg').value
  }).then(()=>showToast('✅ تم الحفظ'));
};
