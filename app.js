// NOTE: Storage (file uploads) is left out on purpose — it is the one Firebase product that
// requires upgrading to the paid Blaze plan (a card on file). Everything below runs on the
// free Spark plan: Authentication, Firestore and Hosting never require billing. Materials are
// shared as a link (Google Drive, YouTube, etc.) instead of an uploaded file. See README.md
// "Дараа нь нэмж болох зүйлс" for how to add real file storage back in later.
import { app, auth, googleProvider, db } from "./firebase-config.js";
import {
  onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  signInWithPopup, signInWithRedirect, signOut, updateProfile, sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";
import {
  collection, collectionGroup, doc, getDoc, getDocs, setDoc, addDoc, deleteDoc, updateDoc, deleteField,
  query, orderBy, onSnapshot, writeBatch, serverTimestamp, limit, getCountFromServer
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";

function $(id){ return document.getElementById(id); }
function store(k, v){
  try{ if(v===undefined) return localStorage.getItem(k); localStorage.setItem(k, v); }catch(e){ return null; }
}

/* ================= i18n ================= */
var DICT = {
  mn:{
    nav_home:"Нүүр", nav_materials:"Материал", nav_events:"Хуваарь", nav_tips:"Арга зүй", nav_grades:"Дүн", nav_login:"Нэвтрэх",
    hero_title:"Багш нарын хамтын сан", hero_lead:"МГС 32-ийн багш нар хичээлийн материал хуваалцаж, сургалтын хуваарь үзэж, арга зүйн зөвлөгөө авах нэгдсэн орон зай.",
    hero_cta1:"Материал үзэх", hero_cta2:"Нэвтрэх / Бүртгүүлэх",
    seed_title:"Анхны тохиргоо", seed_desc:"Өгөгдлийн сан хоосон байна. Жишээ материал, эвент, зөвлөгөө болон 24 ангийн сурагчийн жагсаалтыг нэг товчоор үүсгэнэ үү.", seed_btn:"Жишээ өгөгдөл үүсгэх",
    stat_materials:"Хичээлийн материал", stat_teachers:"Бүртгэлтэй багш", stat_events:"Ойрын эвент", stat_students:"Суралцагч",
    eyebrow_latest:"ШИНЭ", latest_materials_h:"Сүүлд нэмэгдсэн материал", see_all_materials:"Бүх материал үзэх →",
    eyebrow_events:"ОЙРХОН", upcoming_events_h:"Ойрын эвентүүд",
    eyebrow_tips:"АРГА ЗҮЙ", tips_h:"Санал болгох зөвлөгөө",
    eyebrow_materials:"САН", materials_h:"Хичээлийн материал", add_material:"+ Материал нэмэх", search_ph:"Гарчиг, багшийн нэрээр хайх...",
    eyebrow_events2:"ХУВААРЬ", events_h:"Сургалт, эвент, нээлттэй хичээл", add_event:"+ Эвент нэмэх", clear_filter:"Шүүлтүүр арилгах",
    eyebrow_tips2:"АРГА ЗҮЙ", tips_h2:"Арга зүйн зөвлөгөө", add_tip:"+ Зөвлөгөө нэмэх",
    f_name:"Нэр", f_email:"И-мэйл", f_subject:"Хичээл", f_subject_teach:"Зааж буй хичээл", f_pass:"Нууц үг", f_homeroom:"Хариуцсан анги", f_homeroom_opt:"Хариуцсан анги (сонголттой)",
    f_title:"Гарчиг", f_grade:"Анги", f_link:"Материалын холбоос (Google Drive, YouTube г.м.)", f_type:"Төрөл", f_date:"Огноо", f_time:"Цаг", f_place:"Байршил", f_desc:"Тайлбар", f_desc_opt:"Товч тайлбар (сонголттой)", f_excerpt:"Товч агуулга", f_body:"Бүтэн агуулга",
    send:"→",
    auth_welcome:"Тавтай морил", auth_sub:"Багшийн системд нэвтрэх эсвэл шинээр бүртгүүлнэ үү",
    tab_login:"Нэвтрэх", tab_signup:"Бүртгүүлэх", google_btn:"Google-ээр үргэлжлүүлэх", or:"эсвэл",
    login_btn:"Нэвтрэх", signup_btn:"Бүртгүүлэх", forgot_pw:"Нууц үгээ мартсан уу?",
    auth_note:"Анхны бүртгүүлсэн хэрэглэгч автоматаар админ болно. Бусад бүртгэл админы зөвшөөрлөөр идэвхжинэ.",
    sign_out:"Гарах", save_profile:"Хадгалах",
    eyebrow_grades:"ДҮНГИЙН СИСТЕМ", grades_h:"Ангийн дүн, автомат зэрэглэл", grades_locked:"Дүн оруулж, автомат зэрэглэл харахын тулд нэвтэрнэ үү.", grades_noclass:"Танд одоогоор хариуцсан анги байхгүй тул дүн оруулах эрхгүй байна. Админаас анги оноолгоно уу.",
    rank:"Зэрэглэл", student:"Суралцагч", average:"Дундаж", add_student:"+ Сурагч нэмэх", student_name_ph:"Сурагчийн нэр", export_csv:"CSV татах",
    add_material_title:"Материал нэмэх", add_event_title:"Эвент нэмэх", add_tip_title:"Зөвлөгөө нэмэх", edit_material_title:"Материал засах", edit_event_title:"Эвент засах", edit_tip_title:"Зөвлөгөө засах", edit_:"Засах",
    grades_pending:"Таны бүртгэл админы зөвшөөрлийг хүлээж байна. Зөвшөөрсний дараа дүн оруулах боломжтой болно.",
    cancel:"Болих", save:"Хадгалах", close:"Хаах", delete_:"Устгах",
    admin_h:"Багш нарын удирдлага", admin_hint:"Багшийн эрх (админ / багш) болон хариуцсан ангийг эндээс тохируулна. Өөрчлөлт шууд хадгалагдана.",
    footer:"© МГС 32 · Багш нарын хамтын сан",
    ai_name:"МГС AI Зөвлөх", ai_status:"● Онлайн",
    chip_plan:"🗓️ Хичээл төлөвлөх", chip_upload:"📎 Материал байршуулах", chip_grade:"📊 Дүн оруулах заавар", chat_ph:"Асуух зүйлээ бичнэ үү..."
  },
  en:{
    nav_home:"Home", nav_materials:"Materials", nav_events:"Schedule", nav_tips:"Guidance", nav_grades:"Grades", nav_login:"Sign in",
    hero_title:"A shared space for teachers", hero_lead:"Where MGS 32 teachers share lesson materials, check the training schedule, and get teaching guidance.",
    hero_cta1:"Browse materials", hero_cta2:"Sign in / Register",
    seed_title:"First-time setup", seed_desc:"The database is empty. Create sample materials, events, guidance and a 24-class student roster with one click.", seed_btn:"Seed demo data",
    stat_materials:"Lesson materials", stat_teachers:"Registered teachers", stat_events:"Upcoming events", stat_students:"Students",
    eyebrow_latest:"NEW", latest_materials_h:"Recently added materials", see_all_materials:"See all materials →",
    eyebrow_events:"COMING UP", upcoming_events_h:"Upcoming events",
    eyebrow_tips:"GUIDANCE", tips_h:"Featured guidance",
    eyebrow_materials:"LIBRARY", materials_h:"Lesson materials", add_material:"+ Add material", search_ph:"Search by title or teacher...",
    eyebrow_events2:"SCHEDULE", events_h:"Trainings, events & open lessons", add_event:"+ Add event", clear_filter:"Clear filters",
    eyebrow_tips2:"GUIDANCE", tips_h2:"Teaching guidance", add_tip:"+ Add guidance",
    f_name:"Name", f_email:"Email", f_subject:"Subject", f_subject_teach:"Subject you teach", f_pass:"Password", f_homeroom:"Homeroom class", f_homeroom_opt:"Homeroom class (optional)",
    f_title:"Title", f_grade:"Grade", f_link:"Material link (Google Drive, YouTube, etc.)", f_type:"Type", f_date:"Date", f_time:"Time", f_place:"Place", f_desc:"Description", f_desc_opt:"Short description (optional)", f_excerpt:"Summary", f_body:"Full content",
    send:"→",
    auth_welcome:"Welcome", auth_sub:"Sign in to the teacher system, or create a new account",
    tab_login:"Sign in", tab_signup:"Register", google_btn:"Continue with Google", or:"or",
    login_btn:"Sign in", signup_btn:"Register", forgot_pw:"Forgot your password?",
    auth_note:"The very first account registered automatically becomes admin. Every other account is activated by an admin.",
    sign_out:"Sign out", save_profile:"Save",
    eyebrow_grades:"GRADEBOOK", grades_h:"Class grades & automatic ranking", grades_locked:"Sign in to enter grades and see automatic rankings.", grades_noclass:"You have no homeroom class yet, so you cannot enter grades. Ask an admin to assign one.",
    rank:"Rank", student:"Student", average:"Average", add_student:"+ Add student", student_name_ph:"Student name", export_csv:"Download CSV",
    add_material_title:"Add material", add_event_title:"Add event", add_tip_title:"Add guidance", edit_material_title:"Edit material", edit_event_title:"Edit event", edit_tip_title:"Edit guidance", edit_:"Edit",
    grades_pending:"Your account is waiting for admin approval. You will be able to enter grades once it is approved.",
    cancel:"Cancel", save:"Save", close:"Close", delete_:"Delete",
    admin_h:"Teacher management", admin_hint:"Set each teacher's role (admin / teacher) and homeroom class here. Changes save immediately.",
    footer:"© MGS 32 · A shared space for teachers",
    ai_name:"MGS AI Advisor", ai_status:"● Online",
    chip_plan:"🗓️ Plan a lesson", chip_upload:"📎 Upload material", chip_grade:"📊 How to enter grades", chat_ph:"Ask anything..."
  }
};
var TITLES = {
  home:{mn:"МГС 32 Платформ", en:"MGS 32 Platform"},
  materials:{mn:"Материал — МГС 32", en:"Materials — MGS 32"},
  events:{mn:"Хуваарь — МГС 32", en:"Schedule — MGS 32"},
  tips:{mn:"Арга зүй — МГС 32", en:"Guidance — MGS 32"},
  grades:{mn:"Дүн — МГС 32", en:"Grades — MGS 32"},
  login:{mn:"Нэвтрэх — МГС 32", en:"Sign in — MGS 32"}
};
var SUBJECT_EN = {"Монгол хэл":"Mongolian","Математик":"Mathematics","Физик":"Physics","Хими":"Chemistry","Биологи":"Biology","Англи хэл":"English","Түүх":"History","Нийгэм":"Social studies","Мэдээлэл зүй":"Computer science","Биеийн тамир":"Physical education","Дүрслэх урлаг":"Art","Хөгжим":"Music"};
var TYPE_EN = {"Сургалт":"Training","Семинар":"Seminar","Нээлттэй хичээл":"Open lesson"};

var lang = store('mgs-lang')==='en' ? 'en' : 'mn';
function L(mn, en){ return lang==='mn' ? mn : en; }
function trSubject(v){ return lang==='en' ? (SUBJECT_EN[v]||v) : v; }
function trType(v){ return lang==='en' ? (TYPE_EN[v]||v) : v; }
function gradeLabel(g){ return lang==='mn' ? (g+'-р анги') : ('Grade '+g); }

function setLang(l){
  lang = (l==='en') ? 'en' : 'mn';
  store('mgs-lang', lang);
  document.documentElement.lang = lang;
  var tt = TITLES[window.PAGE||'home']; if(tt) document.title = tt[lang];
  document.querySelectorAll('.lang-switch button').forEach(function(b){ b.classList.toggle('active', b.dataset.lang===lang); });
  document.querySelectorAll('[data-i18n]').forEach(function(el){ var k=el.getAttribute('data-i18n'); if(DICT[lang][k]!==undefined) el.textContent = DICT[lang][k]; });
  document.querySelectorAll('[data-i18n-ph]').forEach(function(el){ var k=el.getAttribute('data-i18n-ph'); if(DICT[lang][k]!==undefined) el.placeholder = DICT[lang][k]; });
  document.querySelectorAll('[data-i18n-label]').forEach(function(el){ var k=el.getAttribute('data-i18n-label'); if(DICT[lang][k]!==undefined){ el.setAttribute('aria-label', DICT[lang][k]); el.setAttribute('title', DICT[lang][k]); } });
  fillFilterSelects();
  renderAll();
}

/* ================= Constants ================= */
var SUBJECTS = ["Монгол хэл","Математик","Физик","Хими","Биологи","Англи хэл","Түүх","Нийгэм","Мэдээлэл зүй","Биеийн тамир","Дүрслэх урлаг","Хөгжим"];
var GRADES = [1,2,3,4,5,6,7,8,9,10,11,12];
var SECTIONS = ["А","Б"];
var CLASSES = []; GRADES.forEach(function(g){ SECTIONS.forEach(function(s){ CLASSES.push(g+s); }); });
var GRADE_SUBJECTS = ["Монгол хэл","Математик","Англи хэл"];

var SEED_GIVEN = ["Бат-Эрдэнэ","Сараа","Ганболд","Оюунчимэг","Мөнхбат","Сарангэрэл","Энхжин","Болормаа","Жавхлан","Ариунаа","Батзориг","Нарантуяа","Эрдэнэбат","Цэцэгмаа","Ганзориг","Тэмүүлэн","Номин","Санчир","Хулан","Дөлгөөн"];
var SEED_SURNAME = ["Пүрэв","Дорж","Ганбат","Цэрэн","Лхагва","Нямаа","Батбаяр","Чулуун","Дамба","Содном","Жамъян","Балдан"];
function seedRand(seed){ var s = seed; return function(){ s = (s*9301+49297)%233280; return s/233280; }; }
var rnd = seedRand(7);
function pick(a){ return a[Math.floor(rnd()*a.length)]; }
function pad(n,l){ n=''+n; while(n.length<l) n='0'+n; return n; }

var SEED_MATERIALS = [
  {title_mn:'7-р ангийн геометр — гурвалжны тэнцэх шинж', title_en:'Grade 7 geometry — triangle congruence', subject:'Математик', grade:'7', ext:'docx', authorName:'Б.Ганзориг', date:'2026-11-18', body:'Энэ материал нь гурвалжны тэнцэх 3 шинжийг жишээ бодлогоор тайлбарласан 45 минутын хичээлийн төлөвлөгөө.'},
  {title_mn:'Англи хэл 5-р анги — Present Simple слайд', title_en:'Grade 5 English — Present Simple slides', subject:'Англи хэл', grade:'5', ext:'pptx', authorName:'Д.Сарангэрэл', date:'2026-11-15', body:'Present Simple цагийн дүрэм, жишээ өгүүлбэр, бие даалтын дасгалууд.'},
  {title_mn:'Биологи 9-р анги — Эсийн бүтэц видео хичээл', title_en:'Grade 9 biology — cell structure video', subject:'Биологи', grade:'9', ext:'mp4', authorName:'Г.Оюунчимэг', date:'2026-11-12', body:'Эсийн бүтэц, эрхтэнцэрүүдийн үүргийг тайлбарласан 12 минутын видео хичээл.'},
  {title_mn:'Монгол хэл 3-р анги — Үгийн сангийн даалгавар', title_en:'Grade 3 Mongolian — vocabulary worksheet', subject:'Монгол хэл', grade:'3', ext:'pdf', authorName:'Н.Төмөрбаатар', date:'2026-11-10', body:'Шинэ үгийн сан дадлагажуулах 20 дасгал.'},
  {title_mn:'Физик 11-р анги — Ньютоны хуулиуд лаборатори', title_en:"Grade 11 physics — Newton's laws lab", subject:'Физик', grade:'11', ext:'docx', authorName:'Б.Ганзориг', date:'2026-11-08', body:'Ньютоны 3 хуулийг туршилтаар баталгаажуулах лабораторийн ажлын заавар.'},
  {title_mn:'Мэдээлэл зүй 8-р анги — Scratch хөтөлбөрлөлт', title_en:'Grade 8 CS — Scratch programming', subject:'Мэдээлэл зүй', grade:'8', ext:'pptx', authorName:'Э.Мөнхбат', date:'2026-11-05', body:'Scratch орчинд анимэйшн зохиох алхам алхмын зааварчилгаа.'},
  {title_mn:'Түүх 10-р анги — Их Монгол улс дасгал', title_en:'Grade 10 history — Mongol Empire worksheet', subject:'Түүх', grade:'10', ext:'pdf', authorName:'С.Батзориг', date:'2026-11-02', body:'Их Монгол улсын үүсэл, тэлэлтийн тухай бодлого даалгаврууд.'},
  {title_mn:'Хими 12-р анги — Органик нэгдлийн нэршил', title_en:'Grade 12 chemistry — organic nomenclature', subject:'Хими', grade:'12', ext:'docx', authorName:'Г.Оюунчимэг', date:'2026-10-29', body:'Органик нэгдлийн IUPAC нэршлийн дүрэм, жишээнүүд.'},
  {title_mn:'Дүрслэх урлаг 2-р анги — Өнгө холих дасгал', title_en:'Grade 2 art — color mixing activity', subject:'Дүрслэх урлаг', grade:'2', ext:'pdf', authorName:'Д.Сарангэрэл', date:'2026-10-26', body:'Үндсэн 3 өнгийг холиулж шинэ өнгө гаргах дасгал.'}
];
var SEED_EVENTS = [
  {title_mn:'Идэвхжүүлэх арга зүйн сургалт', title_en:'Active-learning methodology training', type:'Сургалт', date:'2026-12-02', time:'14:00', place:'Хурлын танхим', desc_mn:'Сурагчдыг идэвхжүүлэх интерактив аргуудын практик сургалт.', desc_en:'A hands-on training on interactive methods to engage students.'},
  {title_mn:'Нээлттэй хичээл — Физик 11А', title_en:'Open lesson — Physics 11A', type:'Нээлттэй хичээл', date:'2026-12-05', time:'10:30', place:'202 танхим', desc_mn:'Ньютоны хуулийн лабораторийн нээлттэй хичээл.', desc_en:"An open lesson covering a Newton's laws lab."},
  {title_mn:'Үнэлгээний шинэ аргачлал семинар', title_en:'New assessment methods seminar', type:'Семинар', date:'2026-12-10', time:'15:00', place:'Хурлын танхим', desc_mn:'Форматив үнэлгээг хэрхэн үр дүнтэй ашиглах тухай семинар.', desc_en:'A seminar on using formative assessment effectively.'},
  {title_mn:'Digital tool — Canva сургалт', title_en:'Digital tools — Canva workshop', type:'Сургалт', date:'2026-12-14', time:'13:00', place:'Компьютерийн анги', desc_mn:'Хичээлийн материал Canva-гаар хийх практик сургалт.', desc_en:'A practical workshop on designing lesson materials in Canva.'},
  {title_mn:'Нээлттэй хичээл — Монгол хэл 3Б', title_en:'Open lesson — Mongolian 3B', type:'Нээлттэй хичээл', date:'2026-12-18', time:'09:00', place:'301 танхим', desc_mn:'Үгийн сангийн хичээлийн нээлттэй хичээл.', desc_en:'An open lesson on vocabulary building.'},
  {title_mn:'Эцэг эхийн зөвлөгөөн', title_en:'Parent-teacher conference', type:'Семинар', date:'2026-12-20', time:'17:00', place:'Их танхим', desc_mn:'Хагас жилийн сурлагын амжилт, цаашдын төлөвлөгөөг хэлэлцэнэ.', desc_en:'Discussing mid-year progress and plans going forward.'}
];
var SEED_TIPS = [
  {title_mn:'Хичээлийг 3 алхмаар төлөвлөх', title_en:'Planning a lesson in 3 steps', excerpt_mn:'Зорилго, үйл ажиллагаа, үнэлгээг хэрхэн уялдуулах вэ.', excerpt_en:'How to align objectives, activities and assessment.', body_mn:'Хичээлийг төлөвлөхдөө эхлээд тодорхой, хэмжиж болохуйц зорилго тавих хэрэгтэй. Дараа нь уг зорилгод хүрэх идэвхтэй үйл ажиллагааг сонгоно. Эцэст нь богино үнэлгээ нэмж өгснөөр хичээл бүрэн бүтэн болно.', author:'Арга зүйн баг', date:'2026-11-01'},
  {title_mn:'Ангид хуваагдал бага сурагчидтай ажиллах', title_en:'Supporting struggling students in class', excerpt_mn:'Дифференциал заах аргын энгийн 4 техник.', excerpt_en:'Four simple differentiated-teaching techniques.', body_mn:'Даалгаврын төвшинг хуваах, нэмэлт сорилтот даалгавар өгөх, хосоор ажиллуулах, богино давтамжтай санамж ашиглах зэрэг нь үр дүнтэй.', author:'Б.Ганзориг', date:'2026-10-20'},
  {title_mn:'Ангийн дүрэм журмыг эхний долоо хоногт тогтоох', title_en:'Setting classroom norms in week one', excerpt_mn:'Жилийн эхэнд тогтвортой орчин бий болгох жор.', excerpt_en:'A recipe for a stable classroom from day one.', body_mn:'Эхний долоо хоногт сурагчидтай хамтран энгийн дүрэм гаргаж, ил тод газар байрлуулах нь жилийн турш сахилга батыг дэмждэг.', author:'Э.Мөнхбат', date:'2026-10-11'},
  {title_mn:'Формативийн үнэлгээг хичээл болгонд ашиглах', title_en:'Using formative assessment every lesson', excerpt_mn:'Хичээл бүрийн төгсгөлд 2 минутын шалгалт.', excerpt_en:'A 2-minute check at the end of every lesson.', body_mn:'Хичээлийн төгсгөлд "гарах тасалбар" хэлбэрээр 1-2 асуулт тавьж, ойлголтыг шуурхай хэмжих нь дараагийн хичээлийг төлөвлөхөд тустай.', author:'Г.Оюунчимэг', date:'2026-09-28'},
  {title_mn:'Гэрийн даалгаврыг чанартай болгох', title_en:'Making homework more meaningful', excerpt_mn:'Их хэмжээнээс илүү зорилготой даалгавар.', excerpt_en:'Purposeful homework beats large quantities.', body_mn:'Гэрийн даалгаврыг хэмжээгээр бус, зорилготойгоор өгөх нь чухал — ангид сурсан зүйлийг гүнзгийрүүлэх 1-2 даалгавар хангалттай байдаг.', author:'Арга зүйн баг', date:'2026-09-15'},
  {title_mn:'Эцэг эхтэй харилцах 3 зарчим', title_en:'Three principles for parent communication', excerpt_mn:'Итгэлцэл бий болгох энгийн зан үйл.', excerpt_en:'Simple habits that build trust.', body_mn:'Эерэг мэдээг сөрөг мэдээнээс түрүүлж хэлэх, тодорхой жишээ дурдах, цаашдын алхмыг хамтран төлөвлөх нь эцэг эхийн итгэлийг нэмэгдүүлдэг.', author:'Д.Сарангэрэл', date:'2026-09-02'}
];

/* ================= App state ================= */
var MATERIALS = [], EVENTS = [], TIPS = [], USERS = [], STATS = null;
var currentProfile = null; // {uid,name,email,subject,cls,role}
var authResolved = false, authGen = 0;
var studentsCache = {}; // classId -> [ {id, name, scores} ]

function T(key){ return DICT[lang][key] !== undefined ? DICT[lang][key] : (DICT.mn[key] || key); }
function toast(msg){
  var el = $('toast'); if(!el) return; el.textContent = msg; el.classList.add('show');
  clearTimeout(window.__t); window.__t = setTimeout(function(){ el.classList.remove('show'); }, 3200);
}
function todayStr(){ var d = new Date(); return d.getFullYear()+'-'+pad(d.getMonth()+1,2)+'-'+pad(d.getDate(),2); }
function initials(name){ var p=(name||'? ?').split(' '); return (p[0][0]||'')+(p[1]?p[1][0]:''); }
function esc(s){ return (s==null?'':''+s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function escUrl(s){ s=(s==null?'':''+s).trim(); return /^https?:\/\//i.test(s) ? s.replace(/"/g,'%22') : '#'; }
function isAdmin(){ return !!(currentProfile && currentProfile.role==='admin'); }
// Accounts created before the approval flow have no `approved` field and count as approved.
function isApproved(){ return !!(currentProfile && (currentProfile.role==='admin' || currentProfile.approved!==false)); }
function fillSelect(sel, items, placeholder, labelFn){
  if(!sel) return;
  var prev = sel.value;
  sel.innerHTML='';
  if(placeholder){ var o0=document.createElement('option'); o0.value=''; o0.textContent=placeholder; sel.appendChild(o0); }
  items.forEach(function(v){ var o=document.createElement('option'); o.value=v; o.textContent=labelFn?labelFn(v):v; sel.appendChild(o); });
  if(prev!=='' && items.indexOf(prev)>-1) sel.value = prev;
}
// Shows a visible banner when Firestore is unreachable / rules are not deployed, instead of failing silently.
var dbErrShown = false;
function dbError(err){
  console.error('Firestore error', err);
  var code = (err && err.code) || '';
  if(dbErrShown || (code!=='permission-denied' && code!=='failed-precondition' && code!=='unavailable' && code!=='not-found')) return;
  dbErrShown = true;
  var bar = document.createElement('div'); bar.className = 'db-error'; bar.setAttribute('role','alert');
  bar.textContent = code==='permission-denied'
    ? L('Өгөгдлийн сангийн дүрэм (Firestore rules) хандахыг зөвшөөрөхгүй байна. README-ийн «Firestore дүрэм» хэсгийн дагуу firestore.rules-ийг байршуулна уу.', 'Firestore security rules are blocking access. Deploy firestore.rules as described in the README.')
    : L('Firestore өгөгдлийн сан руу холбогдож чадсангүй. Firebase Console дээр Firestore Database үүсгэсэн эсэх, интернэт холболтоо шалгана уу.', 'Could not reach the Firestore database. Check that Firestore is created in the Firebase Console and that you are online.');
  document.body.insertBefore(bar, document.body.firstChild);
}

/* ================= Theme ================= */
function currentTheme(){
  var t = document.documentElement.getAttribute('data-theme'); if(t) return t;
  return (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
}
function updateThemeBtn(){ var b=$('theme-btn'); if(b) b.textContent = currentTheme()==='dark' ? '☀' : '☾'; }
function toggleTheme(){
  var next = currentTheme()==='dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next); store('mgs-theme', next); updateThemeBtn();
}

/* ================= Header / footer / chat widget (shared across every page) ================= */
var NAV_ITEMS = [
  {view:'home', href:'index.html', key:'nav_home', label:'Нүүр'},
  {view:'materials', href:'materials.html', key:'nav_materials', label:'Материал'},
  {view:'events', href:'events.html', key:'nav_events', label:'Хуваарь'},
  {view:'tips', href:'tips.html', key:'nav_tips', label:'Арга зүй'},
  {view:'grades', href:'grades.html', key:'nav_grades', label:'Дүн'}
];
function navLinksHtml(){
  return NAV_ITEMS.map(function(n){
    return '<a data-view="'+n.view+'" href="'+n.href+'" data-i18n="'+n.key+'">'+n.label+'</a>';
  }).join('');
}
function renderHeaderFooter(activePage){
  var h = $('site-header');
  if(h){
    h.innerHTML =
      '<header>'+
        '<div class="header-in">'+
          '<a class="brand" href="index.html"><img class="mark" src="logo.jpg" alt="МГС 32 лого"><b>МГС 32</b></a>'+
          '<nav class="mainnav" id="mainnav">'+navLinksHtml()+'</nav>'+
          '<div class="head-actions">'+
            '<div class="lang-switch"><button data-lang="mn" onclick="setLang(\'mn\')">МН</button><button data-lang="en" onclick="setLang(\'en\')">EN</button></div>'+
            '<button class="theme-btn" id="theme-btn" onclick="toggleTheme()" aria-label="Light / dark" title="Light / dark"></button>'+
            '<a class="btn sm ghost" id="auth-btn" href="login.html" data-i18n="nav_login">Нэвтрэх</a>'+
            '<button class="hamburger" id="hamburger" onclick="toggleMobileNav()" aria-label="Menu" aria-expanded="false">☰</button>'+
          '</div>'+
        '</div>'+
        '<div class="mobile-nav" id="mobile-nav">'+navLinksHtml()+'</div>'+
      '</header>';
  }
  var f = $('site-footer');
  if(f){ f.innerHTML = '<footer data-i18n="footer">© МГС 32 · Багш нарын хамтын сан</footer>'; }
  document.querySelectorAll('[data-view]').forEach(function(b){ b.classList.toggle('active', b.dataset.view===activePage); });
  updateThemeBtn();
}
function toggleMobileNav(){
  var el=$('mobile-nav'); if(!el) return;
  var open = el.classList.toggle('open');
  var hb=$('hamburger'); if(hb) hb.setAttribute('aria-expanded', open?'true':'false');
}
function renderChatWidget(){
  if($('ai-panel')) return;
  var box = document.createElement('div');
  box.innerHTML =
    '<button id="ai-toggle" onclick="toggleChat()" aria-label="AI" data-i18n-label="ai_name">✦</button>'+
    '<div id="ai-panel" role="dialog" aria-label="AI">'+
      '<div class="chat-head"><div class="av">AI</div><div><b data-i18n="ai_name">МГС AI Зөвлөх</b><div class="status" data-i18n="ai_status">● Онлайн</div></div><button class="chat-close" onclick="toggleChat()" aria-label="Close" data-i18n-label="close">✕</button></div>'+
      '<div class="quick-row">'+
        '<button class="chip" onclick="askQuick(\'plan\')" data-i18n="chip_plan">🗓️ Хичээл төлөвлөх</button>'+
        '<button class="chip" onclick="askQuick(\'upload\')" data-i18n="chip_upload">📎 Материал байршуулах</button>'+
        '<button class="chip" onclick="askQuick(\'grade\')" data-i18n="chip_grade">📊 Дүн оруулах заавар</button>'+
      '</div>'+
      '<div class="chat-body" id="chat-body" aria-live="polite"></div>'+
      '<form class="chat-input" onsubmit="return sendChat(event)">'+
        '<input id="chat-in" placeholder="Асуух зүйлээ бичнэ үү..." autocomplete="off" data-i18n-ph="chat_ph">'+
        '<button class="btn primary sm" type="submit" aria-label="Send" data-i18n="send">→</button>'+
      '</form>'+
    '</div>';
  while(box.firstChild) document.body.appendChild(box.firstChild);
}

/* ================= Firestore live data ================= */
function ts(x){ return (x && x.createdAt && x.createdAt.seconds) ? x.createdAt.seconds : 9e12; } // pending server timestamps = newest
onSnapshot(query(collection(db,'materials'), orderBy('date','desc')), function(snap){
  MATERIALS = snap.docs.map(function(d){ return Object.assign({id:d.id}, d.data()); });
  MATERIALS.sort(function(a,b){ return (b.date||'').localeCompare(a.date||'') || (ts(b)-ts(a)); });
  renderMaterials(); renderHome(); maybeShowSeedBanner();
}, dbError);

onSnapshot(query(collection(db,'events'), orderBy('date','asc')), function(snap){
  EVENTS = snap.docs.map(function(d){ return Object.assign({id:d.id}, d.data()); });
  EVENTS.sort(function(a,b){ return (a.date||'').localeCompare(b.date||'') || (a.time||'').localeCompare(b.time||''); });
  renderEvents(); renderHome(); maybeShowSeedBanner();
}, dbError);

onSnapshot(query(collection(db,'tips'), orderBy('date','desc')), function(snap){
  TIPS = snap.docs.map(function(d){ return Object.assign({id:d.id}, d.data()); });
  renderTips(); renderHome(); maybeShowSeedBanner();
}, dbError);

// Public counters (teachers / students). Private collections are never read by visitors:
// an admin's browser writes the totals to meta/stats, everybody reads that single document.
onSnapshot(doc(db,'meta','stats'), function(snap){
  STATS = snap.exists() ? snap.data() : null; renderStats();
}, function(err){ console.warn('stats snapshot', err); });

async function refreshStats(){
  if(!isAdmin()) return;
  try{
    var t = (await getCountFromServer(collection(db,'users'))).data().count;
    var s = (await getCountFromServer(collectionGroup(db,'students'))).data().count;
    if(!STATS || STATS.teachers!==t || STATS.students!==s){
      await setDoc(doc(db,'meta','stats'), {teachers:t, students:s, updatedAt: serverTimestamp()});
    }
  }catch(err){ console.warn('refreshStats', err); }
}
function renderStats(){
  var a=$('stat-teachers'), b=$('stat-students');
  if(a) a.textContent = STATS && typeof STATS.teachers==='number' ? STATS.teachers : '—';
  if(b) b.textContent = STATS && typeof STATS.students==='number' ? STATS.students : '—';
}
function maybeShowSeedBanner(){
  var el = $('seed-banner'); if(!el) return;
  var empty = MATERIALS.length===0 && EVENTS.length===0 && TIPS.length===0;
  el.hidden = !(empty && isAdmin());
}

/* ================= Cards ================= */
function fileIcon(m){
  var ext = (m.ext||'').toLowerCase(), url = (m.fileUrl||'').toLowerCase();
  if(!ext && url){ var mm = url.split('?')[0].match(/\.([a-z0-9]{2,4})$/); if(mm) ext = mm[1]; }
  var map = {pdf:'📕', doc:'📝', docx:'📝', ppt:'📊', pptx:'📊', xls:'📈', xlsx:'📈', mp4:'🎬', mov:'🎬'};
  if(map[ext]) return map[ext];
  if(/youtube\.com|youtu\.be|vimeo\.com/.test(url)) return '▶️';
  if(/drive\.google|docs\.google|dropbox|onedrive/.test(url)) return '📁';
  return '📎';
}
function delBtn(handler, id){
  return '<button class="icon-btn" title="'+esc(T('delete_'))+'" aria-label="'+esc(T('delete_'))+'" onclick="event.stopPropagation(); window.app.'+handler+'(\''+esc(id)+'\')">🗑</button>';
}
function editBtn(handler, id){
  return '<button class="icon-btn" title="'+esc(T('edit_'))+'" aria-label="'+esc(T('edit_'))+'" onclick="event.stopPropagation(); window.app.'+handler+'(\''+esc(id)+'\')">✎</button>';
}
function icsBtn(id){
  var t = L('Календарьт нэмэх','Add to calendar');
  return '<button class="icon-btn" title="'+esc(t)+'" aria-label="'+esc(t)+'" onclick="event.stopPropagation(); window.app.exportEvent(\''+esc(id)+'\')">📅</button>';
}
function actionsHtml(){ var h = Array.prototype.join.call(arguments, ''); return h ? '<span class="card-actions">'+h+'</span>' : ''; }
function matCard(m, isHome){
  var title = lang==='mn'?m.title_mn:(m.title_en||m.title_mn);
  var own = !!(currentProfile && m.authorUid && m.authorUid===currentProfile.uid);
  var canDelete = isAdmin() || own, canEdit = isAdmin() || (own && isApproved());
  return '<div class="card mat-card">'+
    '<div class="mat-top"><div class="mat-ic">'+fileIcon(m)+'</div>'+
    (isHome ? '' : actionsHtml(canEdit ? editBtn('editMaterial', m.id) : '', canDelete ? delBtn('deleteMaterial', m.id) : ''))+
    '</div>'+
    '<h3>'+esc(title)+'</h3>'+
    '<div class="mat-meta">'+esc(m.authorName||'—')+' · '+esc(m.date||'')+'</div>'+
    (m.body ? '<p class="mat-desc">'+esc(m.body)+'</p>' : '')+
    '<div class="mat-tags"><span class="tag blue">'+esc(trSubject(m.subject))+'</span><span class="tag yellow">'+esc(gradeLabel(m.grade))+'</span></div>'+
    '<div class="mat-foot">'+
    (m.fileUrl ? '<a class="btn sm ghost" href="'+escUrl(m.fileUrl)+'" target="_blank" rel="noopener noreferrer">'+L('Холбоос нээх','Open link')+'</a>' : '<span class="note-dim">'+L('холбоосгүй жишээ','no link (sample)')+'</span>')+
    '</div>'+
  '</div>';
}
function eventCard(e, isHome){
  var d = new Date((e.date||'')+'T00:00:00');
  var valid = !isNaN(d.getTime());
  var months_mn=['1-р сар','2-р сар','3-р сар','4-р сар','5-р сар','6-р сар','7-р сар','8-р сар','9-р сар','10-р сар','11-р сар','12-р сар'];
  var months_en=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var title = lang==='mn'?e.title_mn:(e.title_en||e.title_mn);
  var desc = lang==='mn'?e.desc_mn:(e.desc_en||e.desc_mn);
  var past = (e.date||'') < todayStr();
  return '<div class="card event-card'+(past?' past':'')+'">'+
    '<div class="event-date"><div class="d">'+(valid?d.getDate():'—')+'</div><div class="m">'+(valid?(lang==='mn'?months_mn[d.getMonth()]:months_en[d.getMonth()]):'')+'</div></div>'+
    '<div class="event-body"><h3>'+esc(title)+'</h3><div class="meta">'+esc(trType(e.type))+' · '+esc(e.time)+' · '+esc(e.place)+(past?' · '+L('Өнгөрсөн','Past'):'')+'</div>'+(desc?'<p>'+esc(desc)+'</p>':'')+'</div>'+
    (isHome ? '' : actionsHtml(valid && !past ? icsBtn(e.id) : '', isAdmin() ? editBtn('editEvent', e.id) : '', isAdmin() ? delBtn('deleteEvent', e.id) : ''))+
  '</div>';
}
function tipCard(t, isHome){
  var title = lang==='mn'?t.title_mn:(t.title_en||t.title_mn);
  var exc = lang==='mn'?t.excerpt_mn:(t.excerpt_en||t.excerpt_mn);
  return '<div class="card tip-card" role="button" tabindex="0" onclick="window.app.viewTip(\''+esc(t.id)+'\')" onkeydown="if(event.target===this&&(event.key===\'Enter\'||event.key===\' \')){event.preventDefault(); window.app.viewTip(\''+esc(t.id)+'\')}">'+
    '<div class="tip-top"><h3>'+esc(title)+'</h3>'+(isAdmin() && !isHome ? actionsHtml(editBtn('editTip', t.id), delBtn('deleteTip', t.id)) : '')+'</div>'+
    '<p>'+esc(exc)+'</p><div class="tip-foot"><span>'+esc(t.author||'—')+'</span><span>'+esc(t.date||'')+'</span></div></div>';
}
function emptyNote(mn, en){ return '<div class="empty-note">'+esc(L(mn,en))+'</div>'; }

/* ================= Home ================= */
function renderHome(){
  if(!$('stat-materials')) return;
  var today = todayStr();
  var upcoming = EVENTS.filter(function(e){ return (e.date||'') >= today; });
  var mats = MATERIALS.slice(0,3), tips = TIPS.slice(0,2);
  $('home-materials').innerHTML = mats.length ? mats.map(function(m){ return matCard(m,true); }).join('') : emptyNote('Одоогоор материал нэмэгдээгүй байна','No materials yet');
  $('home-events').innerHTML = upcoming.length ? upcoming.slice(0,2).map(function(e){ return eventCard(e,true); }).join('') : emptyNote('Ойрын эвент алга','No upcoming events');
  $('home-tips').innerHTML = tips.length ? tips.map(function(t){ return tipCard(t,true); }).join('') : emptyNote('Зөвлөгөө одоогоор алга','No guidance yet');
  $('stat-materials').textContent = MATERIALS.length;
  $('stat-events').textContent = upcoming.length;
  renderStats();
}

/* ================= Filters / selects ================= */
function fillFilterSelects(){
  var gradeItems = GRADES.map(function(g){ return ''+g; });
  var types = ['Сургалт','Семинар','Нээлттэй хичээл'];
  if($('mat-filter-subject')) fillSelect($('mat-filter-subject'), SUBJECTS, L('Бүх хичээл','All subjects'), trSubject);
  if($('mat-filter-grade')) fillSelect($('mat-filter-grade'), gradeItems, L('Бүх анги','All grades'), gradeLabel);
  if($('ev-filter-type')) fillSelect($('ev-filter-type'), types, L('Бүх төрөл','All types'), trType);
  if($('m-subject')) fillSelect($('m-subject'), SUBJECTS, null, trSubject);
  if($('m-grade')) fillSelect($('m-grade'), gradeItems, null, gradeLabel);
  if($('e-type')) fillSelect($('e-type'), types, null, trType);
  if($('su-subject')) fillSelect($('su-subject'), SUBJECTS, null, trSubject);
  if($('su-class')) fillSelect($('su-class'), CLASSES, L('— Анги даахгүй —','— No homeroom —'));
  if($('pf-subject')) fillSelect($('pf-subject'), SUBJECTS, L('— Сонгоогүй —','— Not set —'), trSubject);
}

/* ================= Modals ================= */
var lastFocus = null;
function openModal(id, focusId){
  var m = $(id); if(!m) return;
  lastFocus = document.activeElement; m.style.display = 'flex';
  var f = focusId && $(focusId); if(f) f.focus();
}
function closeModal(id){
  var m = $(id); if(!m) return; m.style.display = 'none';
  if(lastFocus && lastFocus.focus){ try{ lastFocus.focus(); }catch(e){} }
}

/* ================= Materials page ================= */
function renderMaterials(){
  var grid = $('materials-grid'); if(!grid) return;
  var q = (($('mat-search')&&$('mat-search').value)||'').trim().toLowerCase();
  var subj = $('mat-filter-subject')?$('mat-filter-subject').value:'', grade = $('mat-filter-grade')?$('mat-filter-grade').value:'';
  var list = MATERIALS.filter(function(m){
    var title = ((lang==='mn'?m.title_mn:(m.title_en||m.title_mn))||'').toLowerCase();
    var hay = title+' '+(m.authorName||'').toLowerCase();
    return (!q || hay.indexOf(q)>-1) && (!subj || m.subject===subj) && (!grade || m.grade===grade);
  });
  if($('mat-add-btn')) $('mat-add-btn').hidden = !isApproved();
  grid.innerHTML = list.length ? list.map(function(m){ return matCard(m,false); }).join('') : emptyNote(MATERIALS.length?'Илэрц олдсонгүй':'Одоогоор материал нэмэгдээгүй байна', MATERIALS.length?'No results':'No materials yet');
}
var editing = {material:null, event:null, tip:null};
function setModalTitle(id, key){ var h=$(id); if(!h) return; h.setAttribute('data-i18n', key); h.textContent = T(key); }
// If the English text was never translated separately (title_en === title_mn), keep both in sync when editing.
function keepEn(old, mnKey, enKey, val){ return (!old[enKey] || old[enKey]===old[mnKey]) ? val : old[enKey]; }
function openMaterialModal(id){
  if(!currentProfile){ toast(L('Нэвтэрнэ үү','Please sign in')); return; }
  if(!isApproved()){ toast(L('Таны бүртгэл админы зөвшөөрлийг хүлээж байна','Your account is waiting for admin approval')); return; }
  var m = (typeof id==='string') ? MATERIALS.filter(function(x){ return x.id===id; })[0] : null;
  editing.material = m ? m.id : null;
  $('mat-modal-bg').querySelector('form').reset();
  if(m){ $('m-title').value = m.title_mn||''; $('m-subject').value = m.subject; $('m-grade').value = m.grade; $('m-link').value = m.fileUrl||''; $('m-desc').value = m.body||''; }
  setModalTitle('mat-modal-title', m ? 'edit_material_title' : 'add_material_title');
  openModal('mat-modal-bg','m-title');
}
async function saveMaterial(e){
  e.preventDefault();
  if(!isApproved()){ toast(L('Таны бүртгэл админы зөвшөөрлийг хүлээж байна','Your account is waiting for admin approval')); return false; }
  var btn = $('mat-save-btn'); btn.disabled = true; btn.textContent = L('Хадгалж байна...','Saving...');
  try{
    var title = $('m-title').value.trim(), subject = $('m-subject').value, grade = $('m-grade').value;
    var fileUrl = $('m-link').value.trim() || null;
    var body = ($('m-desc') && $('m-desc').value.trim()) || '';
    if(editing.material){
      var old = MATERIALS.filter(function(x){ return x.id===editing.material; })[0] || {};
      await updateDoc(doc(db,'materials',editing.material), {
        title_mn:title, title_en:keepEn(old,'title_mn','title_en',title), subject:subject, grade:grade,
        fileUrl:fileUrl, body: body ? body : deleteField()
      });
      toast(L('Материал шинэчлэгдлээ','Material updated'));
    } else {
      var data = {
        title_mn:title, title_en:title, subject:subject, grade:grade,
        authorUid: currentProfile.uid, authorName: currentProfile.name,
        date: todayStr(), fileUrl: fileUrl, createdAt: serverTimestamp()
      };
      if(body) data.body = body;
      await addDoc(collection(db,'materials'), data);
      toast(L('Материал амжилттай нэмэгдлээ','Material added'));
    }
    editing.material = null;
    closeModal('mat-modal-bg'); e.target.reset();
  }catch(err){
    console.error(err); toast(L('Алдаа гарлаа: ','Error: ')+err.message);
  }
  btn.disabled = false; btn.textContent = T('save');
  return false;
}
function editMaterial(id){ openMaterialModal(id); }
async function deleteMaterial(id){
  var m = MATERIALS.filter(function(x){return x.id===id;})[0]; if(!m) return;
  if(!confirm(L('Энэ материалыг устгах уу?','Delete this material?'))) return;
  try{ await deleteDoc(doc(db,'materials', id)); toast(L('Материал устгагдлаа','Material deleted')); }
  catch(err){ toast(L('Алдаа: ','Error: ')+err.message); }
}

/* ================= Events page ================= */
function renderEvents(){
  var list = $('events-list'); if(!list) return;
  var date = $('ev-filter-date')?$('ev-filter-date').value:'', type = $('ev-filter-type')?$('ev-filter-type').value:'';
  var today = todayStr();
  var filtered = EVENTS.filter(function(e){ return (!date || e.date===date) && (!type || e.type===type); });
  // upcoming first (soonest on top), then past events (most recent first)
  var shown = filtered.filter(function(e){ return (e.date||'')>=today; }).concat(filtered.filter(function(e){ return (e.date||'')<today; }).reverse());
  if($('ev-add-btn')) $('ev-add-btn').hidden = !isAdmin();
  list.innerHTML = shown.length ? shown.map(function(e){ return eventCard(e,false); }).join('') : emptyNote(EVENTS.length?'Илэрц олдсонгүй':'Ойрын эвент алга', EVENTS.length?'No results':'No upcoming events');
}
function clearEventFilters(){
  if($('ev-filter-date')) $('ev-filter-date').value='';
  if($('ev-filter-type')) $('ev-filter-type').value='';
  renderEvents();
}
function openEventModal(id){
  if(!isAdmin()) return;
  var ev = (typeof id==='string') ? EVENTS.filter(function(x){ return x.id===id; })[0] : null;
  editing.event = ev ? ev.id : null;
  $('ev-modal-bg').querySelector('form').reset();
  if(ev){
    $('e-title').value = ev.title_mn||''; $('e-type').value = ev.type; $('e-date').value = ev.date||'';
    $('e-time').value = /^\d\d:\d\d$/.test(ev.time||'') ? ev.time : ''; $('e-place').value = (ev.place && ev.place!=='—') ? ev.place : ''; $('e-desc').value = ev.desc_mn||'';
  }
  setModalTitle('ev-modal-title', ev ? 'edit_event_title' : 'add_event_title');
  openModal('ev-modal-bg','e-title');
}
async function saveEvent(e){
  e.preventDefault();
  if(!isAdmin()){ toast(L('Зөвхөн админ эвент нэмнэ','Only an admin can add events')); return false; }
  try{
    var title = $('e-title').value.trim(), desc = $('e-desc').value.trim();
    var base = { type:$('e-type').value, date:$('e-date').value, time:$('e-time').value||'—', place:$('e-place').value.trim()||'—' };
    if(editing.event){
      var old = EVENTS.filter(function(x){ return x.id===editing.event; })[0] || {};
      await updateDoc(doc(db,'events',editing.event), Object.assign(base, {
        title_mn:title, title_en:keepEn(old,'title_mn','title_en',title), desc_mn:desc, desc_en:keepEn(old,'desc_mn','desc_en',desc)
      }));
      toast(L('Эвент шинэчлэгдлээ','Event updated'));
    } else {
      await addDoc(collection(db,'events'), Object.assign(base, { title_mn:title, title_en:title, desc_mn:desc, desc_en:desc, createdBy: currentProfile.uid }));
      toast(L('Эвент нэмэгдлээ','Event added'));
    }
    editing.event = null;
    closeModal('ev-modal-bg'); e.target.reset();
  }catch(err){ toast(L('Алдаа: ','Error: ')+err.message); }
  return false;
}
function editEvent(id){ openEventModal(id); }
function icsEsc(v){ return (''+(v||'')).replace(/\\/g,'\\\\').replace(/;/g,'\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n'); }
// Downloads a one-event .ics file that opens in Google / Apple / Outlook calendar.
function exportEvent(id){
  var e = EVENTS.filter(function(x){ return x.id===id; })[0]; if(!e) return;
  var d = (e.date||'').replace(/-/g,''); if(!/^\d{8}$/.test(d)) return;
  var timed = /^\d\d:\d\d$/.test(e.time||'');
  var now = new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z');
  var lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//MGS 32//Teachers//MN','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+e.id+'@mgs32','DTSTAMP:'+now];
  if(timed){ lines.push('DTSTART:'+d+'T'+e.time.replace(':','')+'00', 'DURATION:PT1H'); } else { lines.push('DTSTART;VALUE=DATE:'+d); }
  lines.push('SUMMARY:'+icsEsc(lang==='mn'?e.title_mn:(e.title_en||e.title_mn)));
  if(e.place && e.place!=='—') lines.push('LOCATION:'+icsEsc(e.place));
  var desc = lang==='mn'?e.desc_mn:(e.desc_en||e.desc_mn); if(desc) lines.push('DESCRIPTION:'+icsEsc(desc));
  lines.push('END:VEVENT','END:VCALENDAR');
  var a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([lines.join('\r\n')+'\r\n'], {type:'text/calendar;charset=utf-8'}));
  a.download = 'event-'+e.date+'.ics'; document.body.appendChild(a); a.click();
  setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
async function deleteEvent(id){
  if(!isAdmin()) return;
  if(!confirm(L('Энэ эвентийг устгах уу?','Delete this event?'))) return;
  try{ await deleteDoc(doc(db,'events', id)); toast(L('Эвент устгагдлаа','Event deleted')); }
  catch(err){ toast(L('Алдаа: ','Error: ')+err.message); }
}

/* ================= Tips page ================= */
var pendingTipId = decodeURIComponent((location.hash||'').replace(/^#/,''));
function renderTips(){
  var grid = $('tips-grid'); if(!grid) return;
  if($('tip-add-btn')) $('tip-add-btn').hidden = !isAdmin();
  grid.innerHTML = TIPS.length ? TIPS.map(function(t){ return tipCard(t,false); }).join('') : emptyNote('Зөвлөгөө одоогоор алга','No guidance yet');
  if(pendingTipId && TIPS.length && $('tip-view-bg')){ var id = pendingTipId; pendingTipId = ''; viewTip(id); }
}
function openTipModal(id){
  if(!isAdmin()) return;
  var t = (typeof id==='string') ? TIPS.filter(function(x){ return x.id===id; })[0] : null;
  editing.tip = t ? t.id : null;
  $('tip-modal-bg').querySelector('form').reset();
  if(t){ $('tp-title').value = t.title_mn||''; $('tp-excerpt').value = t.excerpt_mn||''; $('tp-body').value = t.body_mn||''; }
  setModalTitle('tip-modal-title', t ? 'edit_tip_title' : 'add_tip_title');
  openModal('tip-modal-bg','tp-title');
}
async function saveTip(e){
  e.preventDefault();
  if(!isAdmin()){ toast(L('Зөвхөн админ зөвлөгөө нэмнэ','Only an admin can add guidance')); return false; }
  try{
    var title=$('tp-title').value.trim(), excerpt=$('tp-excerpt').value.trim(), body=$('tp-body').value.trim();
    if(editing.tip){
      var old = TIPS.filter(function(x){ return x.id===editing.tip; })[0] || {};
      await updateDoc(doc(db,'tips',editing.tip), {
        title_mn:title, title_en:keepEn(old,'title_mn','title_en',title),
        excerpt_mn:excerpt, excerpt_en:keepEn(old,'excerpt_mn','excerpt_en',excerpt),
        body_mn:body, body_en:keepEn(old,'body_mn','body_en',body)
      });
      toast(L('Зөвлөгөө шинэчлэгдлээ','Guidance updated'));
    } else {
      await addDoc(collection(db,'tips'), {
        title_mn:title, title_en:title, excerpt_mn:excerpt, excerpt_en:excerpt,
        body_mn:body, body_en:body, author: currentProfile.name, date: todayStr()
      });
      toast(L('Зөвлөгөө нэмэгдлээ','Guidance added'));
    }
    editing.tip = null;
    closeModal('tip-modal-bg'); e.target.reset();
  }catch(err){ toast(L('Алдаа: ','Error: ')+err.message); }
  return false;
}
function editTip(id){ openTipModal(id); }
async function deleteTip(id){
  if(!isAdmin()) return;
  if(!confirm(L('Энэ зөвлөгөөг устгах уу?','Delete this guidance?'))) return;
  try{ await deleteDoc(doc(db,'tips', id)); toast(L('Зөвлөгөө устгагдлаа','Guidance deleted')); }
  catch(err){ toast(L('Алдаа: ','Error: ')+err.message); }
}
function viewTip(id){
  var t = TIPS.filter(function(x){return x.id===id;})[0]; if(!t) return;
  // The reader modal only exists on tips.html — from the home page, jump there and open it.
  if(!$('tip-view-bg')){ location.href = 'tips.html#'+encodeURIComponent(id); return; }
  $('tip-view-title').textContent = lang==='mn'?t.title_mn:(t.title_en||t.title_mn);
  $('tip-view-meta').textContent = (t.author||'—')+' · '+(t.date||'');
  $('tip-view-body').textContent = lang==='mn'?t.body_mn:(t.body_en||t.body_mn);
  openModal('tip-view-bg');
}

/* ================= Auth ================= */
var AUTH_ERR = {
  'auth/invalid-credential':['И-мэйл эсвэл нууц үг буруу байна','Incorrect email or password'],
  'auth/wrong-password':['И-мэйл эсвэл нууц үг буруу байна','Incorrect email or password'],
  'auth/user-not-found':['И-мэйл эсвэл нууц үг буруу байна','Incorrect email or password'],
  'auth/invalid-login-credentials':['И-мэйл эсвэл нууц үг буруу байна','Incorrect email or password'],
  'auth/email-already-in-use':['Энэ и-мэйл хаяг аль хэдийн бүртгэлтэй байна','This email is already registered'],
  'auth/weak-password':['Нууц үг хамгийн багадаа 6 тэмдэгт байх ёстой','Password must be at least 6 characters'],
  'auth/invalid-email':['И-мэйл хаяг буруу байна','Invalid email address'],
  'auth/too-many-requests':['Олон удаа оролдлоо. Түр хүлээгээд дахин оролдоно уу','Too many attempts. Please wait and try again'],
  'auth/network-request-failed':['Интернэт холболтоо шалгана уу','Check your internet connection'],
  'auth/operation-not-allowed':['Энэ нэвтрэх арга Firebase Console дээр идэвхжээгүй байна (Authentication → Sign-in method)','This sign-in method is not enabled in the Firebase Console (Authentication → Sign-in method)'],
  'auth/unauthorized-domain':['Энэ домэйн Firebase-д зөвшөөрөгдөөгүй байна (Authentication → Settings → Authorized domains)','This domain is not authorized in Firebase (Authentication → Settings → Authorized domains)'],
  'auth/popup-closed-by-user':null, 'auth/cancelled-popup-request':null
};
function authErr(err){
  var code = err && err.code;
  if(code && Object.prototype.hasOwnProperty.call(AUTH_ERR, code)){ var m = AUTH_ERR[code]; return m ? L(m[0], m[1]) : null; }
  return L('Алдаа: ','Error: ')+((err && err.message) || err);
}
var authMode = 'login';
function setAuthMode(m){
  authMode = m;
  document.querySelectorAll('.tabs button').forEach(function(b){ b.classList.toggle('active', b.dataset.mode===m); });
  $('login-form').style.display = m==='login' ? 'block':'none';
  $('signup-form').style.display = m==='signup' ? 'block':'none';
}
// The first account ever created becomes admin. The meta/adminFlag document is written in the same
// batch, and the Firestore rules refuse any later "admin" self-signup once it exists.
async function decideRole(){
  try{ var f = await getDoc(doc(db,'meta','adminFlag')); return f.exists() ? 'teacher' : 'admin'; }
  catch(err){ console.warn('decideRole', err); return 'teacher'; }
}
function healAdminFlag(user){
  var ref = doc(db,'meta','adminFlag');
  getDoc(ref).then(function(s){ if(!s.exists()) return setDoc(ref, {uid:user.uid, createdAt: serverTimestamp()}); }).catch(function(){});
}
async function ensureUserDoc(user, extra){
  extra = extra || {};
  var ref2 = doc(db,'users', user.uid);
  var existing = await getDoc(ref2);
  if(existing.exists()){
    var data = existing.data();
    if(data.role==='admin') healAdminFlag(user);
    return data;
  }
  var role = await decideRole();
  var profile = {
    name: user.displayName || extra.name || (user.email||'').split('@')[0] || '—',
    email: user.email || '', subject: extra.subject || '—', cls: extra.cls || null, role: role, approved: role==='admin'
  };
  var batch = writeBatch(db);
  batch.set(ref2, Object.assign({}, profile, {createdAt: serverTimestamp()}));
  if(role==='admin') batch.set(doc(db,'meta','adminFlag'), {uid:user.uid, createdAt: serverTimestamp()});
  await batch.commit();
  return profile;
}
// Single place that builds the profile, shared by onAuthStateChanged and doSignup, so that signing up
// can never race with the auth listener (which previously produced a "teacher" profile for the admin).
var pendingExtra = null, profilePromises = {};
function loadProfile(user){
  if(!profilePromises[user.uid]){
    profilePromises[user.uid] = ensureUserDoc(user, pendingExtra).catch(function(err){ delete profilePromises[user.uid]; throw err; });
  }
  return profilePromises[user.uid];
}
async function doLogin(e){
  e.preventDefault();
  try{ await signInWithEmailAndPassword(auth, $('li-email').value.trim(), $('li-pass').value); }
  catch(err){ var m = authErr(err); if(m) toast(m); }
  return false;
}
async function doSignup(e){
  e.preventDefault();
  var btn = e.target.querySelector('button[type=submit]'); if(btn) btn.disabled = true;
  try{
    var name=$('su-name').value.trim(), email=$('su-email').value.trim(), subject=$('su-subject').value, cls=$('su-class').value||null, pass=$('su-pass').value;
    pendingExtra = {name:name, subject:subject, cls:cls};
    var cred = await createUserWithEmailAndPassword(auth, email, pass);
    try{ await updateProfile(cred.user, {displayName:name}); }catch(err2){ console.warn('updateProfile', err2); }
    var profile = await loadProfile(cred.user);
    toast(profile.role==='admin' ? L('Та анхны хэрэглэгч тул АДМИН эрхтэйгээр бүртгэгдлээ','You are the first user, so you were registered as ADMIN') : (profile.approved===false ? L('Бүртгэгдлээ. Админы зөвшөөрлийг хүлээнэ үү','Registered. Please wait for admin approval') : L('Амжилттай бүртгэгдлээ','Registered successfully')));
  }catch(err){ var m = authErr(err); if(m) toast(m); }
  pendingExtra = null;
  if(btn) btn.disabled = false;
  return false;
}
async function doReset(){
  var email = $('li-email') ? $('li-email').value.trim() : '';
  if(!email){ toast(L('Дээрх талбарт и-мэйлээ оруулаад дахин дарна уу','Enter your email above, then click again')); if($('li-email')) $('li-email').focus(); return; }
  try{ await sendPasswordResetEmail(auth, email); toast(L('Нууц үг сэргээх холбоосыг и-мэйлээр илгээлээ','Password reset link sent to your email')); }
  catch(err){ var m = authErr(err); if(m) toast(m); }
}
async function signInGoogle(){
  try{ await signInWithPopup(auth, googleProvider); }
  catch(err){
    if(err && (err.code==='auth/popup-blocked' || err.code==='auth/operation-not-supported-in-this-environment')){
      try{ await signInWithRedirect(auth, googleProvider); return; }catch(err2){ err = err2; }
    }
    var m = authErr(err); if(m) toast(m);
  }
}
function signOutUser(){ signOut(auth); }

onAuthStateChanged(auth, async function(user){
  var gen = ++authGen;
  if(user){
    var profile;
    try{ profile = await loadProfile(user); }
    catch(err){
      dbError(err);
      profile = {name: user.displayName || user.email, email: user.email, role:'teacher', subject:'—', cls:null};
    }
    if(gen !== authGen) return; // a newer auth event superseded this one
    currentProfile = Object.assign({}, profile, {uid:user.uid});
  } else {
    currentProfile = null; profilePromises = {}; studentsCache = {}; USERS = [];
  }
  authResolved = true;
  renderAll(); maybeShowSeedBanner();
  if(isAdmin()){ refreshStats(); loadUsers(); }
});

function refreshAuthView(){
  var authBtn = $('auth-btn');
  if(authBtn){
    if(currentProfile){ authBtn.removeAttribute('data-i18n'); authBtn.textContent = (currentProfile.name||'').split(' ')[0] || '✓'; }
    else { authBtn.setAttribute('data-i18n','nav_login'); authBtn.textContent = T('nav_login'); }
  }
  if(!$('logged-in-wrap')) return; // profile panel only exists on login.html
  if(currentProfile){
    $('logged-out-wrap').style.display='none'; $('logged-in-wrap').style.display='block';
    $('profile-av').textContent = initials(currentProfile.name);
    $('profile-name').textContent = currentProfile.name;
    $('profile-role').textContent = isAdmin() ? L('Админ','Admin') : ((currentProfile.subject&&currentProfile.subject!=='—'?trSubject(currentProfile.subject)+' ':'')+L('багш','teacher')) + (isApproved() ? '' : ' · '+L('зөвшөөрөл хүлээж байна','awaiting approval'));
    $('profile-email').textContent = currentProfile.email;
    $('profile-class').textContent = currentProfile.cls || L('Анги даахгүй','No homeroom');
    var ps = $('pf-subject'); if(ps) ps.value = (currentProfile.subject && currentProfile.subject!=='—') ? currentProfile.subject : '';
  } else {
    $('logged-out-wrap').style.display='block'; $('logged-in-wrap').style.display='none';
  }
}
async function saveProfile(){
  if(!currentProfile) return;
  var subj = $('pf-subject').value; if(!subj){ toast(L('Хичээлээ сонгоно уу','Pick a subject')); return; }
  try{
    await updateDoc(doc(db,'users',currentProfile.uid), {subject:subj});
    currentProfile.subject = subj; refreshAuthView(); toast(L('Профайл шинэчлэгдлээ','Profile updated'));
  }catch(err){ toast(L('Алдаа: ','Error: ')+err.message); }
}

/* ================= Admin: teacher management (login.html, admin only) ================= */
async function loadUsers(){
  try{
    var snap = await getDocs(collection(db,'users'));
    USERS = snap.docs.map(function(d){ return Object.assign({id:d.id}, d.data()); });
    USERS.sort(function(a,b){ return (a.role===b.role?0:(a.role==='admin'?-1:1)) || (a.name||'').localeCompare(b.name||'', 'mn'); });
    renderAdminPanel(); renderPendingBar();
  }catch(err){ console.error('loadUsers', err); }
}
function renderAdminPanel(){
  var wrap = $('admin-wrap'); if(!wrap) return;
  wrap.hidden = !isAdmin(); if(!isAdmin()) return;
  $('admin-users').innerHTML = USERS.length ? USERS.map(function(u){
    var self = u.id===currentProfile.uid, pending = u.approved===false;
    return '<div class="user-row'+(pending?' pending':'')+'" data-uid="'+esc(u.id)+'">'+
      '<div class="u-main"><b>'+esc(u.name||'—')+(pending?' <span class="tag yellow">'+L('Хүлээгдэж буй','Pending')+'</span>':'')+'</b><span>'+esc(u.email||'')+' · '+esc(trSubject(u.subject||'—'))+'</span></div>'+
      (pending ? '<button class="btn yellow sm" data-approve="'+esc(u.id)+'">'+L('Зөвшөөрөх','Approve')+'</button>' : '')+
      '<select data-field="approved" aria-label="'+esc(L('Төлөв','Status'))+'"'+(self?' disabled':'')+'>'+
        '<option value="true"'+(!pending?' selected':'')+'>'+L('Зөвшөөрсөн','Approved')+'</option>'+
        '<option value="false"'+(pending?' selected':'')+'>'+L('Хүлээгдэж буй','Pending')+'</option>'+
      '</select>'+
      '<select data-field="role" aria-label="'+esc(L('Эрх','Role'))+'"'+(self?' disabled title="'+esc(L('Өөрийн эрхийг өөрчлөх боломжгүй','You cannot change your own role'))+'"':'')+'>'+
        '<option value="teacher"'+(u.role!=='admin'?' selected':'')+'>'+L('Багш','Teacher')+'</option>'+
        '<option value="admin"'+(u.role==='admin'?' selected':'')+'>'+L('Админ','Admin')+'</option>'+
      '</select>'+
      '<select data-field="cls" aria-label="'+esc(L('Хариуцсан анги','Homeroom class'))+'">'+
        '<option value="">'+L('— Анги даахгүй —','— No homeroom —')+'</option>'+
        CLASSES.map(function(c){ return '<option'+(u.cls===c?' selected':'')+'>'+c+'</option>'; }).join('')+
      '</select>'+
      (self ? '' : '<button class="icon-btn" data-deluser="'+esc(u.id)+'" title="'+esc(T('delete_'))+'" aria-label="'+esc(T('delete_')+' '+(u.name||''))+'">🗑</button>')+
    '</div>';
  }).join('') : emptyNote('Багш бүртгэгдээгүй байна','No teachers yet');
}
async function updateUserField(uid, field, value){
  if(!isAdmin()) return;
  var u = USERS.filter(function(x){ return x.id===uid; })[0]; if(!u) return;
  var v = field==='cls' ? (value||null) : field==='approved' ? (value===true || value==='true') : value;
  try{
    var patch = {}; patch[field] = v;
    await updateDoc(doc(db,'users',uid), patch);
    u[field] = v;
    if(currentProfile && uid===currentProfile.uid){ currentProfile[field] = v; refreshAuthView(); }
    renderAdminPanel(); renderPendingBar();
    toast(L('Хадгалагдлаа','Saved'));
  }catch(err){ toast(L('Алдаа: ','Error: ')+err.message); renderAdminPanel(); }
}
// Removes the teacher's profile (rejects a sign-up). Their login account itself stays in Firebase Authentication;
// if they sign in again they simply get a new profile that waits for approval.
async function deleteUserDoc(uid){
  if(!isAdmin() || uid===currentProfile.uid) return;
  var u = USERS.filter(function(x){ return x.id===uid; })[0]; if(!u) return;
  if(!confirm(L('«'+(u.name||u.email)+'» багшийн профайлыг устгах уу?','Delete the profile of “'+(u.name||u.email)+'”?'))) return;
  try{
    await deleteDoc(doc(db,'users',uid));
    USERS = USERS.filter(function(x){ return x.id!==uid; });
    renderAdminPanel(); renderPendingBar(); refreshStats();
    toast(L('Профайл устгагдлаа','Profile deleted'));
  }catch(err){ toast(L('Алдаа: ','Error: ')+err.message); }
}

/* ================= Grades module ================= */
var gradesTok = 0, gradesDirty = false;
function cmpName(a,b){ return (a.s.name||'').localeCompare(b.s.name||'', 'mn'); }
function computeRanked(list){
  var rows = list.map(function(s){
    var vals = GRADE_SUBJECTS.map(function(sub){ return s.scores && s.scores[sub]; }).filter(function(v){ return typeof v==='number'; });
    var avg = vals.length ? (vals.reduce(function(a,b){return a+b;},0)/vals.length) : null;
    return {s:s, avg:avg, avgR: avg===null ? null : Math.round(avg*100)/100};
  });
  var withAvg = rows.filter(function(x){ return x.avg!==null; }).sort(function(a,b){ return (b.avgR-a.avgR) || cmpName(a,b); });
  var withoutAvg = rows.filter(function(x){ return x.avg===null; }).sort(cmpName);
  var rank=0, lastAvg=null, shown=0;
  withAvg.forEach(function(x){ shown++; if(x.avgR!==lastAvg){ rank=shown; lastAvg=x.avgR; } x.rank=rank; });
  return withAvg.concat(withoutAvg);
}
function rankHtml(rank){
  if(!rank) return '—';
  return '<span class="rank-pill '+(rank===1?'r1':rank===2?'r2':rank===3?'r3':'')+'">'+rank+'</span>';
}
async function loadClassStudents(cls){
  var snap = await getDocs(collection(db,'classes',cls,'students'));
  studentsCache[cls] = snap.docs.map(function(d){ return Object.assign({id:d.id}, d.data()); });
  return studentsCache[cls];
}
function gradesState(which){ // 'wait' | 'locked' | 'noclass' | 'open'
  ['grades-locked','grades-pending','grades-noclass','grades-unlocked'].forEach(function(id){ var el=$(id); if(el) el.style.display='none'; });
  var map = {locked:'grades-locked', pending:'grades-pending', noclass:'grades-noclass', open:'grades-unlocked'};
  if(map[which] && $(map[which])) $(map[which]).style.display='block';
}
async function renderGrades(){
  if(!$('grades-unlocked')) return;
  var tok = ++gradesTok;
  if(!authResolved){ gradesState('wait'); return; }
  if(!currentProfile){ gradesState('locked'); return; }
  if(!isApproved()){ gradesState('pending'); return; }
  var sel = $('gr-class-select');
  if(isAdmin()){
    if(sel.dataset.filled!=='admin'){ fillSelect(sel, CLASSES); sel.dataset.filled='admin'; }
    $('gr-mode-note').textContent = L('Админ: бүх ангийн дүнг харах, засах боломжтой','Admin: you can view and edit every class');
  } else if(currentProfile.cls){
    if(sel.dataset.filled!=='teacher-'+currentProfile.cls){ fillSelect(sel, [currentProfile.cls]); sel.dataset.filled='teacher-'+currentProfile.cls; }
    sel.value = currentProfile.cls;
    $('gr-mode-note').textContent = L('Таны хариуцсан анги: ','Your homeroom class: ')+currentProfile.cls;
  } else { gradesState('noclass'); return; }
  gradesState('open');
  var cls = sel.value || CLASSES[0];
  $('gr-head-row').innerHTML = '<th>'+esc(T('rank'))+'</th><th>'+esc(T('student'))+'</th>'+
    GRADE_SUBJECTS.map(function(s){ return '<th>'+esc(trSubject(s))+'</th>'; }).join('')+'<th>'+esc(T('average'))+'</th><th></th>';
  var tbody = $('grades-tbody');
  var list;
  try{ list = studentsCache[cls] || await loadClassStudents(cls); }
  catch(err){
    if(tok!==gradesTok) return;
    console.error('grades', err);
    tbody.innerHTML = '<tr><td colspan="7" class="empty-note">'+esc(L('Дүн ачаалж чадсангүй: ','Could not load grades: ')+(err.message||err))+'</td></tr>';
    return;
  }
  if(tok!==gradesTok) return; // user switched class while loading
  gradesDirty = false;
  var ranked = computeRanked(list);
  if(!ranked.length){
    tbody.innerHTML = '<tr><td colspan="7" class="empty-note">'+esc(L('Энэ ангид сурагч бүртгэгдээгүй байна. Дээрх талбараар сурагч нэмнэ үү.','No students in this class yet. Add one with the field above.'))+'</td></tr>';
    return;
  }
  tbody.innerHTML = ranked.map(function(row){
    var s = row.s;
    var cells = '<td class="rk">'+rankHtml(row.rank)+'</td><td class="name">'+esc(s.name)+'</td>';
    GRADE_SUBJECTS.forEach(function(sub){
      var v = (s.scores && typeof s.scores[sub]==='number') ? s.scores[sub] : '';
      cells += '<td><input type="number" min="0" max="100" step="any" inputmode="decimal" value="'+v+'" data-sid="'+esc(s.id)+'" data-sub="'+esc(sub)+'" aria-label="'+esc(s.name+' — '+trSubject(sub))+'"></td>';
    });
    cells += '<td class="mono avg">'+(row.avg!==null?row.avg.toFixed(1):'—')+'</td>';
    cells += '<td><button class="icon-btn" data-del="'+esc(s.id)+'" title="'+esc(T('delete_'))+'" aria-label="'+esc(T('delete_')+' '+s.name)+'">🗑</button></td>';
    return '<tr data-sid="'+esc(s.id)+'">'+cells+'</tr>';
  }).join('');
}
function setSaveState(msg){ var el=$('gr-save-state'); if(el) el.textContent = msg; }
// Updates averages and rank badges in place (rows keep their position while the teacher is typing,
// so focus is never lost); the table is re-sorted once focus leaves it.
function patchGradeRows(cls){
  var tbody = $('grades-tbody'); if(!tbody) return;
  computeRanked(studentsCache[cls]||[]).forEach(function(row){
    var tr = tbody.querySelector('tr[data-sid="'+row.s.id+'"]'); if(!tr) return;
    tr.querySelector('.rk').innerHTML = rankHtml(row.rank);
    tr.querySelector('.avg').textContent = row.avg!==null ? row.avg.toFixed(1) : '—';
  });
  gradesDirty = true;
}
async function setScore(cls, studentId, subject, input){
  var s = (studentsCache[cls]||[]).filter(function(x){return x.id===studentId;})[0]; if(!s) return;
  var raw = (''+input.value).trim(), ref = doc(db,'classes',cls,'students',studentId), patch = {};
  if(!s.scores) s.scores = {};
  if(raw===''){ delete s.scores[subject]; patch['scores.'+subject] = deleteField(); }
  else {
    var n = parseFloat(raw);
    if(isNaN(n)){ input.value = typeof s.scores[subject]==='number' ? s.scores[subject] : ''; return; }
    n = Math.max(0, Math.min(100, n)); s.scores[subject] = n; input.value = n; patch['scores.'+subject] = n;
  }
  patchGradeRows(cls);
  setSaveState(L('Хадгалж байна…','Saving…'));
  try{ await updateDoc(ref, patch); setSaveState(L('✓ Хадгаллаа','✓ Saved')); }
  catch(err){ setSaveState(''); toast(L('Хадгалахад алдаа гарлаа: ','Error saving: ')+err.message); }
}
async function addStudent(e){
  e.preventDefault();
  var inp = $('gr-new-name'), name = inp.value.trim(), cls = $('gr-class-select').value;
  if(!name || !cls || !currentProfile) return false;
  try{
    var ref = await addDoc(collection(db,'classes',cls,'students'), {name:name, scores:{}});
    (studentsCache[cls] = studentsCache[cls] || []).push({id:ref.id, name:name, scores:{}});
    inp.value = ''; renderGrades(); refreshStats();
    toast(L('Сурагч нэмэгдлээ','Student added'));
  }catch(err){ toast(L('Алдаа: ','Error: ')+err.message); }
  return false;
}
async function deleteStudent(cls, id){
  var s = (studentsCache[cls]||[]).filter(function(x){return x.id===id;})[0]; if(!s) return;
  if(!confirm(L('«'+s.name+'» сурагчийг устгах уу?','Delete student “'+s.name+'”?'))) return;
  try{
    await deleteDoc(doc(db,'classes',cls,'students',id));
    studentsCache[cls] = studentsCache[cls].filter(function(x){return x.id!==id;});
    renderGrades(); refreshStats();
    toast(L('Сурагч устгагдлаа','Student deleted'));
  }catch(err){ toast(L('Алдаа: ','Error: ')+err.message); }
}
function csvCell(v){
  v = (v==null?'':''+v);
  if(/^[=+\-@\t\r]/.test(v)) v = "'"+v; // neutralise spreadsheet formula injection
  return /[",\r\n]/.test(v) ? '"'+v.replace(/"/g,'""')+'"' : v;
}
function exportGradesCsv(){
  var cls = $('gr-class-select').value, list = studentsCache[cls];
  if(!list || !list.length){ toast(L('Татах өгөгдөл алга','Nothing to export')); return; }
  var rows = [[T('rank'), T('student')].concat(GRADE_SUBJECTS.map(trSubject)).concat([T('average')])];
  computeRanked(list).forEach(function(r){
    rows.push([r.rank||'', r.s.name].concat(GRADE_SUBJECTS.map(function(sub){ var v=r.s.scores&&r.s.scores[sub]; return typeof v==='number'?v:''; })).concat([r.avg!==null?r.avg.toFixed(1):'']));
  });
  var csv = rows.map(function(r){ return r.map(csvCell).join(','); }).join('\r\n');
  var a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿'+csv], {type:'text/csv;charset=utf-8'}));
  a.download = 'grades-'+cls+'.csv'; document.body.appendChild(a); a.click();
  setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

/* ================= One-time demo data seeding (admin only) ================= */
async function seedDemoData(){
  if(!isAdmin()){ toast(L('Зөвхөн админ энэ үйлдлийг хийнэ','Only an admin can do this')); return; }
  $('seed-btn').disabled = true; $('seed-btn').textContent = L('Үүсгэж байна...','Seeding...');
  try{
    var batch = writeBatch(db);
    SEED_MATERIALS.forEach(function(m){ batch.set(doc(collection(db,'materials')), Object.assign({}, m, {createdAt: serverTimestamp()})); });
    SEED_EVENTS.forEach(function(ev){ batch.set(doc(collection(db,'events')), ev); });
    SEED_TIPS.forEach(function(t){ batch.set(doc(collection(db,'tips')), t); });
    await batch.commit();

    // seed 24 classes x ~20 students, chunked into batches of <=400 writes
    var ops = [];
    CLASSES.forEach(function(cls){
      var count = 18 + Math.floor(rnd()*8);
      for(var i=0;i<count;i++){
        var scores = {};
        if(cls==='7А'){ GRADE_SUBJECTS.forEach(function(sub){ scores[sub] = 55 + Math.floor(rnd()*44); }); }
        ops.push({cls:cls, data:{name: pick(SEED_GIVEN)+' '+pick(SEED_SURNAME), scores: scores}});
      }
    });
    for(var i=0;i<ops.length;i+=400){
      var b = writeBatch(db);
      ops.slice(i,i+400).forEach(function(op){ b.set(doc(collection(db,'classes',op.cls,'students')), op.data); });
      await b.commit();
    }
    toast(L('Жишээ өгөгдөл амжилттай үүслээ','Demo data seeded successfully'));
    $('seed-banner').hidden = true;
    studentsCache = {};
    renderGrades(); refreshStats();
  }catch(err){ toast(L('Алдаа: ','Error: ')+err.message); }
  $('seed-btn').disabled = false; $('seed-btn').textContent = T('seed_btn');
}

/* ================= AI chat =================
   A small rule-based assistant: it answers common "how do I…" questions about this site and searches the
   guidance articles / materials stored in Firestore. It is NOT a language model — for real AI answers, call an
   LLM API from a Firebase Cloud Function (paid Blaze plan) and send the reply here (see README.md). */
var chatSeeded = false;
var KB = [
  {k:['төлөвл','plan'], mn:"Хичээл төлөвлөхдөө 5 алхмыг ашиглаарай:\n1) хэмжиж болохуйц зорилго\n2) сурагчдыг татах эхлэл үйл ажиллагаа\n3) шинэ ойлголтыг тайлбарлах\n4) хамтарсан, бие даасан дадлага\n5) 2 минутын богино үнэлгээ.\nДэлгэрэнгүйг «Арга зүй» хуудаснаас үзнэ үү.", en:"Plan a lesson in 5 steps:\n1) a measurable objective\n2) a hook activity\n3) explain the new idea\n4) guided & independent practice\n5) a 2-minute check.\nSee the Guidance page for more."},
  {k:['материал','байршуул','файл','холбоос','upload','material','link','drive','youtube'], mn:"Материал нэмэхийн тулд нэвтэрсний дараа «Материал» хуудсанд «+ Материал нэмэх» товчийг дарна. Файлаа Google Drive эсвэл YouTube дээр байршуулаад холбоосыг нь хуулж оруулна (Drive дээр «Холбоостой хүн харах» эрх өгнө үү).", en:"Sign in, open the Materials page and click “+ Add material”. Upload your file to Google Drive or YouTube first and paste the link (on Drive, set sharing to “Anyone with the link can view”)."},
  {k:['дүн','зэрэглэл','оноо','grade','rank','score','mark'], mn:"«Дүн» хуудсанд нэвтэрсний дараа ангийн хүснэгт харагдана. Оноогоо (0–100) бичихэд дундаж, зэрэглэл автоматаар бодогдож хадгалагдана. «+ Сурагч нэмэх»-ээр сурагч нэмж, «CSV татах»-аар Excel рүү гаргана. Ангийн багш зөвхөн өөрийн ангийг, админ бүх ангийг засна.", en:"After signing in, the Grades page shows your class table. Type a score (0–100) and the average and rank update and save automatically. Use “+ Add student” to add pupils and “Download CSV” to open it in Excel. Homeroom teachers edit their own class; admins edit all."},
  {k:['хуваарь','эвент','сургалт','семинар','нээлттэй','schedule','event','training','seminar'], mn:"«Хуваарь» хуудсанд ойрын сургалт, семинар, нээлттэй хичээлүүд огноогоор жагсана; огноо, төрлөөр шүүж болно. Шинэ эвентийг админ нэмнэ.", en:"The Schedule page lists upcoming trainings, seminars and open lessons; filter by date or type. Admins add new events."},
  {k:['нэвтр','бүртгү','нууц','login','sign in','sign up','password','register','account'], mn:"«Нэвтрэх» хуудаснаас и-мэйл/нууц үг эсвэл Google-ээр нэвтэрнэ. Нууц үгээ мартсан бол и-мэйлээ бичээд «Нууц үгээ мартсан уу?» дээр дарна. Шинэ бүртгэл админы зөвшөөрлөөр идэвхжинэ.", en:"Use the Sign in page with email/password or Google. If you forgot your password, type your email and click “Forgot your password?”. New accounts are activated by an admin."},
  {k:['админ','admin','эрх','role'], mn:"Анхны бүртгүүлсэн хэрэглэгч админ болно. Админ «Нэвтрэх» (профайл) хуудсан дээрх «Багш нарын удирдлага» хэсгээс бусад багшийг админ болгох, ангийг нь оноох боломжтой.", en:"The first registered user becomes admin. Admins can promote other teachers and assign homeroom classes in the “Teacher management” panel on the profile page."},
  {k:['анги','homeroom','class'], mn:"Хариуцсан ангиа бүртгүүлэхдээ сонгоно. Дараа нь өөрчлөх бол админд хандаарай — админ профайл хуудсаар ангийг тань солино.", en:"You pick your homeroom class when registering. To change it later, ask an admin — they can reassign it on the profile page."}
];
function normText(s){ return (s||'').toLowerCase().replace(/[.,!?;:()"'«»“”\n]/g,' '); }
function searchSite(text){
  var words = normText(text).split(/\s+/).filter(function(w){ return w.length>=4; }).map(function(w){ return w.slice(0,5); });
  if(!words.length) return null;
  var need = Math.min(2, words.length), best = null, bestScore = 0;
  TIPS.forEach(function(t){
    var hay = normText([t.title_mn,t.title_en,t.excerpt_mn,t.excerpt_en,t.body_mn,t.body_en].join(' ')), s = 0;
    words.forEach(function(w){ if(hay.indexOf(w)>-1) s++; });
    if(s>bestScore){ best = t; bestScore = s; }
  });
  if(best && bestScore>=need) return L('📌 «'+best.title_mn+'»\n'+best.body_mn+'\n\n(«Арга зүй» хуудаснаас бүтнээр нь үзнэ үү.)', '📌 “'+(best.title_en||best.title_mn)+'”\n'+(best.body_en||best.body_mn)+'\n\n(Read it in full on the Guidance page.)');
  var mats = MATERIALS.filter(function(m){
    var hay = normText([m.title_mn,m.title_en,m.subject].join(' ')), s = 0;
    words.forEach(function(w){ if(hay.indexOf(w)>-1) s++; });
    return s>=need;
  }).slice(0,3);
  if(mats.length) return L('Холбогдох материалууд:\n','Related materials:\n')+mats.map(function(m){ return '• '+(lang==='mn'?m.title_mn:(m.title_en||m.title_mn)); }).join('\n')+L('\n\n«Материал» хуудаснаас олно уу.','\n\nFind them on the Materials page.');
  return null;
}
function aiReply(text){
  var low = normText(text), tokens = low.split(/\s+/).filter(Boolean);
  if(tokens.length && tokens.length<=4 && ['сайн','мэнд','hello','hi','hey'].indexOf(tokens[0])>-1)
    return L('Сайн байна уу! Хичээл төлөвлөх, материал, дүн, хуваарь, нэвтрэх талаар асууж болно.','Hi! Ask me about lesson planning, materials, grades, the schedule or signing in.');
  var best = null, bestHits = 0;
  KB.forEach(function(item){
    var hits = 0; item.k.forEach(function(k){ if(low.indexOf(k)>-1) hits++; });
    if(hits>bestHits){ best = item; bestHits = hits; }
  });
  if(best) return best[lang];
  var found = searchSite(text); if(found) return found;
  return L('Уучлаарай, энэ асуултад хариулж чадсангүй. Би сайтын сангаас хайж, нийтлэг асуултад хариулдаг энгийн туслах. Хичээл төлөвлөх, материал, дүн, хуваарь, нэвтрэх талаар асууж үзнэ үү.','Sorry, I could not answer that. I am a simple assistant that searches this site and answers common questions — try asking about lesson planning, materials, grades, the schedule or signing in.');
}
function seedChat(){
  pushMsg('bot', L('Сайн байна уу! Би МГС AI Зөвлөх — хичээл төлөвлөх, материал байршуулах, дүн оруулах зэрэгт тусална.','Hi! I\'m the MGS AI Advisor — I can help with lesson planning, uploading materials, and entering grades.'));
  chatSeeded = true;
}
function pushMsg(who, text){
  var wrap = $('chat-body'); if(!wrap) return;
  var el = document.createElement('div'); el.className='msg '+who;
  el.innerHTML = '<pre>'+esc(text)+'</pre>';
  wrap.appendChild(el); wrap.scrollTop = wrap.scrollHeight;
}
function showTyping(cb){
  var wrap = $('chat-body'); if(!wrap) return;
  var t = document.createElement('div'); t.className='typing'; t.id='typing-ind';
  t.innerHTML='<span></span><span></span><span></span>';
  wrap.appendChild(t); wrap.scrollTop = wrap.scrollHeight;
  setTimeout(function(){ var el=$('typing-ind'); if(el) el.remove(); cb(); }, 500);
}
function askQuick(key){
  var q = {plan:L('Хичээл төлөвлөхөд тусламж хэрэгтэй','I need help planning a lesson'), upload:L('Материал яаж байршуулах вэ?','How do I upload material?'), grade:L('Дүн яаж оруулах вэ?','How do I enter grades?')};
  var probe = {plan:'төлөвл', upload:'материал', grade:'дүн'};
  if(!chatSeeded) seedChat();
  pushMsg('user', q[key]);
  showTyping(function(){ pushMsg('bot', aiReply(probe[key])); });
}
function sendChat(e){
  e.preventDefault();
  var inp = $('chat-in'); var val = inp.value.trim(); if(!val) return false;
  if(!chatSeeded) seedChat();
  pushMsg('user', val); inp.value='';
  showTyping(function(){ pushMsg('bot', aiReply(val)); });
  return false;
}
function toggleChat(){
  var p = $('ai-panel'); if(!p) return; p.classList.toggle('open');
  if(p.classList.contains('open')){ if(!chatSeeded) seedChat(); var i=$('chat-in'); if(i) setTimeout(function(){ i.focus(); }, 30); }
}

/* ================= approval notice ================= */
// Signed-in teacher who has not been approved yet sees why add / grades are disabled; an admin is told how many are waiting.
function renderPendingBar(){
  var bar = $('pending-bar'), msg = '', link = false;
  if(currentProfile && !isApproved()){
    msg = L('Таны бүртгэл админы зөвшөөрлийг хүлээж байна. Зөвшөөрсний дараа материал нэмэх, дүн оруулах боломжтой болно.','Your account is waiting for admin approval. Once approved you can add materials and enter grades.');
  } else if(isAdmin()){
    var n = USERS.filter(function(u){ return u.approved===false; }).length;
    if(n){ msg = L(n+' багшийн бүртгэл зөвшөөрөл хүлээж байна.', n+' teacher account(s) waiting for approval.'); link = true; }
  }
  if(!msg){ if(bar) bar.remove(); return; }
  if(!bar){
    var h = $('site-header'); if(!h) return;
    bar = document.createElement('div'); bar.id = 'pending-bar'; bar.className = 'pending-bar'; bar.setAttribute('role','status');
    h.parentNode.insertBefore(bar, h.nextSibling);
  }
  bar.innerHTML = esc(msg)+(link ? ' <a href="login.html">'+esc(L('Харах →','Review →'))+'</a>' : '');
}

/* ================= boot ================= */
function renderAll(){
  renderHome(); renderMaterials(); renderEvents(); renderTips(); renderGrades(); refreshAuthView(); renderAdminPanel(); renderPendingBar();
}
function bindUi(){
  // Esc closes the topmost dialog; clicking the dark backdrop closes a modal.
  document.addEventListener('keydown', function(e){
    if(e.key!=='Escape') return;
    var open = Array.prototype.filter.call(document.querySelectorAll('.modal-bg'), function(m){ return m.style.display!=='none' && m.style.display!==''; });
    if(open.length){ closeModal(open[open.length-1].id); return; }
    var p = $('ai-panel'); if(p && p.classList.contains('open')) p.classList.remove('open');
  });
  document.addEventListener('mousedown', function(e){
    if(e.target && e.target.classList && e.target.classList.contains('modal-bg')) closeModal(e.target.id);
  });
  var gt = $('grades-tbody');
  if(gt){
    gt.addEventListener('change', function(e){
      var inp = e.target; if(!inp.matches || !inp.matches('input[data-sid]')) return;
      setScore($('gr-class-select').value, inp.dataset.sid, inp.dataset.sub, inp);
    });
    gt.addEventListener('keydown', function(e){ if(e.key==='Enter' && e.target.matches && e.target.matches('input[data-sid]')) e.target.blur(); });
    gt.addEventListener('focusout', function(){
      setTimeout(function(){ if(gradesDirty && !gt.contains(document.activeElement)){ gradesDirty = false; renderGrades(); } }, 0);
    });
    gt.addEventListener('click', function(e){
      var b = e.target.closest ? e.target.closest('[data-del]') : null;
      if(b) deleteStudent($('gr-class-select').value, b.dataset.del);
    });
  }
  var au = $('admin-users');
  if(au){
    au.addEventListener('change', function(e){
      var sel = e.target, row = sel.closest ? sel.closest('.user-row') : null;
      if(row && sel.dataset.field) updateUserField(row.dataset.uid, sel.dataset.field, sel.value);
    });
    au.addEventListener('click', function(e){
      var t = e.target.closest ? e.target.closest('[data-approve],[data-deluser]') : null; if(!t) return;
      if(t.dataset.approve) updateUserField(t.dataset.approve, 'approved', true); else deleteUserDoc(t.dataset.deluser);
    });
  }
}

renderHeaderFooter(window.PAGE || 'home');
renderChatWidget();
bindUi();
setLang(lang); // applies the saved language, fills selects and renders every section

window.setLang=setLang; window.toggleTheme=toggleTheme; window.toggleMobileNav=toggleMobileNav;
window.openMaterialModal=openMaterialModal; window.saveMaterial=saveMaterial;
window.openEventModal=openEventModal; window.saveEvent=saveEvent; window.clearEventFilters=clearEventFilters;
window.openTipModal=openTipModal; window.saveTip=saveTip;
window.closeModal=closeModal;
window.setAuthMode=setAuthMode; window.signInGoogle=signInGoogle; window.doLogin=doLogin; window.doSignup=doSignup; window.doReset=doReset; window.saveProfile=saveProfile; window.signOutUser=signOutUser;
window.askQuick=askQuick; window.sendChat=sendChat; window.toggleChat=toggleChat;
window.seedDemoData=seedDemoData;
window.renderMaterials=renderMaterials; window.renderEvents=renderEvents; window.renderGrades=renderGrades;
window.addStudent=addStudent; window.exportGradesCsv=exportGradesCsv;
window.app = { deleteMaterial:deleteMaterial, deleteEvent:deleteEvent, deleteTip:deleteTip, viewTip:viewTip,
  editMaterial:editMaterial, editEvent:editEvent, editTip:editTip, exportEvent:exportEvent };
