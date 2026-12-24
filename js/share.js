// The "install, bookmark, share" sheet. pwa.js loads this file on the first tap of a [data-keep] button.
// The words come from keep_strings.py.
(function () {
  var TEXT = {"en":{"title":"Save or share","install":"Install app","instp":"Opens from its own icon, without the browser bar. Nothing to download from a store.","fav":"Add to favorites","share":"Share","send":"Share with an app","copy":"Copy link","copied":"Copied","close":"Close","mail":"Email","ios1":"Tap {s} Share. If you do not see it, tap {m} first.","ios2":"Scroll down and tap “Add to Home Screen”.","ios3":"Tap “Add”.","and1":"Tap {m} next to the address bar.","and2":"Tap “Install and create shortcut” or “Add to Home screen”, then “Install”.","mac":"In the menu bar, choose File > Add to Dock.","pc":"Click the install icon at the end of the address bar. No icon? The app may already be installed, or you can open this page in Chrome or Edge.","inapp":"You are in a browser inside another app. Copy the link, open it in Safari or Chrome, then install.","favpc":"Press {k} to save this page.","favios":"Tap {s} Share, then “Add Bookmark”.","favand":"Tap {m}, then the star {b}."},"vi":{"title":"Lưu hoặc chia sẻ","install":"Cài ứng dụng","instp":"Mở bằng biểu tượng riêng, không có thanh trình duyệt. Không cần tải từ cửa hàng ứng dụng.","fav":"Thêm vào yêu thích","share":"Chia sẻ","send":"Gửi qua ứng dụng","copy":"Sao chép link","copied":"Đã sao chép","close":"Đóng","mail":"Email","ios1":"Chạm {s} Chia sẻ. Nếu không thấy, chạm {m} trước.","ios2":"Cuộn xuống, chạm “Thêm vào Màn hình chính”.","ios3":"Chạm “Thêm”.","and1":"Chạm {m} cạnh thanh địa chỉ.","and2":"Chạm “Cài đặt và tạo lối tắt” hoặc “Thêm vào Màn hình chính”, rồi chạm “Cài đặt”.","mac":"Trên thanh menu, chọn Tệp > Thêm vào Dock.","pc":"Bấm biểu tượng cài đặt ở cuối thanh địa chỉ. Không thấy? Có thể máy đã cài rồi, hoặc bạn hãy mở trang này bằng Chrome hay Edge.","inapp":"Bạn đang xem trong trình duyệt của một ứng dụng khác. Hãy sao chép link, mở bằng Safari hoặc Chrome rồi cài.","favpc":"Nhấn {k} để lưu trang này.","favios":"Chạm {s} Chia sẻ, rồi chọn “Thêm dấu trang”.","favand":"Chạm {m}, rồi chạm ngôi sao {b}."},"zh":{"title":"收藏或分享","install":"安装应用","instp":"从单独的图标打开，没有浏览器地址栏，也不用去应用商店下载。","fav":"加入收藏","share":"分享","send":"通过应用分享","copy":"复制链接","copied":"已复制","close":"关闭","mail":"电子邮件","ios1":"轻点 {s}“共享”。如果没有看到，请先轻点 {m}。","ios2":"向下滚动，轻点“添加到主屏幕”。","ios3":"轻点“添加”。","and1":"点按地址栏旁边的 {m}。","and2":"点按“安装并创建快捷方式”或“添加到主屏幕”，然后点按“安装”。","mac":"在菜单栏中选取“文件”>“添加到程序坞”。","pc":"点击地址栏末尾的安装图标。没有图标？可能已经安装过，或者请用 Chrome 或 Edge 打开本页。","inapp":"您正在使用其他应用内的浏览器。请复制链接，在 Safari 或 Chrome 中打开后再安装。","favpc":"按 {k} 收藏本页。","favios":"轻点 {s}“共享”，然后轻点“添加书签”。","favand":"点按 {m}，然后点按星标 {b}。"},"ja":{"title":"保存・共有","install":"アプリをインストール","instp":"専用アイコンから、アドレスバーなしで開けます。ストアからのダウンロードは不要です。","fav":"お気に入りに追加","share":"共有","send":"アプリで共有","copy":"リンクをコピー","copied":"コピーしました","close":"閉じる","mail":"メール","ios1":"{s}（共有）をタップします。見当たらない場合は、先に {m} をタップします。","ios2":"下にスクロールし、「ホーム画面に追加」をタップします。","ios3":"「追加」をタップします。","and1":"アドレスバーの横の {m} をタップします。","and2":"「インストールしてショートカットを作成」または「ホーム画面に追加」をタップし、「インストール」をタップします。","mac":"メニューバーで「ファイル」>「Dockに追加」を選択します。","pc":"アドレスバーの右端にあるインストールアイコンをクリックします。表示されない場合は、すでにインストール済みの可能性があります。または Chrome か Edge でこのページを開いてください。","inapp":"別のアプリ内のブラウザで表示しています。リンクをコピーし、Safari か Chrome で開いてからインストールしてください。","favpc":"{k} を押すと、このページを保存できます。","favios":"{s}（共有）をタップし、「ブックマークを追加」を選びます。","favand":"{m} をタップし、星 {b} をタップします。"},"ko":{"title":"저장 또는 공유","install":"앱 설치","instp":"브라우저 주소창 없이 전용 아이콘으로 열립니다. 스토어에서 내려받을 필요가 없습니다.","fav":"즐겨찾기에 추가","share":"공유","send":"앱으로 공유","copy":"링크 복사","copied":"복사했습니다","close":"닫기","mail":"이메일","ios1":"{s} 공유를 탭하세요. 보이지 않으면 먼저 {m} 을(를) 탭하세요.","ios2":"아래로 스크롤해 ‘홈 화면에 추가’를 탭하세요.","ios3":"‘추가’를 탭하세요.","and1":"주소 표시줄 옆의 {m} 을(를) 탭하세요.","and2":"‘설치 및 바로가기 만들기’ 또는 ‘홈 화면에 추가’를 탭한 다음 ‘설치’를 탭하세요.","mac":"메뉴 막대에서 파일 > Dock에 추가를 선택하세요.","pc":"주소 표시줄 끝의 설치 아이콘을 클릭하세요. 아이콘이 없다면 이미 설치되었을 수 있습니다. 또는 Chrome이나 Edge에서 이 페이지를 여세요.","inapp":"다른 앱 안의 브라우저로 보고 있습니다. 링크를 복사해 Safari나 Chrome에서 연 다음 설치하세요.","favpc":"{k} 를 누르면 이 페이지가 저장됩니다.","favios":"{s} 공유를 탭한 다음 ‘북마크 추가’를 선택하세요.","favand":"{m} 을(를) 탭한 다음 별표 {b} 를 탭하세요."},"es":{"title":"Guardar o compartir","install":"Instalar app","instp":"Se abre desde su propio icono, sin la barra del navegador. No hay que descargar nada de una tienda.","fav":"Añadir a favoritos","share":"Compartir","send":"Compartir con una app","copy":"Copiar enlace","copied":"Copiado","close":"Cerrar","mail":"Correo","ios1":"Toca {s} Compartir. Si no lo ves, toca antes {m}.","ios2":"Desplázate hacia abajo y toca “Añadir a pantalla de inicio”.","ios3":"Toca “Añadir”.","and1":"Toca {m} junto a la barra de direcciones.","and2":"Toca “Instalar y crear acceso directo” o “Añadir a pantalla de inicio” y luego “Instalar”.","mac":"En la barra de menús, elige Archivo > Añadir al Dock.","pc":"Haz clic en el icono de instalación al final de la barra de direcciones. ¿No aparece? Quizá ya esté instalada; si no, abre esta página en Chrome o Edge.","inapp":"Estás en el navegador de otra app. Copia el enlace, ábrelo en Safari o Chrome e instálala desde allí.","favpc":"Pulsa {k} para guardar esta página.","favios":"Toca {s} Compartir y luego “Añadir marcador”.","favand":"Toca {m} y luego la estrella {b}."},"pt":{"title":"Salvar ou compartilhar","install":"Instalar app","instp":"Abre pelo próprio ícone, sem a barra do navegador. Não precisa baixar nada de uma loja.","fav":"Adicionar aos favoritos","share":"Compartilhar","send":"Compartilhar por um app","copy":"Copiar link","copied":"Copiado","close":"Fechar","mail":"E-mail","ios1":"Toque em {s} Compartilhar. Se não aparecer, toque antes em {m}.","ios2":"Role para baixo e toque em “Adicionar à Tela de Início”.","ios3":"Toque em “Adicionar”.","and1":"Toque em {m} ao lado da barra de endereço.","and2":"Toque em “Instalar e criar atalho” ou “Adicionar à tela inicial” e depois em “Instalar”.","mac":"Na barra de menus, selecione Arquivo > Adicionar ao Dock.","pc":"Clique no ícone de instalação no fim da barra de endereço. Não apareceu? O app talvez já esteja instalado; se não, abra esta página no Chrome ou no Edge.","inapp":"Você está no navegador de outro app. Copie o link, abra no Safari ou no Chrome e instale por lá.","favpc":"Pressione {k} para salvar esta página.","favios":"Toque em {s} Compartilhar e depois em “Adicionar Favorito”.","favand":"Toque em {m} e depois na estrela {b}."},"fr":{"title":"Enregistrer ou partager","install":"Installer l’appli","instp":"S’ouvre depuis sa propre icône, sans la barre du navigateur. Rien à télécharger dans une boutique.","fav":"Ajouter aux favoris","share":"Partager","send":"Partager avec une appli","copy":"Copier le lien","copied":"Copié","close":"Fermer","mail":"E-mail","ios1":"Touchez {s} Partager. S’il n’apparaît pas, touchez d’abord {m}.","ios2":"Faites défiler vers le bas et touchez « Sur l’écran d’accueil ».","ios3":"Touchez « Ajouter ».","and1":"Appuyez sur {m} à côté de la barre d’adresse.","and2":"Appuyez sur « Installer et créer un raccourci » ou « Ajouter à l’écran d’accueil », puis sur « Installer ».","mac":"Dans la barre de menus, choisissez Fichier > Ajouter au Dock.","pc":"Cliquez sur l’icône d’installation au bout de la barre d’adresse. Pas d’icône ? L’appli est peut-être déjà installée ; sinon, ouvrez cette page dans Chrome ou Edge.","inapp":"Vous êtes dans le navigateur d’une autre appli. Copiez le lien, ouvrez-le dans Safari ou Chrome, puis installez.","favpc":"Appuyez sur {k} pour enregistrer cette page.","favios":"Touchez {s} Partager, puis « Ajouter un signet ».","favand":"Appuyez sur {m}, puis sur l’étoile {b}."},"de":{"title":"Speichern oder teilen","install":"App installieren","instp":"Öffnet sich über ein eigenes Symbol, ohne Browserleiste. Kein Download aus einem Store nötig.","fav":"Zu Favoriten hinzufügen","share":"Teilen","send":"Mit einer App teilen","copy":"Link kopieren","copied":"Kopiert","close":"Schließen","mail":"E-Mail","ios1":"Tippe auf {s} Teilen. Falls es fehlt, tippe zuerst auf {m}.","ios2":"Scrolle nach unten und tippe auf „Zu Home-Bildschirm hinzufügen“.","ios3":"Tippe auf „Hinzufügen“.","and1":"Tippe auf {m} neben der Adressleiste.","and2":"Tippe auf „Installieren und Verknüpfung erstellen“ oder „Zum Startbildschirm hinzufügen“ und dann auf „Installieren“.","mac":"Wähle in der Menüleiste Ablage > Zum Dock hinzufügen.","pc":"Klicke auf das Installationssymbol am Ende der Adressleiste. Kein Symbol? Vielleicht ist die App schon installiert; sonst öffne diese Seite in Chrome oder Edge.","inapp":"Du bist im Browser einer anderen App. Kopiere den Link, öffne ihn in Safari oder Chrome und installiere dort.","favpc":"Drücke {k}, um diese Seite zu speichern.","favios":"Tippe auf {s} Teilen und dann auf „Lesezeichen hinzufügen“.","favand":"Tippe auf {m} und dann auf den Stern {b}."},"id":{"title":"Simpan atau bagikan","install":"Instal aplikasi","instp":"Dibuka dari ikonnya sendiri, tanpa bilah browser. Tidak perlu mengunduh dari toko aplikasi.","fav":"Tambahkan ke favorit","share":"Bagikan","send":"Bagikan lewat aplikasi","copy":"Salin tautan","copied":"Tersalin","close":"Tutup","mail":"Email","ios1":"Ketuk {s} Bagikan. Jika tidak terlihat, ketuk {m} dulu.","ios2":"Gulir ke bawah, lalu ketuk “Tambah ke Layar Utama”.","ios3":"Ketuk “Tambah”.","and1":"Ketuk {m} di samping kolom URL.","and2":"Ketuk “Instal dan buat pintasan” atau “Tambahkan ke Layar utama”, lalu “Instal”.","mac":"Dari bar menu, pilih File > Tambahkan ke Dock.","pc":"Klik ikon instal di ujung kolom URL. Tidak ada ikon? Mungkin aplikasi sudah terpasang, atau buka halaman ini di Chrome atau Edge.","inapp":"Anda memakai browser di dalam aplikasi lain. Salin tautan, buka di Safari atau Chrome, lalu instal.","favpc":"Tekan {k} untuk menyimpan halaman ini.","favios":"Ketuk {s} Bagikan, lalu “Tambah Penanda”.","favand":"Ketuk {m}, lalu bintang {b}."},"th":{"title":"บันทึกหรือแชร์","install":"ติดตั้งแอป","instp":"เปิดจากไอคอนของตัวเอง ไม่มีแถบเบราว์เซอร์ และไม่ต้องดาวน์โหลดจากสโตร์","fav":"เพิ่มในรายการโปรด","share":"แชร์","send":"แชร์ผ่านแอป","copy":"คัดลอกลิงก์","copied":"คัดลอกแล้ว","close":"ปิด","mail":"อีเมล","ios1":"แตะ {s} แชร์ หากไม่เห็น ให้แตะ {m} ก่อน","ios2":"เลื่อนลงแล้วแตะ “เพิ่มไปยังหน้าจอโฮม”","ios3":"แตะ “เพิ่ม”","and1":"แตะ {m} ข้างแถบที่อยู่","and2":"แตะ “ติดตั้งและสร้างทางลัด” หรือ “เพิ่มลงในหน้าจอหลัก” แล้วแตะ “ติดตั้ง”","mac":"จากแถบเมนู เลือก ไฟล์ > เพิ่มไปยัง Dock","pc":"คลิกไอคอนติดตั้งที่ท้ายแถบที่อยู่ หากไม่มีไอคอน แอปอาจติดตั้งอยู่แล้ว หรือเปิดหน้านี้ใน Chrome หรือ Edge","inapp":"คุณกำลังใช้เบราว์เซอร์ภายในแอปอื่น ให้คัดลอกลิงก์ เปิดใน Safari หรือ Chrome แล้วจึงติดตั้ง","favpc":"กด {k} เพื่อบันทึกหน้านี้","favios":"แตะ {s} แชร์ แล้วเลือก “เพิ่มที่คั่นหน้า”","favand":"แตะ {m} แล้วแตะดาว {b}"},"ar":{"title":"حفظ أو مشاركة","install":"تثبيت التطبيق","instp":"يفتح من أيقونته الخاصة من دون شريط المتصفح، ولا حاجة إلى التنزيل من متجر.","fav":"إضافة إلى المفضلة","share":"مشاركة","send":"مشاركة عبر تطبيق","copy":"نسخ الرابط","copied":"تم النسخ","close":"إغلاق","mail":"البريد الإلكتروني","ios1":"اضغط على {s} مشاركة. إذا لم تجدها، فاضغط أولًا على {m}.","ios2":"مرِّر لأسفل واضغط على \"إضافة إلى الشاشة الرئيسية\".","ios3":"اضغط على \"إضافة\".","and1":"اضغط على {m} بجانب شريط العناوين.","and2":"اضغط على \"التثبيت وإنشاء اختصار\" أو \"الإضافة إلى الشاشة الرئيسية\"، ثم \"تثبيت\".","mac":"من شريط القوائم، اختر \"ملف\" ثم \"الإضافة إلى شريط الأيقونات\".","pc":"انقر على أيقونة التثبيت في نهاية شريط العناوين. إذا لم تظهر، فقد يكون التطبيق مثبتًا بالفعل، أو افتح هذه الصفحة في Chrome أو Edge.","inapp":"أنت تستخدم متصفحًا داخل تطبيق آخر. انسخ الرابط وافتحه في Safari أو Chrome، ثم ثبّت التطبيق.","favpc":"اضغط على {k} لحفظ هذه الصفحة.","favios":"اضغط على {s} مشاركة، ثم \"إضافة إشارة مرجعية\".","favand":"اضغط على {m}، ثم على النجمة {b}."},"hi":{"title":"सहेजें या शेयर करें","install":"ऐप इंस्टॉल करें","instp":"अपने आइकॉन से, ब्राउज़र बार के बिना खुलता है। किसी स्टोर से डाउनलोड करने की ज़रूरत नहीं।","fav":"पसंदीदा में जोड़ें","share":"शेयर करें","send":"किसी ऐप से शेयर करें","copy":"लिंक कॉपी करें","copied":"कॉपी हो गया","close":"बंद करें","mail":"ईमेल","ios1":"{s} शेयर करें पर टैप करें। न दिखे तो पहले {m} पर टैप करें।","ios2":"नीचे स्क्रॉल करें और “होम स्क्रीन पर जोड़ें” पर टैप करें।","ios3":"“जोड़ें” पर टैप करें।","and1":"पता बार के पास {m} पर टैप करें।","and2":"“इंस्टॉल करें और शॉर्टकट बनाएं” या “होम स्क्रीन पर जोड़ें” पर टैप करें, फिर “इंस्टॉल करें” पर।","mac":"मेन्यू बार में File > Add to Dock चुनें।","pc":"पता बार के आख़िर में इंस्टॉल आइकॉन पर क्लिक करें। आइकॉन नहीं दिख रहा? शायद ऐप पहले से इंस्टॉल है, नहीं तो यह पेज Chrome या Edge में खोलें।","inapp":"आप किसी दूसरे ऐप के अंदर वाले ब्राउज़र में हैं। लिंक कॉपी करें, Safari या Chrome में खोलें, फिर इंस्टॉल करें।","favpc":"यह पेज सहेजने के लिए {k} दबाएं।","favios":"{s} शेयर करें पर टैप करें, फिर “बुकमार्क जोड़ें” पर।","favand":"{m} पर टैप करें, फिर तारे {b} पर।"},"ru":{"title":"Сохранить или поделиться","install":"Установить приложение","instp":"Открывается со своего значка, без панели браузера. Скачивать из магазина ничего не нужно.","fav":"Добавить в избранное","share":"Поделиться","send":"Отправить через приложение","copy":"Копировать ссылку","copied":"Скопировано","close":"Закрыть","mail":"Эл. почта","ios1":"Коснитесь {s} «Поделиться». Если кнопки нет, сначала коснитесь {m}.","ios2":"Прокрутите вниз и коснитесь «На экран „Домой“».","ios3":"Коснитесь «Добавить».","and1":"Нажмите {m} рядом с адресной строкой.","and2":"Нажмите «Установить и создать ярлык» или «Добавить на главный экран», затем «Установить».","mac":"В строке меню выберите «Файл» > «Добавить в Dock».","pc":"Нажмите значок установки в конце адресной строки. Нет значка? Возможно, приложение уже установлено, или откройте эту страницу в Chrome или Edge.","inapp":"Вы в браузере внутри другого приложения. Скопируйте ссылку, откройте её в Safari или Chrome и установите оттуда.","favpc":"Нажмите {k}, чтобы сохранить эту страницу.","favios":"Коснитесь {s} «Поделиться», затем «Добавить закладку».","favand":"Нажмите {m}, затем звёздочку {b}."}};
  var root = document.documentElement, T = TEXT[root.lang] || TEXT.en;
  var ua = navigator.userAgent || "";
  var ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var android = /Android/.test(ua), mac = !ios && /Macintosh/.test(ua);
  var safari = /Safari\//.test(ua) && !/Chrom|Edg|OPR|Firefox/.test(ua);
  var inapp = /FBAN|FBAV|Instagram|Zalo|Line\/|MicroMessenger|KAKAOTALK|TikTok|musical_ly|BytedanceWebview|; wv\)/i.test(ua);
  var ICON = {
    s: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/></svg>',
    m: '<svg viewBox="0 0 24 24" aria-hidden="true" class="dots"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>',
    b: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.7 5.8 6.3.8-4.6 4.3 1.2 6.2-5.6-3.1-5.6 3.1 1.2-6.2L3 9.6l6.3-.8z"/></svg>',
    k: '<kbd dir="ltr">' + (mac ? "⌘ D" : root.lang === "de" ? "Strg + D" : "Ctrl + D") + "</kbd>"
  };
  if (android) ICON.m = ICON.m.replace('class="dots"', 'class="dots up"');
  function fill(text) { return text.replace(/\{(\w)\}/g, function (_, k) { return ICON[k]; }); }
  function installed() { return matchMedia("(display-mode: standalone)").matches || navigator.standalone === true || root.classList.contains("is-installed"); }

  // The clean address of the page, without anything a visitor typed into it.
  var canonical = document.querySelector('link[rel="canonical"]');
  var url = canonical ? canonical.href : location.origin + "/";
  var title = document.title, u = encodeURIComponent(url), t = encodeURIComponent(title);
  var links = [["Facebook", "https://www.facebook.com/sharer/sharer.php?u=" + u], ["X", "https://x.com/intent/post?url=" + u + "&text=" + t], ["WhatsApp", "https://wa.me/?text=" + t + "%20" + u], ["Telegram", "https://t.me/share/url?url=" + u + "&text=" + t]];
  if (/^(ja|th)$/.test(root.lang)) links.unshift(["LINE", "https://social-plugins.line.me/lineit/share?url=" + u]);
  links.push([T.mail, "mailto:?subject=" + t + "&body=" + u]);

  function steps(list) { return '<ol class="steps">' + list.map(function (x) { return "<li><span>" + fill(x) + "</span></li>"; }).join("") + "</ol>"; }
  function howInstall() {
    if (inapp) return "<p>" + T.inapp + "</p>";
    if (ios) return steps([T.ios1, T.ios2, T.ios3]);
    if (android) return steps([T.and1, T.and2]);
    return "<p>" + (mac && safari ? T.mac : T.pc) + "</p>";
  }

  var box = document.createElement("dialog");
  box.className = "keep-sheet";
  box.setAttribute("aria-labelledby", "keep-title");
  box.innerHTML = '<div class="keep-head"><h2 id="keep-title" tabindex="-1"></h2><button type="button" data-do="close" aria-label="' + T.close + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg></button></div>' +
    '<section data-part="install"><h3>' + T.install + '</h3><p>' + T.instp + '</p><button type="button" class="btn" data-do="install">' + T.install + '</button><div data-how>' + howInstall() + "</div></section>" +
    '<section data-part="fav"><h3>' + T.fav + "</h3><p>" + fill(ios ? T.favios : android ? T.favand : T.favpc) + "</p></section>" +
    '<section data-part="share"><h3>' + T.share + '</h3><div class="keep-acts"><button type="button" class="btn" data-do="send">' + T.send + '</button><button type="button" class="btn quiet" data-do="copy" aria-live="polite">' + T.copy + '</button></div><p class="keep-links">' +
    links.map(function (l) { return '<a href="' + l[1] + '" target="_blank" rel="noopener noreferrer">' + l[0] + "</a>"; }).join("") + "</p></section>";
  document.body.appendChild(box);
  function get(sel) { return box.querySelector(sel); }
  var opener = null;

  function show(part) {
    var done = installed(), ready = !!window.keepPrompt;
    [].forEach.call(box.querySelectorAll("section"), function (s) {
      var name = s.dataset.part;
      s.hidden = part ? name !== part && !(part === "install" && inapp && name === "share") : done && name !== "share";
    });
    box.classList.toggle("is-one", !!part);
    get("#keep-title").textContent = part ? T[part] : T.title;
    get('[data-do="install"]').hidden = !ready;
    get("[data-how]").hidden = ready;
    get('[data-do="send"]').hidden = !navigator.share;
    get(".keep-links").hidden = !!navigator.share && (ios || android); // the phone's own share menu has all of these
    get('[data-do="copy"]').textContent = T.copy;
    if (!box.open) box.showModal();
    get("#keep-title").focus();
  }
  function send() {
    navigator.share({ title: title, url: url }).catch(function (e) { if (e.name !== "AbortError") show("share"); });
  }
  function install() {
    var p = window.keepPrompt;
    window.keepPrompt = null;
    // The browser accepts one prompt per page. After that, show the steps.
    try { p.prompt().then(function () { if (box.open) box.close(); }, function () { show("install"); }); } catch (e) { show("install"); }
  }
  function copy(button) {
    function ok() { button.textContent = T.copied; }
    function old() {
      var f = document.createElement("input");
      f.value = url; f.readOnly = true; f.setAttribute("aria-label", T.copy);
      button.after(f); f.select();
      if (document.execCommand("copy")) { ok(); f.remove(); }
    }
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(ok, old); else old();
  }

  box.addEventListener("click", function (event) {
    if (event.target === box) return box.close();
    var b = event.target.closest("[data-do]"), what = b && b.dataset.do;
    if (what === "close") box.close();
    if (what === "install") install();
    if (what === "send") send();
    if (what === "copy") copy(b);
  });
  box.addEventListener("close", function () { if (opener) opener.focus(); });

  window.openKeep = function (part, from) {
    opener = from;
    if (part === "install" && window.keepPrompt) install();
    else if (part === "share" && navigator.share && (ios || android)) send();
    else show(part);
  };
})();
