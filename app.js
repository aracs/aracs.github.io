const nav = {
  overview: t('Overview', 'الرئيسية'),
  process: t('How it works', 'كيف تشارك؟'),
  rules: t('Rules', 'الشروط'),
  draw: t('Draw & results', 'القرعة والنتائج'),
  faq: t('FAQ', 'الأسئلة الشائعة'),
};
const steps = [
  [
    'lightbulb',
    t('Submit your idea', 'قدّم فكرتك'),
    t(
      'Complete the social steps, then tell us privately what you want to build and who it helps.',
      'أكمل خطوات المشاركة على منصات التواصل ثم أخبرنا بشكل خاص بما تريد بناءه ولمن.',
    ),
  ],
  [
    'clipboard-check',
    t('Eligibility review', 'مراجعة الأهلية'),
    t(
      'Our team checks the rules and project scope. Sign in to track your entry and read any requests.',
      'يتحقق فريقنا من الشروط ونطاق المشروع. سجّل الدخول لمتابعة طلبك والاطلاع على الرسائل.',
    ),
  ],
  [
    'shuffle',
    t('Fair draw', 'قرعة عادلة'),
    t(
      'We publish the eligible entry numbers and lock the list before a random draw. Every number has the same chance.',
      'ننشر أرقام المؤهلين ونقفل القائمة قبل السحب العشوائي. لكل رقم فرصة متساوية.',
    ),
  ],
  [
    'trophy',
    t('Build your prototype', 'بناء النموذج الأولي'),
    t(
      'The winner works with ARACS to agree on features, design and timing for a free working prototype.',
      'يتفق الفائز مع فريق ARACS على خصائص النموذج الأولي المجاني وتصميمه وموعد تسليمه.',
    ),
  ],
];
const social = [
  t('Follow ARACS Technologies on social media.', 'تابع حسابات ARACS Technologies على منصات التواصل.'),
  t('Like the official challenge post.', 'سجّل إعجابك بمنشور التحدي الرسمي.'),
  t('Tag five people in the comments.', 'أشِر إلى خمسة أشخاص في التعليقات.'),
  t('Share the post to your Story and tag @aracstech.', 'شارك المنشور في قصتك وأشِر إلى ‎@aracstech.'),
];
const eligibility = [
  t(
    'One idea per person or team. Each email and mobile number can be used only once.',
    'فكرة واحدة لكل فرد أو فريق. يُستخدم كل بريد إلكتروني ورقم هاتف مرة واحدة فقط.',
  ),
  t('Own the idea or have permission to submit it.', 'يجب أن تكون صاحب الفكرة أو مخولاً بتقديمها.'),
  t('Address a real need with a digital or technical solution.', 'عالج حاجة حقيقية بحل رقمي أو تقني.'),
  t(
    'Choose a scope that fits a working prototype or MVP.',
    'اختر نطاقاً مناسباً لنموذج أولي أو منتج قابل للتجربة.',
  ),
];
const faq = [
  [
    t('Do I need coding experience?', 'هل أحتاج إلى خبرة في البرمجة؟'),
    t(
      'No. Individuals and teams can enter with just an idea. You don’t need a company, code or an existing prototype.',
      'لا. يمكنك المشاركة بمفردك أو ضمن فريق بفكرة فقط، دون شركة أو برمجيات أو نموذج مسبق.',
    ),
  ],
  [
    t('What does the winner receive?', 'ما هي الجائزة؟'),
    t(
      'ARACS will design, develop and test one digital prototype or minimum viable product (MVP). You agree on features and delivery dates together. The prize has no cash alternative. Hosting, hardware, subscriptions, paid APIs and extra work are excluded unless agreed in advance.',
      'تصمم ARACS نموذجاً رقمياً أولياً أو منتجاً بالحد الأدنى من الخصائص وتطوره وتختبره. يتم الاتفاق على الخصائص وموعد التسليم مع الفائز. لا تُستبدل الجائزة بمبلغ نقدي ولا تشمل الاستضافة أو الأجهزة أو الاشتراكات أو الخدمات المدفوعة أو العمل الإضافي إلا باتفاق مسبق.',
    ),
  ],
  [
    t('Will my idea be public?', 'هل ستُنشر فكرتي؟'),
    t(
      'No. Only authorized staff review submissions. The public list and result show entry numbers only. You keep your intellectual property rights.',
      'لا. يراجع الطلبات الموظفون المخولون فقط. نعرض أرقام المشاركة فقط في القائمة والنتائج وتحتفظ بحقوق الملكية الفكرية.',
    ),
  ],
  [
    t('Does an entry number guarantee eligibility?', 'هل يضمن رقم المشاركة التأهل؟'),
    t(
      'It confirms receipt only. Staff manually check the social requirements and project eligibility. They may ask for more information through your account.',
      'الرقم يؤكد استلام الطلب فقط. يتحقق الفريق يدوياً من الشروط وأهلية المشروع وقد يطلب معلومات إضافية عبر حسابك.',
    ),
  ],
  [
    t('How is the winner selected?', 'كيف يتم اختيار الفائز؟'),
    t(
      'One eligible number is drawn at random. Popularity, commercial potential and judges’ preferences do not affect the draw. Find your number in the published list and check the result in Draw & results.',
      'نختار رقماً مؤهلاً واحداً عشوائياً دون النظر إلى الشعبية أو الإمكانات التجارية أو تفضيلات المحكّمين. ابحث عن رقمك وتحقق من النتيجة في قسم القرعة والنتائج.',
    ),
  ],
];
const privacy = t(
  'We use your email and phone to prevent duplicate entries and contact you about your idea. Only you and authorized organizers can access your submission. Only entry numbers are published. Contact ARACS for corrections or privacy requests.',
  'نستخدم بريدك ورقم هاتفك لمنع تكرار المشاركات والتواصل معك بشأن فكرتك. يطّلع عليها صاحب الطلب والمنظمون المخولون فقط. تُنشر أرقام المشاركة وحدها. تواصل مع ARACS لتصحيح البيانات أو لطلبات الخصوصية.',
);
const instagram = ANNOUNCEMENT_URL || 'https://www.instagram.com/aracstech/';
const sectionTitle = (label, title) =>
  `<div class="section-head"><span class="eyebrow">${label}</span><h2>${title}</h2></div>`;
const ruleList = (list) =>
  `<ul>${list.map((s) => `<li>${icon('circle-check')}<span>${s}</span></li>`).join('')}</ul>`;
const facts = [
  ['calendar-days', t('Registration', 'التسجيل'), '<span id="status"></span>'],
  ['gift', t('Grand prize', 'الجائزة الكبرى'), t('Free MVP development', 'تطوير نموذج أولي مجاناً')],
  ['users-round', t('Participation', 'المشاركة'), t('Individual or team', 'فردية أو جماعية')],
  ['shuffle', t('Selection', 'الاختيار'), t('Transparent draw', 'قرعة شفافة')],
];
$('#site').innerHTML = `
<header><div class="wrap bar">${brand}
 <nav id="navigation">${Object.entries(nav)
   .map(([id, title]) => `<a href="#${id}">${title}</a>`)
   .join('')}</nav>
 <div class="tools">${lang}<button class="btn signin" id="account" onclick="account()">${icon('user-round')}<span></span></button>
 <button class="burger" aria-label="${t('Menu', 'القائمة')}" aria-controls="navigation" aria-expanded="false">${icon('menu')}</button></div>
</div></header>
<main>
<section id="overview" class="hero"><div class="wrap">
 <div class="stage">
 <div class="art"></div>
 <div class="intro">
  <div class="badge">${icon('trophy')} ${t('New Year Challenge 2027', 'تحدي العام الجديد 2027')}</div>
  <h1>${t('You have the idea.', 'لديك الفكرة.')}<br><span>${t('We make it real.', 'نحوّلها إلى واقع.')}</span></h1>
  <p>${t('Submit your tech idea for a chance to have it built into a working prototype, free of charge.', 'قدّم فكرتك التقنية لتحظى بفرصة تحويلها إلى نموذج أولي قابل للتجربة مجاناً.')}</p>
  <div class="actions"><button class="btn primary" id="enter" onclick="startEntry()"></button>
    <a class="btn outline" href="#process">${icon('circle-play')}${nav.process}</a></div>
  <div class="partners"><span>${t('Organized by', 'من تنظيم')}</span><div dir="ltr"><a href="https://www.aracs.tech" target="_blank" rel="noopener">ARACS Technologies</a>${icon('x')}<a href="https://neochipclub.oneapp.dev" target="_blank" rel="noopener">NeoChip Club</a></div></div>
 </div></div>
 <div class="facts">${facts.map(([i, k, v]) => `<div class="fact"><span class="tile">${icon(i)}</span><div><small>${k}</small><strong>${v}</strong></div></div>`).join('')}</div>
 <div id="countdown"></div>
</div></section>
<section id="process" class="block wrap">
 ${sectionTitle(t('The process', 'خطوات المشاركة'), nav.process)}
 <div class="steps">${steps.map(([i, a, b], n) => `<article><div class="tile">${icon(i)}</div><span class="num">0${n + 1}</span><h3>${a}</h3><p>${b}</p></article>`).join('')}</div>
</section>
<section id="rules" class="block tint"><div class="wrap">
 ${sectionTitle(t('Before you enter', 'قبل المشاركة'), t('Rules & eligibility', 'الشروط والأهلية'))}
 <div class="cols">
 <article><h3>${t('Social steps', 'خطوات التواصل الاجتماعي')}</h3>${ruleList(social)}<a class="link" href="${esc(instagram)}" rel="noopener" target="_blank">@aracstech ${icon('arrow-up-right')}</a></article>
 <article><h3>${t('Project requirements', 'شروط الفكرة')}</h3>${ruleList(eligibility)}<strong class="tip">${icon('lock-keyhole')}${t('Keep your idea out of public comments.', 'لا تشارك فكرتك في التعليقات العامة.')}</strong></article>
 </div>
</div></section>
<section id="draw" class="block wrap">
 ${sectionTitle(t('FairDraw', 'القرعة العادلة'), nav.draw)}
 <div class="cols"><article><h3>${t('Challenge timeline', 'مواعيد التحدي')}</h3><div id="schedule"></div>
 <small>${t('All times in Algiers (UTC+1).', 'جميع الأوقات بتوقيت الجزائر (UTC+1).')}</small></article>
 <article class="result"><div id="result"></div><button class="link" onclick="proofPanel()">${icon('shield-check')}${t('Verify a draw', 'تحقق من القرعة')}</button></article></div>
 <div id="roster"></div>
</section>
<section id="faq" class="block tint"><div class="wrap narrow">
 ${sectionTitle(nav.faq, t('Frequently asked questions', 'أسئلة شائعة'))}
 ${faq.map(([q, a]) => `<details><summary>${q}${icon('plus')}</summary><p>${a}</p></details>`).join('')}
</div></section>
</main>
<footer><div class="wrap"><div>${brand}<small>© 2026 ARACS FairDraw · Aracs Tech × NeoChip Club</small></div>
<div class="contact"><a href="https://www.instagram.com/aracstech/">@aracstech</a><a href="https://wa.me/213550044008" dir="ltr">0550 0440 08</a><a href="https://www.aracs.tech">www.aracs.tech</a><a href="mailto:aracstechnologies@gmail.com">aracstechnologies@gmail.com</a><button onclick="popup(this.textContent,'<p>'+privacy+'</p>')">${t('Privacy', 'الخصوصية')}</button></div></div></footer>`;
const menu = $('.burger');
function toggleMenu(open) {
  $('nav').classList.toggle('visible', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.innerHTML = icon(open ? 'x' : 'menu');
}
menu.onclick = () => toggleMenu(!$('nav').classList.contains('visible'));
document.addEventListener('click', (e) => {
  if (!e.composedPath().includes(menu) && $('nav').classList.contains('visible')) toggleMenu(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') toggleMenu(false);
});
function activeSection() {
  const current =
    Object.keys(nav)
      .filter((k) => $('#' + k).getBoundingClientRect().top <= innerHeight * 0.36)
      .pop() || 'overview';
  $$('nav a').forEach((a) => a.classList.toggle('active', a.hash === '#' + current));
}
addEventListener('scroll', activeSection, { passive: true });
activeSection();

let eventData = {},
  connectionFailed = false;
function phase() {
  const d = eventData;
  if (d.proof) return 'finished';
  if (d.locked_at) return 'locked';
  if (d.published_at) return 'published';
  if (d.closes && Date.now() >= Date.parse(d.closes)) return 'closed';
  if (d.opens && Date.now() >= Date.parse(d.opens)) return 'open';
  return 'soon';
}
const phaseNames = {
  soon: t('Coming soon', 'قريباً'),
  open: t('Open now', 'مفتوح الآن'),
  closed: t('Under review', 'قيد المراجعة'),
  published: t('List published', 'نُشرت القائمة'),
  locked: t('List locked', 'القائمة مقفلة'),
  finished: t('Winner announced', 'أُعلن الفائز'),
};
const participantKey = 'fairdraw-participant-v1';
function setAccount() {
  $('#account span').textContent = localStorage.getItem(participantKey)
    ? t('My entry', 'مشاركتي')
    : t('Sign in', 'دخول');
}
function paint() {
  setAccount();
  const d = eventData,
    p = phase(),
    ids = d.ids || [];
  $('#status').textContent = connectionFailed ? t('Unavailable', 'غير متاح') : phaseNames[p];
  $('#enter').innerHTML =
    (p === 'soon' || p === 'open' ? t('Submit your idea', 'قدّم فكرتك') : nav.draw) + icon('arrow-right');
  $('#schedule').innerHTML = [
    [t('Registration opens', 'بدء التسجيل'), d.opens],
    [t('Registration closes', 'نهاية التسجيل'), d.closes],
    [t('Eligible list published', 'نشر قائمة المؤهلين'), d.published_at],
    [t('Official draw', 'القرعة الرسمية'), d.draw_at],
  ]
    .map(([k, v]) => `<div class="date"><span>${k}</span><b>${date(v)}</b></div>`)
    .join('');
  $('#result').innerHTML = d.proof
    ? `<h3>${t('Winning entry', 'الرقم الفائز')}</h3><h2 dir="ltr">${esc(d.proof.winner)}</h2><p>${t('Congratulations! Sign in and contact ARACS from your registered email.', 'تهانينا! سجّل الدخول وتواصل مع ARACS من بريدك المسجّل.')}</p><button class="link" onclick="saveProof()">${icon('download')} ${t('Download proof', 'تحميل الإثبات')}</button> `
    : `<h3>${d.locked_at ? phaseNames.locked : t('One entry, one chance', 'مشاركة واحدة وفرصة واحدة')}</h3><p>${connectionFailed ? retry : t('After review, we publish the eligible numbers. We lock that list and announce a future drand round. Its signed random value determines the winner.', 'بعد المراجعة ننشر أرقام المؤهلين ونقفل القائمة ونعلن جولة مستقبلية من drand. تحدد القيمة العشوائية الموقعة الفائز.')}</p>`;
  if (d.published_at) {
    if ($('#lookup') && $('#roster').dataset.version === JSON.stringify([ids, d.locked_at])) return;
    $('#roster').dataset.version = JSON.stringify([ids, d.locked_at]);
    $('#roster').innerHTML =
      `<article><h3>${t('Eligible entries', 'المشاركات المؤهلة')} (${ids.length}) · ${d.locked_at ? phaseNames.locked : t('Provisional', 'مؤقتة')}</h3>
    ${d.locked_at ? `<p>${date(d.locked_at)} · drand Quicknet #${d.round} · FairDraw v1</p><code dir="ltr">SHA-256: ${d.list_hash}</code>` : ''}
    <label>${t('Find your number', 'ابحث عن رقمك')}<input id="lookup" type="search" dir="ltr" placeholder="ARACS-2027-…"></label>
    <div id="numbers" dir="ltr"></div><button class="link" id="save-list">${icon('download')}${t('Download list', 'تنزيل القائمة')}</button></article>`;
    $('#save-list').onclick = () => download('eligible.txt', ids.join('\n'));
    $('#lookup').oninput = () =>
      ($('#numbers').textContent =
        ids.filter((x) => x.includes($('#lookup').value.toUpperCase().trim())).join('\n') ||
        t('No matches', 'لا توجد نتائج'));
    $('#lookup').oninput();
  }
}
function saveProof() {
  download('fairdraw.json', JSON.stringify(eventData.proof, null, 2), 'application/json');
}
function proofPanel() {
  popup(
    t('Verify a draw', 'تحقق من القرعة'),
    `
  <p>${t('FairDraw v1 hashes the sorted numbers, one per line (UTF-8, LF, no trailing newline). It checks the Quicknet signature and uses SHA-256 with rejection sampling to select one number.', 'تحسب القرعة بصمة الأرقام المرتبة، رقم في كل سطر بترميز UTF-8 وفاصل LF دون سطر ختامي. تتحقق من توقيع Quicknet وتستخدم SHA-256 مع أخذ العينات بالرفض لاختيار رقم واحد.')}</p>
  <p>${t('Compare the hash and round with the announcement saved before the draw. A file alone cannot prove when a list was published.', 'قارن البصمة ورقم الجولة بالإعلان المحفوظ قبل السحب. لا يثبت الملف وحده وقت نشر القائمة.')}</p>
  ${eventData.proof ? `<button class="btn primary" id="replay">${t('Check published result', 'تحقق من النتيجة المنشورة')}</button>` : ''}
  <label>${t('Open a proof file (.json)', 'افتح ملف الإثبات (.json)')}<input id="proof-file" type="file" accept=".json"></label>
  <div id="report" role="status"></div>`,
  );
  const check = async (read) => {
    const output = $('#report');
    output.textContent = t('Checking…', 'جارٍ التحقق…');
    try {
      const proof = await read();
      await verifyProof(proof, eventData.locked_at ? eventData : null);
      output.innerHTML = `<h3>${t('List, signature and winner match', 'تطابقت القائمة والتوقيع والفائز')}</h3><p dir="ltr">${esc(proof.winner)} · #${proof.round}</p><code>${proof.list_hash}</code>`;
    } catch {
      output.textContent = t(
        'Verification failed. Check the file, list, round and result.',
        'فشل التحقق. راجع الملف والقائمة والجولة والنتيجة.',
      );
    }
  };
  if ($('#replay')) $('#replay').onclick = () => check(() => eventData.proof);
  $('#proof-file').onchange = (e) => check(async () => JSON.parse(await e.target.files[0].text()));
}
async function refresh() {
  if (!db) return;
  try {
    eventData = await rpc('challenge_info');
    connectionFailed = false;
  } catch {
    connectionFailed = true;
  }
  paint();
}
let lastPhase;
function tick() {
  const p = phase(),
    d = eventData;
  if (lastPhase !== p) {
    paint();
    lastPhase = p;
  }
  const end = p === 'open' ? d.closes : p === 'soon' ? d.opens : p === 'locked' ? d.draw_at : null;
  const s = Math.ceil((Date.parse(end) - Date.now()) / 1000);
  $('#countdown').textContent = !end
    ? ''
    : s <= 0
      ? t('Waiting for the signed draw result', 'بانتظار نتيجة القرعة الموقعة')
      : (p === 'open'
          ? t('Registration closes in ', 'ينتهي التسجيل خلال ')
          : p === 'soon'
            ? t('Registration opens in ', 'يبدأ التسجيل خلال ')
            : t('Draw in ', 'القرعة خلال ')) +
        Math.floor(s / 86400) +
        t('d ', ' يوم ') +
        [Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60]
          .map((n) => String(n).padStart(2, '0'))
          .join(':');
}
tick();

refresh();
setInterval(tick, 1000);
if (db) {
  // Poll frequently only around the scheduled draw.
  async function watch() {
    if (!document.hidden && !eventData.proof) await refresh();
    if (eventData.proof) return;
    const live = eventData.draw_at && Date.now() >= Date.parse(eventData.draw_at) - 60000;
    setTimeout(watch, live ? 15000 : 120000);
  }
  setTimeout(watch, 20000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refresh();
  });
}
