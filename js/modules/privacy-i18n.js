// ============================================================
// PRIVACY MODAL TRANSLATIONS
// Extends PRIVACY_CONTENT (ui.js) with the remaining 11 languages.
// Must load after ui.js.
// ============================================================

(function extendPrivacyContent() {
    if (typeof PRIVACY_CONTENT === 'undefined') return;

    const ICONS = ['📋', '🔒', '🛡️', '⚡', '💡'];
    const build = (modalTitle, modalDesc, footerBtn, actionBtn, cards) => ({
        modalTitle,
        modalDesc,
        footerBtn,
        actionBtn,
        cards: cards.map(([title, desc], i) => ({ icon: ICONS[i], title, desc }))
    });

    Object.assign(PRIVACY_CONTENT, {
        es: build('Portapapeles y privacidad', 'Por qué se solicita el acceso y cómo se protegen tus datos', 'Privacidad', 'Entendido', [
            ['¿Por qué el navegador pide permiso?', 'Al abrir o volver al conversor, se revisa el portapapeles. Si se detecta un importe (p. ej. <b>$120</b>, <b>49,99 EUR</b> o <b>10 000 ₸</b>), un aviso superior ofrece convertirlo con un toque.'],
            ['100 % local en tu dispositivo', 'La app funciona como <b>PWA Local-First</b>. El contenido del portapapeles se analiza solo en la memoria del navegador y <b>nunca se envía a servidores</b>, a la nube ni a terceros.'],
            ['Solo importes y divisas', 'El analizador busca únicamente cantidades y símbolos de divisas. Todo lo demás (mensajes, contraseñas, enlaces) se descarta al instante y nunca se guarda.'],
            ['Tú tienes el control', 'La app nunca sobrescribe tus valores automáticamente. La conversión solo ocurre cuando pulsas <b>«Pegar»</b>.'],
            ['Aviso de seguridad del navegador', 'El diálogo de permiso es una protección estándar del navegador (Chrome, Safari, Edge). Puedes conceder o revocar el permiso en cualquier momento en los ajustes del navegador.']
        ]),
        fr: build('Presse-papiers et confidentialité', 'Pourquoi l’accès est demandé et comment vos données sont protégées', 'Confidentialité', 'Compris', [
            ['Pourquoi le navigateur demande-t-il l’autorisation ?', 'À l’ouverture ou au retour dans le convertisseur, le presse-papiers est vérifié. Si un montant est détecté (ex. <b>120 $</b>, <b>49,99 EUR</b> ou <b>10 000 ₸</b>), une bannière propose de le convertir en un geste.'],
            ['100 % local sur votre appareil', 'L’application fonctionne en <b>PWA Local-First</b>. Le contenu du presse-papiers est analysé uniquement dans la mémoire du navigateur et <b>n’est jamais envoyé à un serveur</b>, au cloud ou à des tiers.'],
            ['Uniquement montants et devises', 'L’analyseur ne recherche que des montants et des symboles monétaires. Tout le reste (messages, mots de passe, liens) est ignoré immédiatement et jamais stocké.'],
            ['Vous gardez le contrôle', 'L’application ne modifie jamais vos valeurs automatiquement. La conversion n’a lieu que lorsque vous appuyez sur <b>« Coller »</b>.'],
            ['Demande de sécurité du navigateur', 'La fenêtre d’autorisation est une protection standard du navigateur (Chrome, Safari, Edge). Vous pouvez accorder ou retirer cette autorisation à tout moment dans les réglages du navigateur.']
        ]),
        de: build('Zwischenablage & Datenschutz', 'Warum der Zugriff angefragt wird und wie deine Daten geschützt sind', 'Datenschutz', 'Verstanden', [
            ['Warum fragt der Browser nach Erlaubnis?', 'Beim Öffnen oder Zurückkehren prüft der Rechner die Zwischenablage. Wird ein Betrag erkannt (z. B. <b>120 $</b>, <b>49,99 EUR</b> oder <b>10 000 ₸</b>), bietet ein Banner die Umrechnung mit einem Tipp an.'],
            ['100 % lokal auf deinem Gerät', 'Die App arbeitet als <b>Local-First-PWA</b>. Inhalte der Zwischenablage werden nur im Browser-Speicher ausgewertet und <b>niemals an Server</b>, Clouds oder Dritte gesendet.'],
            ['Nur Beträge und Währungen', 'Der Parser sucht ausschließlich nach Beträgen und Währungssymbolen. Alles andere (Nachrichten, Passwörter, Links) wird sofort verworfen und nie gespeichert.'],
            ['Du behältst die Kontrolle', 'Die App überschreibt deine Werte nie automatisch. Umgerechnet wird erst, wenn du auf <b>„Einfügen“</b> tippst.'],
            ['Sicherheitsabfrage des Browsers', 'Der Berechtigungsdialog ist ein normaler Schutz des Browsers (Chrome, Safari, Edge). Du kannst die Berechtigung jederzeit in den Browser-Einstellungen erteilen oder entziehen.']
        ]),
        it: build('Appunti e privacy', 'Perché viene richiesto l’accesso e come sono protetti i tuoi dati', 'Privacy', 'Ho capito', [
            ['Perché il browser chiede il permesso?', 'All’apertura o al ritorno nel convertitore vengono controllati gli appunti. Se viene rilevato un importo (es. <b>$120</b>, <b>49,99 EUR</b> o <b>10 000 ₸</b>), un banner propone la conversione con un tocco.'],
            ['100% locale sul tuo dispositivo', 'L’app funziona come <b>PWA Local-First</b>. Il contenuto degli appunti viene analizzato solo nella memoria del browser e <b>non viene mai inviato a server</b>, cloud o terze parti.'],
            ['Solo importi e valute', 'Il parser cerca esclusivamente importi e simboli di valuta. Tutto il resto (messaggi, password, link) viene scartato subito e mai salvato.'],
            ['Il controllo è tuo', 'L’app non sovrascrive mai i tuoi valori in automatico. La conversione avviene solo quando tocchi <b>«Incolla»</b>.'],
            ['Richiesta di sicurezza del browser', 'La finestra di autorizzazione è una protezione standard del browser (Chrome, Safari, Edge). Puoi concedere o revocare il permesso in qualsiasi momento nelle impostazioni del browser.']
        ]),
        pt: build('Área de transferência e privacidade', 'Por que o acesso é solicitado e como seus dados são protegidos', 'Privacidade', 'Entendi', [
            ['Por que o navegador pede permissão?', 'Ao abrir ou voltar ao conversor, a área de transferência é verificada. Se um valor for detectado (ex.: <b>$120</b>, <b>49,99 EUR</b> ou <b>10 000 ₸</b>), um aviso no topo oferece a conversão com um toque.'],
            ['100% local no seu dispositivo', 'O app funciona como <b>PWA Local-First</b>. O conteúdo é analisado apenas na memória do navegador e <b>nunca é enviado a servidores</b>, nuvem ou terceiros.'],
            ['Apenas valores e moedas', 'O analisador procura somente valores e símbolos de moedas. Todo o resto (mensagens, senhas, links) é descartado imediatamente e nunca armazenado.'],
            ['Você no controle', 'O app nunca substitui seus valores automaticamente. A conversão só acontece quando você toca em <b>«Colar»</b>.'],
            ['Aviso de segurança do navegador', 'A janela de permissão é uma proteção padrão do navegador (Chrome, Safari, Edge). Você pode conceder ou revogar a permissão a qualquer momento nas configurações do navegador.']
        ]),
        tr: build('Pano ve gizlilik', 'Erişim neden isteniyor ve verileriniz nasıl korunuyor', 'Gizlilik', 'Anladım', [
            ['Tarayıcı neden izin istiyor?', 'Dönüştürücü açıldığında veya geri dönüldüğünde pano kontrol edilir. Bir tutar algılanırsa (ör. <b>$120</b>, <b>49,99 EUR</b> veya <b>10 000 ₸</b>), üstteki bildirim tek dokunuşla dönüştürmeyi önerir.'],
            ['Cihazınızda %100 yerel', 'Uygulama <b>Local-First PWA</b> olarak çalışır. Pano içeriği yalnızca tarayıcı belleğinde işlenir ve <b>hiçbir zaman sunuculara</b>, buluta veya üçüncü taraflara gönderilmez.'],
            ['Yalnızca tutarlar ve para birimleri', 'Ayrıştırıcı yalnızca tutarları ve para birimi sembollerini arar. Diğer her şey (mesajlar, şifreler, bağlantılar) hemen atılır ve asla saklanmaz.'],
            ['Kontrol sizde', 'Uygulama değerlerinizi asla otomatik olarak değiştirmez. Dönüştürme yalnızca <b>«Yapıştır»</b> düğmesine dokunduğunuzda yapılır.'],
            ['Tarayıcı güvenlik istemi', 'İzin penceresi tarayıcının standart bir korumasıdır (Chrome, Safari, Edge). Bu izni tarayıcı ayarlarından istediğiniz zaman verebilir veya kaldırabilirsiniz.']
        ]),
        zh: build('剪贴板与隐私', '为何需要访问权限以及如何保护你的数据', '隐私', '知道了', [
            ['为什么浏览器会请求权限？', '打开或返回转换器时会检查剪贴板。如果检测到金额（例如 <b>$120</b>、<b>49.99 EUR</b> 或 <b>10 000 ₸</b>），顶部横幅会提供一键换算。'],
            ['100% 在你的设备本地处理', '本应用是 <b>本地优先的 PWA</b>。剪贴板内容只在浏览器内存中解析，<b>绝不会发送到任何服务器</b>、云端或第三方。'],
            ['只识别金额和货币', '解析器只查找数字金额和货币符号。其他内容（私信、密码、链接）会被立即丢弃，绝不保存。'],
            ['完全由你掌控', '应用绝不会自动覆盖你的数值。只有当你点击 <b>“粘贴”</b> 按钮时才会进行换算。'],
            ['浏览器安全提示', '权限对话框是浏览器（Chrome、Safari、Edge）的标准安全功能。你可以随时在浏览器设置中授予或撤销该权限。']
        ]),
        ja: build('クリップボードとプライバシー', 'アクセスが必要な理由とデータの保護について', 'プライバシー', 'わかりました', [
            ['なぜブラウザが許可を求めるの？', 'コンバーターを開いたり戻ったりすると、クリップボードを確認します。金額（例：<b>$120</b>、<b>49.99 EUR</b>、<b>10 000 ₸</b>）が見つかると、上部のバナーからワンタップで換算できます。'],
            ['端末内で100%ローカル処理', 'このアプリは<b>ローカルファーストのPWA</b>です。クリップボードの内容はブラウザのメモリ内でのみ解析され、<b>サーバー</b>やクラウド、第三者に送信されることはありません。'],
            ['金額と通貨だけを抽出', '解析対象は数値の金額と通貨記号のみです。それ以外（メッセージ、パスワード、リンク）は即座に破棄され、保存されません。'],
            ['操作は常にあなた次第', 'アプリが入力値を自動で書き換えることはありません。<b>「貼り付け」</b>をタップしたときだけ換算します。'],
            ['ブラウザのセキュリティ確認', '許可ダイアログはブラウザ（Chrome、Safari、Edge）標準の保護機能です。この許可はブラウザの設定からいつでも許可・取り消しできます。']
        ]),
        ko: build('클립보드 및 개인정보', '접근 권한이 필요한 이유와 데이터 보호 방법', '개인정보 보호', '확인', [
            ['브라우저가 왜 권한을 요청하나요?', '변환기를 열거나 다시 돌아오면 클립보드를 확인합니다. 금액(예: <b>$120</b>, <b>49.99 EUR</b>, <b>10 000 ₸</b>)이 감지되면 상단 배너에서 한 번에 변환할 수 있습니다.'],
            ['기기에서 100% 로컬 처리', '이 앱은 <b>로컬 우선 PWA</b>로 동작합니다. 클립보드 내용은 브라우저 메모리에서만 분석되며 <b>서버</b>, 클라우드, 제3자에게 절대 전송되지 않습니다.'],
            ['금액과 통화만 인식', '분석기는 숫자 금액과 통화 기호만 찾습니다. 그 외 내용(메시지, 비밀번호, 링크)은 즉시 버려지고 저장되지 않습니다.'],
            ['언제나 사용자가 결정', '앱은 입력값을 자동으로 덮어쓰지 않습니다. <b>“붙여넣기”</b>를 누를 때만 변환합니다.'],
            ['브라우저 보안 안내', '권한 창은 브라우저(Chrome, Safari, Edge)의 기본 보안 기능입니다. 브라우저 설정에서 언제든지 권한을 허용하거나 취소할 수 있습니다.']
        ]),
        hi: build('क्लिपबोर्ड और गोपनीयता', 'अनुमति क्यों मांगी जाती है और आपका डेटा कैसे सुरक्षित है', 'गोपनीयता', 'समझ गया', [
            ['ब्राउज़र अनुमति क्यों मांगता है?', 'कन्वर्टर खोलने या लौटने पर क्लिपबोर्ड जांचा जाता है। अगर कोई राशि मिलती है (जैसे <b>$120</b>, <b>49.99 EUR</b> या <b>10 000 ₸</b>), तो ऊपर का बैनर एक टैप में बदलने का विकल्प देता है।'],
            ['आपके डिवाइस पर 100% लोकल', 'ऐप <b>Local-First PWA</b> की तरह काम करता है। क्लिपबोर्ड की सामग्री केवल ब्राउज़र मेमोरी में जांची जाती है और <b>कभी किसी सर्वर</b>, क्लाउड या तीसरे पक्ष को नहीं भेजी जाती।'],
            ['केवल राशि और मुद्राएं', 'पार्सर केवल संख्यात्मक राशि और मुद्रा चिह्न खोजता है। बाकी सब (संदेश, पासवर्ड, लिंक) तुरंत हटा दिया जाता है और कभी सहेजा नहीं जाता।'],
            ['नियंत्रण आपके हाथ में', 'ऐप आपके मान अपने आप नहीं बदलता। बदलाव तभी होता है जब आप <b>“पेस्ट”</b> बटन दबाते हैं।'],
            ['ब्राउज़र सुरक्षा संकेत', 'अनुमति संवाद ब्राउज़र (Chrome, Safari, Edge) की मानक सुरक्षा सुविधा है। आप ब्राउज़र सेटिंग्स में कभी भी यह अनुमति दे या हटा सकते हैं।']
        ]),
        ar: build('الحافظة والخصوصية', 'لماذا يُطلب الإذن وكيف تتم حماية بياناتك', 'الخصوصية', 'حسنًا', [
            ['لماذا يطلب المتصفح الإذن؟', 'عند فتح المحوّل أو العودة إليه يتم فحص الحافظة. إذا تم العثور على مبلغ (مثل <b>$120</b> أو <b>49.99 EUR</b> أو <b>10 000 ₸</b>) يعرض شريط علوي التحويل بلمسة واحدة.'],
            ['محلي 100% على جهازك', 'يعمل التطبيق كـ <b>PWA محلي أولًا</b>. يُحلَّل محتوى الحافظة داخل ذاكرة المتصفح فقط و<b>لا يُرسل أبدًا إلى أي خادم</b> أو سحابة أو طرف ثالث.'],
            ['المبالغ والعملات فقط', 'يبحث المحلل عن المبالغ الرقمية ورموز العملات فقط. أي محتوى آخر (رسائل، كلمات مرور، روابط) يُحذف فورًا ولا يُحفظ.'],
            ['التحكم بيدك دائمًا', 'لا يغيّر التطبيق قيمك تلقائيًا أبدًا. يتم التحويل فقط عند الضغط على زر <b>«لصق»</b>.'],
            ['تنبيه أمان المتصفح', 'نافذة الإذن ميزة أمان قياسية في المتصفح (Chrome وSafari وEdge). يمكنك منح هذا الإذن أو سحبه في أي وقت من إعدادات المتصفح.']
        ])
    });
})();
