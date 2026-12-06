# Traffic Twist — لعبة حركة الباص (نسخة تطويرية: 80 مرحلة)

## Arcade visual redesign — original UI inspired by Bus Traffic Fever! (Dec 2026)

- Default **Arcade** skin focuses on the curved animated passenger terminal, a connected VIP + four free / three unlockable bay row, the large 3D bus board, and circular boosters below. This is independently styled CSS/HTML, not copied artwork or source code from GOODROID.
- Mobile 320–600 px gets game-first vertical order and compact controls; wide desktops 950 px+ use a two-column board/station layout. 3D/2D quick buttons, keyboard support, night mode, touch picking and all 80 stages remain in place.
- Use **☰ المزيد → 🕹️ الشكل الكلاسيكي** to restore the prior layout; select **🎮 شكل الأركيد** to switch back. The preference is kept in `trafficTwistArcadeLayoutV1` and does not reset progress.
- Run `node --test tests/*.test.mjs` to validate logic and UI code. Optional visual browser QA: `python qa/arcade_ui_smoke.py` after installing Playwright/Chromium. It captures screenshots at 320, 390, 430, 768 and 1180 pixels, checks no horizontal overflow and confirms the old/new layout toggle.
- A passing browser QA is **not** a substitute for checking GPU performance and touch UX on actual iOS/Android devices.


## Offline installable web app (PWA) — release candidate

- New `manifest.webmanifest`, `sw.js` and two **original** 192/512 PNG icons enable installation on supported browsers, and an offline game shell after the first successful visit on HTTPS. No external assets, libraries or payments are needed.
- On a local machine run `python3 tools/generate_icons.py .` and serve this folder with a local HTTP server (not `file://`). The script generates the PNG assets using only the Python standard library; CI generates them for test artifacts and GitHub Pages automatically.
- The extra-menu **📲 تثبيت اللعبة** button appears only if the browser emits an install prompt. On Safari/iOS, use the browser Share menu → Add to Home Screen instead.
- GitHub Pages must be activated in repository **Settings → Pages → Build and deployment → GitHub Actions**. The existing Pages workflow deploys the index, manifest, worker and icons from `main`; PR builds do not publish automatically. An HTML-preview URL does not provide reliable PWA installation.
- Offline mode is local to that device. Player progression remains in the browser`s localStorage; it does not synchronize between devices. A later visit while online checks for an updated game page.
- **Save integrity fixes:** a valid color-shuffle survives page reload; invalid/mismatched rider-seat totals are rejected. Mixed fleet shuffle only swaps buses with the same passenger capacity, so 6-seat and 24-seat demand cannot become impossible.


## Fleet & tunnel emergency gameplay — Stages 73–80

- Eight new original **9×9 puzzles (stages 73–80)** preserve the prior 72 layouts and local save keys. Each uses buses with explicit **6, 16 or 24 passenger seats**. The queue group count, actual bus boarding, occupied bay remaining capacity, progress numerator and denominator, 2D/SVG seat badge and 3D roof markers all refer to the per-bus seat value. The old 72 stages retain their historical 16-seat behavior.
- Stages **73, 75, 77, 79** have physical tunnel reserve vehicles: the two buses reserved in the tunnel are initially absent from the road, stored in saved state, and emerge after the first successful bus arrival. Their 3D emergence animation is visual only and cannot bypass game moves or collision detection. Undoing that dispatch restores the reserve.
- Stages **77–80** have an emergency clock (210, 240, 210 and 270 seconds). When time reaches zero, the actual game enters its existing lost state. The clock is saved across reloads, is not rewound by Undo, resets when restarting, pauses while the tab is hidden, and stops on win/loss. The clock displays a stronger warning during the last 30 seconds.
- The tunnel entrance is rendered as original WebGL/Canvas3D scenery. UI badges show tunnel reserve status and the emergency countdown, while existing modes, camera selection, boosters and bay unlocking remain available.
- Test commands: `node --test tests/*.test.mjs` for the 80-stage gameplay/solver/unit suite; `python qa/mixed_fleet_smoke.py` for an optional Chromium integration smoke test (install Playwright and Chromium first).
- Remaining release gates: inspect WebGL on real Android/iPhone GPU devices, refine native passenger 3D characters, prepare native mobile builds, set up GitHub Pages, and confirm any special rules against recorded reference-game footage. These scenarios are original mechanics, not copyrighted artwork or an assertion of exact source-game parity.

## Polished arcade 3D update — bus-body fidelity and input feedback

- Reworked the actual WebGL/Canvas3D bus mesh with an original octagonal/bevelled body and roof, side window bands, wheel hubs, windshield, headlamps, bumper and reflective trim. These are real scene polygons rather than an image pasted over the screen.
- Improved station legibility: three compact color-and-count indicators display the next passenger groups while the lower mobile queue list stays out of the way.
- Added an on-road direction preview for hovered/keyboard-selected buses; blocked bus taps now highlight the obstructed bus and its obstacle directly in 3D for a short pulse.
- Made boarding more responsive by moving up to four riders per 150 ms tick instead of two riders per 180 ms. Each bus still has the existing 16 seats; no new capacities are claimed.
- Added subtle asphalt markings, greener 3D scenery and an optional sky-to-grass gradient for software Canvas3D, preserving a color-safe fallback.
- **Limitations:** these are original low-poly models, not the commercial game's 3D assets. Different 6/16/24 seat bus classes, tunnels, emergency timers, native app release and testing on real GPU devices remain future acceptance tasks. The existing 72 stages and save keys are unchanged.


[رابط التشغيل المتوقع بعد تفعيل GitHub Pages](https://ibraheemodeh.github.io/-/) — هذا الرابط يتطلب إعداد GitHub Pages لأول مرة وقد لا يفتح قبل تفعيله. أو نزّل `index.html` وافتحه في المتصفح؛ الملف مستقل ولا يحتاج خادمًا أو اتصالًا بالإنترنت. يتضمن GitHub Actions كذلك ملفًا مضغوطًا باسم `Traffic-Twist-Offline` للتنزيل من تشغيل ناجح. المشروع مستقل ويستخدم رسومات وخرائط أصلية.

## اختبار واجهة 3D على المتصفح الحقيقي

- أضفنا فحصًا اختياريًا قابلًا لإعادة التشغيل: `qa/browser_smoke.py`. يتأكد من العرض على 320 و390 و1180 بكسل، وعدم تجاوز العرض، وقائمة اختيار الحافلات الـ30، والتبديل 3D/2D، وحركة حافلة واحدة، وإكمال المرحلة الأولى بثلاث نقرات فعلية والحصول على 20 عملة.
- لتنفيذه على الكمبيوتر بعد تثبيت Python: `python -m pip install playwright` ثم `python -m playwright install chromium` ثم `python qa/browser_smoke.py`. تحفظ لقطات العرض في `qa/screenshots/` محليًا. الاختبار اختياري ولا يستهلك دقائق GitHub Actions تلقائيًا.
- في Chromium داخل بيئة التطوير، مع غياب WebGL، عملت نسخة Canvas2D ثلاثية الأبعاد على المقاسات الثلاثة دون أخطاء. يبلغ متوسط زمن رسم الإطار في اختبار محلي مزدحم نحو 13 مللي ثانية بعد حذف الأسطح المخفية، مقابل 24 مللي ثانية قبل الإصلاح؛ **هذه قياسات على جهاز الاختبار فقط وليست ضمانًا لأداء الهاتف**.
- تم ضبط حركة الخروج ثلاثية الأبعاد مع تسجيل الحافلة في الموقف على نفس المدة (860 مللي ثانية)، ويُحترم خيار تقليل الحركة في النظام.
- **لا تزال مطابقة واجهة GOODROID والفحص على iPhone وAndroid حقيقيين وإعداد حزمة متجر التطبيقات بنودًا غير معتمدة**. لا يجوز اعتمادها تلقائيًا بمجرد نجاح اختبارات المتصفح.

## كاميرا إضافية للمراحل المزدحمة

- زر **🔎 تكبير** فوق مشهد 3D يدور بين 1× و1.12× و1.24× لسهولة الضغط على الحافلات الصغيرة في تحديات 9×9. إحداثيات الضغط تُحسب من مصفوفة الكاميرا نفسها، فلا يختلف مكان اللمس عن موقع المركبة.
- يمكن إرجاع العرض إلى 1× دون تغيير حالة المرحلة أو احتساب حركة.

## توزيع المواقف وتطوير المحطة

- أصبح الصف يشبه منطق الألعاب الازدحامية: **4 مواقف أساسية + 3 مواقف إضافية مقفلة**، إلى جانب موقف VIP. الخامس يفتح بأداة اللعبة، والسادس والسابع يمكن شراؤهما فقط بعملات اللعبة المكتسبة بالفوز (35 ثم 50 عملة). ليس هناك دفع حقيقي.
- حالة المواقف تُحفظ في استئناف المحاولة حتى 7 مواقف، كما تتم حماية مشتريات العملات من الضياع عند التراجع عن حركة سابقة. كل المراحل قابلة للحل بمواقفها الأساسية بلا شراء.
- تم تبسيط واجهة الهاتف: صف ركاب دائري ملوّن، ثم المواقف، ثم ساحة 3D الكبيرة، ثم الأدوات. أصبح الموقف الممتلئ يعرض رسمة حافلة أصلية مصغرة.
- يعرض مسار الركاب حتى 160 شخصًا يتحركون حركة خفيفة في أربع حارات دائرية، ويُعطّل التحريك تلقائيًا لمن اختار تقليل الحركة.
- تحسين أداء واجهة المراحل بتحديث قائمة الأزرار فقط حين يتغير المستوى أو النجوم، لا عند كل دفعة صعود ركاب.

## الحافلات الغامضة (مراحل التحدي)

- في المراحل 56 و60 و64 و68 و72 تظهر **حافلات غامضة**: الحافلة المحجوبة تُعرض بلون داكن وعلامة `?` ولا تكشف لونها في واجهة اختيار الحافلات. بمجرد فتح مسار خروجها يظهر لونها الأصلي. المحرك يحفظ اللون الصحيح أصلًا، ولذلك يبقى مسار الفوز سليمًا.
- تمت إضافة الميزة في Canvas3D وWebGL وواجهة 2D مع اختبار حالات الكشف والغموض، دون استعمال رسومات من اللعبة المرجعية.

## تحديات الزحام المتقدمة (المراحل 53–72)

- تمت إضافة **20 مرحلة أصيلة** على شبكة كبيرة 9×9، تضم **22–30 حافلة** لكل مستوى، ليكون هناك ازدحام فعلي أعلى من الـ7×7 السابقة.
- يتولد كل مستوى عكسيًا من ترتيب خروج صالح، لذلك يمكن إنهاؤه دون أدوات مدفوعة. المجموع الآن **72 مرحلة**، مع إبقاء أرقام وتقدم أول 52 مرحلة بلا تغيير.
- تم تقريب زاوية الكاميرا وجعلها أكثر امتلاءً بالشاشة دون اقتطاع حواف الطريق.

## تحسينات على تجربة اللعب الفعلية

- المنظور ثلاثي الأبعاد أصبح قابلًا للرسم بطريقة **Canvas2D ثلاثية الأبعاد برمجية** عند تعذّر WebGL؛ نفس الساحة والمجسّمات والإحداثيات وزاوية الكاميرا واختيار الحافلة، وليس مجرد الرجوع إلى صندوق HTML مائل.
- الحافلات **تحتفظ بألوانها حتى عند انسداد المسار**؛ تظهر علامة صغيرة مختلفة للمسار المحجوب بدل تحويل معظم الحافلات إلى اللون الرمادي. هذا يسهل قراءة ازدحام المراحل المتقدمة.
- زر `🚌 اختيار` الجديد يعرض قائمة كبيرة للحافلات بألوانها وأسهمها وحالة المخرج، ويمرّر الاختيار إلى قواعد المحرك الأصلية. مفيد خصوصًا على جوالات 320 بكسل والمراحل ذات الـ18 حافلة.
- حالة الموقف والصعود والتراجع والنجوم والمتجر والحفظ تبقى متصلة بنفس المحرك، مع احترام خيار `2D/3D`.

## واجهة WebGL ثلاثية الأبعاد — قيد التحقق على الأجهزة

- المشهد الرئيسي يستخدم WebGL **حقيقيًا عند توفره**: أرضية موقف بأبعاد XYZ، حافلات بصناديق ثلاثية الأبعاد لها عجلات وسقف وزجاج ومصابيح وسهم الاتجاه، وإضاءة لونية بسيطة وظلال ثابتة، وكاميرا يمكن تبديل زاويتها.
- لمس الحافلات داخل لوحة WebGL يُحدد المجسّم ويمرّ إلى **محرك اللعبة القديم نفسه**؛ أي أنه لا يختلق نجاحًا أو يكسر منطق المواقف والألوان، وتبقى المراحل 52 قابلة للعب.
- أزرار مباشرة فوق الساحة: «▦ 2D / 🧊 3D» و«🎥 زاوية». ويمكن استخدام أسهم لوحة المفاتيح ثم Enter بعد التركيز على مشهد WebGL.
- عند عدم دعم WebGL، يرسم التطبيق المشهد نفسه بمضلعات ثلاثية الأبعاد على Canvas2D، وإن لم تتوفر Canvas2D أيضًا يستخدم منظور CSS السابق تلقائيًا، أو يمكن العودة إلى 2D، مع حفظ اختيار العرض محليًا. لا توجد مكتبات أو نماذج أو تحميلات خارجية.
- **حد التحقق:** اختبارات المنطق وبيانات GPU الوهمية تنجح، لكن متصفح الاختبار الآلي في هذه البيئة لا يتيح WebGL فعليًا. لذلك لا ندعي اجتياز فحص بصري على بطاقة رسومية حقيقية أو على هاتف المستخدم بعد.

## عرض 3D بسيط بدون أي مكتبات خارجية

- الوضع الافتراضي الآن **3D خفيف باستخدام CSS 3D transforms**: ساحة بزاوية كاميرا مائلة ومنظور `perspective`، وكل باص له سقف مرتفع وأربعة جوانب مجسّمة بلونه الأصلي.
- زر **🧊 3D شغّال / ▦ 2D شغّال** موجود ضمن قائمة «المزيد»، ويمكن التبديل مباشرة دون إعادة المرحلة؛ تفضيل العرض يُحفظ في `trafficTwistViewModeV1` وهو مستقل عن حفظ التقدم.
- يعمل ملف `index.html` بمفرده دون Three.js أو Unity أو أي اتصالات؛ تبقى الحافلات أزرارًا قابلة للمس، وقوانين الخروج والصعود والـ52 مرحلة كما هي.
- هذا **منظور ثلاثي الأبعاد مبسط حقيقي بطبقات CSS** وليس محرك ألعاب 3D ومجسمات شبكية مع إضاءة فيزيائية. إذا اتجهنا لاحقًا إلى 3D كامل، يلزم WebGL / Godot / Unity.

## تحسين شكل الحافلات والحركة — نسخة الاتجاهات الأصلية

- كل حافلة على الساحة ترسم الآن بدالة SVG أصلية ذات جسم ملون وسقف وزجاج جانبي وأمامي ومصابيح وعجلات وسهم على السقف. تدوير النموذج يعتمد على اتجاه الحافلة فعلًا (يمين/يسار/فوق/تحت)، بدل صندوق CSS بسيط.
- حركة الخروج تتبع خطوتين واضحتين: الخروج أولًا حسب السهم ثم الانتقال إلى الموقف؛ الصعود يعرض شخصين منفصلين لكل دفعة عندما يسمح الجهاز بالحركة. تفضيل **تقليل الحركة** يلغي المؤثرات دون تعطيل قواعد اللعبة.
- ما زال هذا تصميم 2.5D أصليًا لا يستخدم Unity ولا أصول GOODROID؛ ويحتاج فحصًا على أجهزة حقيقية قبل ادعاء المطابقة الكاملة.

## واجهة الألعاب ذات المنظور المجسّم (نسخة Arcade World)

- التصميم الافتراضي أصبح رأسيًا مثل تجربة الهاتف: عرض المستوى والعملات، مسار الركاب المنحني أعلى الساحة، المواقف، حافلات مضاءة ذات ظلال وعجلات، وأدوات دائرية أسفل اللعبة. لا تُستخدم أي صور أو مجسمات من اللعبة المرجعية.
- الركاب يُرسمون كأشخاص بأجسام ووجوه وألوان فعلية بدل نقاط ملونة، ويُحدّث عددهم مع تقدم الصعود. لا يعتمد الأمر على صور مستوردة، بل SVG مولّد من حالة اللعبة الحقيقية.
- تم إخفاء اختيار المراحل خلف زر خريطة قابل للفتح والإغلاق، وتقليل ازدحام الشاشة بالعدادات الجانبية وتحويل أزرار التحكم إلى شريط بأربع وظائف مع قائمة إضافية قابلة للفتح، وإضافة إشارة تعليمية للحافلة الأولى القابلة للحركة. جميع وظائف المراحل والنقاط والتراجع والأدوات السابقة باقية.
- هذه محاكاة **2.5D مرسومة بالمتصفح**، وليست محرك Unity ثلاثي الأبعاد ولا نقلًا لأصول GOODROID. مطابقة الحركة والمراحل الأصلية بالكامل ما زالت تحتاج متابعة.

- **12 مرحلة ازدحام متقدمة** (المستويات 41–52) فيها من 12 إلى 18 حافلة، على شبكة 7×7. تُبنى بتوزيعات ثابتة قابلة للتكرار؛ وتُختبر مسارات خروجها واحدًا واحدًا بلا أدوات. يبقى حفظ أول 40 مرحلة كما هو، دون تبديل مواقعها أو أرقامها.

## تشغيل اللعبة والنشر

- **طريقة مضمونة للاختبار دون استضافة:** افتح [GitHub Actions](https://github.com/ibraheemodeh/-/actions/workflows/traffic-twist-ci.yml)، واختر تشغيلًا ناجحًا على `main` ثم قسم `Artifacts` ثم حمّل `Traffic-Twist-Offline`. فك الملف وافتح `index.html` محليًا على الكمبيوتر.
- **الرابط الدائم:** افتح [Settings → Pages](https://github.com/ibraheemodeh/-/settings/pages)، واجعل `Source = GitHub Actions`، واحفظ الإعداد. ملف `.github/workflows/traffic-twist-pages.yml` ينشر التطبيق بعد كل دمج إلى `main`. إعداد Pages يتطلب صلاحيات مالك المستودع وقد لا يمكن فعله من الموصل الحالي.
- لا تعتمد على `htmlpreview.github.io` الذي فشل سابقًا؛ تنزيل HTML مستقل أو تشغيل GitHub Pages بعد إعداده هما طريقتا الاختبار الموثوقتان.

## واجهة Transit World المستلهمة من أسلوب ألعاب حافلات GOODROID

- تم اعتماد تسلسل لعب عمودي واضح: **ركاب على مسار U حيّ** في الأعلى، ثم **صف VIP + المواقف الأربعة**، ثم **ساحة الحافلات**، وأخيرًا **أدوات دائرية كبيرة** في الأسفل.
- المسار المنحني مرسوم بعناصر SVG أصلية في التطبيق نفسه؛ كل دائرة تمثل راكبًا ما زال ينتظر وفق بيانات المرحلة الحقيقية. تعرض اللوحة حتى 160 راكبًا بصريًا لتجنب الحمل الزائد؛ عدد الركاب الفعلي الكامل يظل ظاهرًا في العداد.
- رسوم الحافلات والمواقف جديدة عبر CSS؛ زادت حيوية الألوان والظلال والنوافذ والأسهم ووضوح المواقف المشغولة والمحجوبة. لا تُستخدم صور أو ملفات أو شعار اللعبة المرجعية.
- تصميم متجاوب لعرض الجوال العمودي والكمبيوتر دون تغيير قواعد أي مرحلة. الثيم الليلي والنهاري ما زالا متاحين.
- مرجع إلهام تجربة اللعب فقط: [Bus Traffic Fever! على Google Play](https://play.google.com/store/apps/details?id=jp.co.goodroid.hyper.busflow) من GOODROID. المشروع مستقل وليس نسخة رسمية أو مطابقة فنية.
- تحقّق GitHub Actions من منطق المراحل الاثنتين والخمسين، وعرض عدّاد الركاب المتغير على مسار المحطة، ومكوّنات الواجهة. **لا تزال مراجعة عرض فعلي على iOS/Android، ومطابقة تفاصيل الحركة والمؤثرات بمشاهدة لعب فعلية مطلوبة**.

## الموجود الآن

- **80 مرحلة**: المراحل 1–40 تمهيدية 5×5، والمراحل 41–52 مزدحمة 7×7، والمراحل 53–72 تحديات 9×9 من 22 إلى 30 حافلة، والمراحل 73–80 أساطيل مختلطة 6/16/24 راكبًا. تظهر أنفاق في 73 و75 و77 و79، وتوقيت طوارئ في 77–80. بعض التخطيطات مشتقة آليًا بآلية توليد محددة وثابتة؛ لكل مرحلة مسار حل تختبره CI دون أدوات مدفوعة.
- أربع مواقف عادية قابلة للزيادة، وصعود ركاب متدرج لمجموعتين ظاهرتين؛ الحافلات القديمة سعتها 16 راكبًا والجديدة 6 أو 16 أو 24 بحسب نوعها، وتغادر عند امتلائها.
- تلميح اختياري يحسب حركة ضمن مسار فوز من وضع اللوحة الحالي دون استهلاك أدوات. إذا لم يوجد مسار دون أداة، يوضح ذلك بدل اقتراح حركة مضللة.
- أدوات مجانية للتجربة: ترتيب مجموعة ركاب لاحقة، تبديل وجهتي حافلتين في الساحة، VIP لالتقاط حافلة محجوبة إلى موقف مستقل، وموقف خامس مؤقت للمرحلة.
- تقدم المراحل والعملات واستعمالات الأدوات وحالة المحاولة الجارية محفوظة محليًا في المتصفح؛ يستأنف تحديث الصفحة المحاولة من آخر حركة مكتملة. سجل النجوم لكل مرحلة محفوظ أيضًا (3 نجوم دون تلميحات أو أدوات، نجمتان باستعمال أحدهما، ونجمة باستعمالهما معًا). يمكن إعادة لعب مرحلة مفتوحة من أزرار المراحل.
- زر التراجع عن آخر عملية، بما فيها إرسال حافلة أو استعمال أداة؛ يحتفظ التطبيق بآخر 12 عملية أثناء الجلسة الجارية. اختصار Ctrl+Z للتراجع وH لطلب تلميح. لا يمتد سجل التراجع إلى ما بعد إعادة تحميل الصفحة، لكن حالة المحاولة محفوظة. التراجع غير متاح أثناء حركة الباص أو بعد نهاية المرحلة.
- تطوير واجهة GUI: لوحة لعب أكبر وواضحة على الشاشات الصغيرة بدل التقييد السابق بارتفاع الهاتف، تخطيط عمودي للأجهزة اللوحية، بطاقات ركاب ومواقف أوضح، وأزرار أدوات ولمس محسّنة.
- متجر أدوات داخل اللعبة بالعملات المكتسبة من الفوز فقط: ترتيب 20 عملة، تبديل 25، وVIP مقابل 30. لا إعلانات أو دفع أو متجر خارجي. أصلحنا استئناف اللعبة بعد شراء أكثر من أداتين من الصنف نفسه؛ حد الحفظ 99 لكل أداة.
- مؤثرات صوتية قصيرة أصلية مولّدة من المتصفح للحركة والاصطدام والصعود والفوز؛ **مغلقة افتراضيًا** ويُحفظ خيار تشغيلها بمفتاح مستقل `trafficTwistSoundV1`. شاشة الفوز تتضمن مؤثرات احتفال تحترم إعداد تقليل الحركة.
- ثيمان بصريان: نهاري ملوّن (الافتراضي) وليلي اختياري من زر أعلى الصفحة؛ يُحفظ الاختيار محليًا بمفتاح منفصل `trafficTwistThemeV1` دون التأثير في تقدم اللعب.
- إبراز الحافلات المحجوبة بصريًا، تمييز المجموعة الثانية القادمة في الطابور، إظهار نسبة الإنجاز الرقمية بجانب شريط التقدم، تحسين ظهور الرسائل، حالات التركيز للوحة المفاتيح وتقليل الحركة ومعلومات قارئ الشاشة.
- عالم لعب مشرق ورسوم متجهة أصلية للباصات والركاب والمواقف. تظهر حركة خروج الباص والصعود وتُراعى تفضيلات تقليل الحركة. تخطيط مكتبي متجاور وتخطيط عمودي للجوال. لا إعلانات ولا مشتريات مفعلة.

## حدود المطابقة

فحصنا Bus Traffic Fever! عمليًا في المراحل 1–4 وبداية 5. شوهدت أربعة مواقف أساسية، اتجاهات خروج، الحجب، صعود متزامن، وأدوات Sort وShuffle وVIP. شوهد أن امتلاء المواقف وحده لا يسبب خسارة فورية، وأن VIP مستقل، وأن إضافة موقف أو إنقاذ المحاولة لا يمسحان اللوحة كلها. التفاصيل الدقيقة لخوارزمية الصعود ومهلة Out of Slot والاقتصاد لم تُحسم. تطبيق الأدوات وعدد الركاب هنا تصميم تجريبي أصلي، وليس مطابقة مؤكدة للمرجع. لم ننسخ أصوله البصرية أو نصوصه.

## الاختبارات الآلية

شغّل `node --test tests/*.test.mjs` باستخدام Node.js 22 أو أحدث مع Python 3 المثبت لتوليد الأيقونات. تغطي الاختبارات **كل المراحل الثمانين**، هندسة الحافلات والحجب، حفظ الجلسة والاستعادة بعد التبديل، سعات الركاب والأنفاق والطوارئ، وتحليل JavaScript وملفات PWA. يعمل ملف `.github/workflows/traffic-twist-ci.yml` على GitHub Actions عند التحديث وطلب الدمج. هذا **ليس** بديلاً عن فحص اللعب على هاتف حقيقي أو اختبار أدوات الواجهة جميعها تفاعليًا.

## التحقق

جُرّبت المرحلة الأولى في المتصفح حتى الفوز، وحركة الخروج الجديدة ثم الصعود. جُرّب في الثانية حجب الباص وإضافة موقف مؤقت وإعادة المرحلة وترتيب الركاب في النسخة السابقة. فُحصت مسارات حل المراحل الأربع والعشرين دون استخدام أدوات بمنطق الخروج والمواقف والطابور. لا تزال لقطة هاتف فعلي والتحقق من جميع الأدوات والأحجام مطلوبة قبل اعتماد اللعبة أو نشرها في متجر.

## اعتماد المرحلة الحالية

كل مرحلة من الثمانين لها مسار فوز دون أدوات مثبت باختبارات منطقية؛ هذا لا يغني عن اختبار التفاعل على أجهزة فعلية. مكافأة 20 عملة تُمنح مرة واحدة لكل مرحلة، ويمكن صرفها داخل متجر الأدوات الافتراضي (بدون دفع حقيقي). نظام النجوم تجريبي. التقدم محفوظ في localStorage للمتصفح نفسه، ولا ينتقل بين الأجهزة. النشر على GitHub Pages يحتاج تفعيل إعداد Pages؛ الإعلانات والمشتريات الحقيقية ونسخة Android/iOS الأصلية لم تنفذ.
