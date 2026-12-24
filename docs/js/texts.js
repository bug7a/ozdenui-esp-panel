/* Bismillah */

/*

OzdenUI ESP Panel Website - Texts - v26.11 (2026-11-05)

The texts of the page in English and Turkish (the same keys). TEXTS.fill(text) writes the facts of CONFIG into
{version}, {page}, {fontTimes}, {flashUsed}, {flashTotal}, {history}, {license}.
NOTE: the site is written for the first release: ../plan.md lists what the project must have before then.

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const TEXTS = {

    en: {

        htmlLang: "en",
        pageTitle: "OzdenUI ESP Panel – A web panel your board serves by itself",
        pageDescription: "Upload one sketch to an ESP32 or an ESP8266 and open its address: live graphs, switches, sliders and buttons, from a 53 KB page in the flash of the board. No app, no cloud, no library to install.",
        languageButton: "TR",
        languageHint: "Türkçe",
        nav: { demo: "Try it", why: "Why", how: "How it works", install: "Install", api: "API" },
        navBasicJs: "basic.js",
        navHandbook: "Handbook",
        navComponents: "Components",
        menu: "Menu",
        copy: "Copy",
        copied: "The code is copied.",
        copyFailed: "The code could not be copied.",

        // HERO
        heroEyebrow: "v{version} · ESP32 · ESP8266 · Arduino",
        heroTitle: "Your board serves its own panel",
        heroLead: "Upload one sketch to an ESP32 or an ESP8266 and open its address on your phone: a live graph for every sensor, and a switch, a slider or a button for what you want to control. The page is in the flash of the board, and it is only {page}.",
        heroPrimary: "Try it here",
        heroSecondary: "Put it on a board",
        heroFacts: ["a {page} page, in the flash", "no library to install", "no app, no cloud, no account", "{license}"],

        // DEMO
        demoEyebrow: "Try it",
        demoTitle: "The real page, on a drawn board",
        demoLead: "The phone shows the page your board will serve. Only the board is a drawing: press its button, touch the pad, turn the knob. Then use the switch on the phone and watch the LED.",
        demoFrameTitle: "The panel page, answering the drawn board",
        demoOpenAlone: "Open the page alone",
        demoFirstRun: "First run",
        demoNewNote: "A new board: the phone is on the own network of the board. Choose a network, write the two passwords and press Join.",
        demoChipNotes: {
            esp32: "An ESP32 has every sensor of the panel: Wi-Fi signal, temperature, touch, analog input, button.",
            esp8266: "An ESP8266 has no touch pin and no temperature sensor, so its page has no graph for them.",
        },
        boardPress: "Press",
        boardFlashHint: "The {name} button of the board: hold it down",
        boardResetHint: "The {name} button of the board: it restarts the board",
        knobTitle: "Analog input",
        knobHint: "Turn the knob",
        padTitle: "Touch",
        padHint: "Hold your finger on the pad",
        padNone: "An ESP8266 has no touch pin.",
        logTitle: "Between the phone and the board",
        logNote: "a question every second",
        logNoAnswer: "no answer: the board is starting",

        // WHY
        whyEyebrow: "Why",
        whyTitle: "A panel with nothing around it",
        why: [
            { icon: "box", title: "Nothing to install", text: "Only the Arduino core of your board: no library, no file system plugin, no app on the phone." },
            { icon: "cloudOff", title: "No cloud, no account", text: "The page and the values stay on your network. With no network around, the board opens its own." },
            { icon: "graph", title: "Only the sensors you have", text: "A sensor the board does not have is not in its answer, and the page makes no graph for it." },
            { icon: "chip", title: "Two chips, one sketch", text: "The same file for an ESP32 and an ESP8266. It knows what each chip can do when it is compiled." },
            { icon: "phone", title: "Made for the phone", text: "Large switches and clear numbers, fine on a computer too. It speaks English or Turkish, by the language of your device." },
            { icon: "play", title: "Try it with no board", text: "Open <code>web/index.htm</code> on your computer: the values are made up, the switches still answer. <code>tools/fake-board.js</code> serves it as a board does." },
        ],

        // HOW IT WORKS
        howEyebrow: "How it works",
        howTitle: "One upload carries the code and the page",
        howLead: "The page is compiled into the sketch as gzipped bytes. The board sends them as they are, the browser unpacks them, and then the page asks for the values once a second.",
        howSteps: [
            { title: "In the flash", text: "<code>tools/make-web-files.js</code> packs the page into <code>web_files.h</code>, and it goes up with the sketch. No file system, no plugin for the IDE." },
            { title: "Sent as it is", text: "The board never unpacks a file. It sends the gzipped bytes with an ETag, so a file that did not change costs one short answer." },
            { title: "A question every second", text: "<code>GET /api/state</code> answers with JSON, and a switch is a <code>POST</code>. No WebSocket, so the sketch needs no library." },
        ],

        // SIZE
        sizeEyebrow: "Measured",
        sizeTitle: "{page} is the whole page",
        sizeLead: "basic.js and its components are small enough for a board. These are all the files it keeps, gzipped, as it sends them.",
        sizeColumns: ["File", "Size", "Gzipped"],
        sizeTotal: "Together",
        sizeFlash: "Program space of an ESP8266",
        sizeFlashValue: "{flashUsed} of {flashTotal}",
        sizeRam: "RAM of an ESP8266",
        sizeCompareTitle: "Why the page uses the fonts of your device",
        sizeComparePage: "The whole page",
        sizeCompareFont: "Open Sans alone",
        sizeCompareNote: "The font of basic.js would be more than {fontTimes} times the page, so the board does not even keep it.",
        sizeNote: "Measured on the compiled sketch for an ESP8266 with 4 MB of flash: the sketch and the page together.",

        // FIRST RUN
        setupEyebrow: "First run",
        setupTitle: "No Wi-Fi password in the code",
        setupLead: "A new board has no network to join, so it opens its own. You set it up once from your phone, and it remembers.",
        setupSteps: [
            { title: "Join its network", text: "A new board opens <code>ozdenui-panel</code>, with the password <code>12345678</code>. Join it in the Wi-Fi settings of your phone." },
            { title: "Choose your Wi-Fi", text: "The page opens by itself and lists the networks around the board. Choose yours, then write its password and a password for the panel." },
            { title: "Open it at home", text: "The board joins your network and stays there. From now on it is at <code>ozdenui-panel.local</code>, or at the number its page shows." },
        ],
        setupNote: "Another network later: <b>Forget this Wi-Fi</b> in the panel. Forgot the password? Hold BOOT for 5 seconds: the board forgets the network and the password. If you would rather keep them in the code, <code>arduino_secrets.h</code> still works.",
        setupPhone: {
            settings: "Wi-Fi",
            networks: "Networks",
            connected: "Connected",
            title: "Connect this board",
            wifiPassword: "Wi-Fi password",
            panelPassword: "A password for this panel",
            join: "Join",
            live: "Live",
            signal: "Wi-Fi signal",
            analog: "Analog input",
            led: "LED",
        },

        // YOUR OWN VALUES
        ownEyebrow: "Your own values",
        ownTitle: "One line for a sensor, a switch, a slider or a button",
        ownLead: "You write only C++. The page draws what the board tells it, so a new line needs no web code and no new page. And three lines in <code>loopMine()</code> let the board decide on its own, also when no page is open.",
        ownResultTitle: "What the page shows",
        ownSoil: "Soil moisture",
        ownPump: "Water pump",
        ownPumpNote: "GPIO 14",
        ownDryAt: "Water it under",
        ownResultHint: "Move the slider over the soil: the board turns the pump on by itself.",
        ownPoints: [
            { title: "Any sensor", text: "A read function can call any library: a DHT22, a BME280, a soil probe." },
            { title: "The API grows with it", text: "<code>/api/state</code> gets <code>soil</code>, <code>/api/set?pump=1</code> runs the pump, <code>dryAt=40</code> moves the slider." },
            { title: "Change the page too, if you like", text: "It is plain basic.js in <code>web/panel.js</code>. <code>node tools/make-web-files.js</code> packs it again." },
        ],

        // ON THE WALL
        wallEyebrow: "On the wall",
        wallTitle: "Once it is up, it stays up",
        wallLead: "A board behind a cupboard should not need a cable, and anyone on your Wi-Fi should not be able to press its buttons.",
        wall: [
            { icon: "upload", title: "Update over Wi-Fi", text: "Choose a new <code>.bin</code> in the panel. The board checks it, writes it and starts again; with a file of another chip, or half of a file, the old one stays." },
            { icon: "lock", title: "A password for the panel", text: "The page and the API ask for the password you set at the first run. A page on another site can not press your buttons." },
            { icon: "refresh", title: "It comes back by itself", text: "After a power cut it joins the same network. When the network is gone, it keeps trying and opens its own meanwhile, with the password of the panel." },
        ],

        // INSTALL
        installEyebrow: "Install",
        installTitle: "Three ways to put it on a board",
        installLead: "All you need is a USB cable that carries data. An upload takes about a minute.",
        installWays: [
            { icon: "browser", title: "From the browser", text: "No IDE and no code: the chip is found by itself, and the right firmware goes up." },
            { icon: "code", title: "With the Arduino IDE", text: "Download the code and open <code>ozdenui-panel/ozdenui-panel.ino</code>. Install <b>esp32 by Espressif Systems</b> from the Boards Manager; for an ESP8266, first add the address below to <b>Additional boards manager URLs</b>. Choose your board, then press Upload." },
            { icon: "terminal", title: "From the terminal", text: "With <code>arduino-cli</code>, or with PlatformIO: the repository has a <code>platformio.ini</code> with a setting for each chip." },
        ],
        installBrowserSteps: [
            "Connect the board to the computer with a USB cable.",
            "Press <b>Install on a board</b> and choose the port of the board.",
            "Wait about a minute. The board starts by itself and opens its own network.",
        ],
        installUrlTitle: "Boards manager URL",
        installSerialTitle: "Serial Monitor",
        installButton: "Install on a board",
        installNeeds: "Chrome or Edge on a computer.",
        installNoSerial: "This browser can not reach a USB port. Open this page in Chrome or Edge on a computer, or use one of the ways below.",
        installFailed: "The installer could not be loaded. Check your connection and try again.",
        installTemplate: "Use this template",
        installZip: "Download ZIP",
        installAfterTitle: "After the upload",
        installAfterText: "The Serial Monitor (115200 baud) writes where the board is. A new board has no Wi-Fi yet: go on with the first run above.",
        installSecretsTitle: "Your Wi-Fi in the code, if you prefer",
        installSecretsText: "With this file next to the sketch, the board joins your network at once. It never goes to git.",

        // API
        apiEyebrow: "API",
        apiTitle: "Plain JSON, for anything that can read it",
        apiLead: "The page has no secret door: it uses the same API as you do. A script, a spreadsheet or Home Assistant can read it too.",
        apiRoutesColumns: ["Request", "Answer"],
        apiRoutes: [
            ["GET /api/info", "The name and the chip of the board, and your lines."],
            ["GET /api/state", "The values, as JSON."],
            ["POST /api/set", "Changes what you give it: <code>led=1</code>, <code>brightness=128</code> (0 ... 255), your switches, your sliders (<code>dryAt=40</code>), your buttons (<code>door=1</code>). The answer is the new state."],
            ["GET /api/networks", "The Wi-Fi networks around the board."],
            ["POST /api/setup", "On its own network, joins a network: <code>ssid</code>, <code>pass</code>, <code>panel</code>. It is saved when it works."],
            ["POST /api/forget", "Forgets the network, then restarts."],
            ["POST /api/restart", "Answers, then restarts the board."],
            ["POST /api/update", "A new firmware: a <code>.bin</code> file of this sketch, as a form. It needs a panel password."],
            ["GET anything else", "A file of the page, gzipped, with an ETag."],
        ],
        apiKeysColumns: ["Key", "What it is"],
        apiKeys: [
            ["name, firmware", "The name of the board and the version of the sketch."],
            ["board", "<code>ESP8266</code>, or the chip of an ESP32, like <code>ESP32-D0WD-V3</code>."],
            ["ip, wifi", "Its address and the network it is on."],
            ["ownNetwork, wanted", "<code>true</code> while it runs its own network, and the network it keeps trying."],
            ["canForget, hasPassword", "A network the page can forget, a password on the panel."],
            ["join, homeIp", "The first run: <code>trying</code>, <code>done</code>, <code>failed</code>, and its new address."],
            ["rssi", "The Wi-Fi signal in dBm; <code>null</code> on its own network."],
            ["temperature", "The chip, in °C (ESP32)."],
            ["touch, analog", "GPIO 4 (a chip with touch pins) and A0, while you have no line of your own: from then on the free pins are yours."],
            ["button", "1 while the button is pressed, and 1.2 s after: the page asks every second."],
            ["heap, uptime", "Free memory in bytes, and the time it has been on in ms."],
            ["led, brightness", "The LED, and its brightness (0 ... 255)."],
            ["your own", "A key for every line of <code>SENSORS</code>, <code>SWITCHES</code> and <code>SLIDERS</code>."],
        ],
        apiNote: "A sensor the board does not have is not in the answer; <code>null</code> is a sensor that has no value now. With a password on the panel, <code>/api/</code> answers 401 until it gets it (the user name is <code>admin</code>); a request from a page of another site gets 403.",

        // BOARDS
        boardsEyebrow: "Boards",
        boardsTitle: "The page follows the chip",
        boardsLead: "One sketch for all of them. Every board gets the Wi-Fi signal, the button and the LED; the rest depends on the chip.",
        boardsColumns: ["Chip", "Temperature", "Touch", "Analog"],
        boardsRows: [
            { chip: "ESP32", boards: "DevKit V1, WROOM-32", temperature: 1, touch: 1, analog: "0 ... 4095" },
            { chip: "ESP32-S3", boards: "DevKitC-1, XIAO S3", temperature: 1, touch: 1, analog: "0 ... 4095" },
            { chip: "ESP32-C3", boards: "DevKitM-1, XIAO C3", temperature: 1, touch: 0, analog: "0 ... 4095" },
            { chip: "ESP8266", boards: "NodeMCU, D1 mini", temperature: 0, touch: 0, analog: "0 ... 1023" },
        ],
        boardsYes: "yes",
        boardsNo: "no",
        boardsNote: "Another LED or button is one line at the top of the sketch: <code>LED_PIN</code>, <code>BUTTON_PIN</code>, <code>TOUCH_PIN</code>. The board needs 4 MB of flash, as nearly all of these have.",

        // WHERE IT FITS
        fitEyebrow: "Where it fits",
        fitTitle: "One board, one small job",
        fitGoodTitle: "A good choice for",
        fitGood: [
            "a sensor or a relay at home, in a workshop or a greenhouse",
            "a first project: a board and a phone, no server",
            "a tool for someone who has only a phone",
            "a lesson: nothing to sign up for, nothing to install on the phone",
        ],
        fitOtherTitle: "Something else is better for",
        fitOther: [
            "a whole home of devices: ESPHome and Home Assistant",
            "months of history: the page keeps only what you see, so send the values to a server",
            "reaching it from outside your home with no VPN: a cloud service",
            "a battery that sleeps most of the time: a sleeping board can not serve a page",
        ],
        fitNote: "It is a panel, not a platform: small on purpose, and yours to change.",

        // FAQ
        faqEyebrow: "Questions",
        faqTitle: "Good to know",
        faq: [
            { q: "Does it need the internet?", a: "No. The page is in the flash of the board and the fonts are those of your device. With no network around, the board opens its own and you connect to it directly." },
            { q: "Can I reach it from outside my home?", a: "Not directly, and do not forward a port to it: the board speaks plain HTTP, so a password can be seen on the way. Use a VPN to your home network." },
            { q: "My phone can not open ozdenui-panel.local.", a: "<code>.local</code> works on macOS, iOS, Windows 10+ and Linux with Avahi. On Android it often does not: use the number its page and the Serial Monitor show, like <code>http://192.168.1.42</code>." },
            { q: "My computer does not see the board.", a: "Many USB cables only charge: try another one. Boards with a CH340 or CP2102 chip may need its driver. If the upload does not start, hold BOOT while it connects." },
            { q: "Where are the old values?", a: "In the open page: each graph holds its last {history} values and starts again when you reload it. The board keeps no history. To keep months of data, read <code>/api/state</code> from another computer." },
            { q: "How many people can open it at once?", a: "A board answers one request at a time. Two or three phones are fine: each one asks once a second, so the page gets a little slower with each one." },
            { q: "Why does the page wait when my sketch is busy?", a: "The board answers from <code>loop()</code>. A long <code>delay()</code> there makes the page wait too: use <code>millis()</code> for your timers." },
            { q: "Can I change how the page looks?", a: "Yes. It is plain JavaScript with basic.js: change <code>web/panel.js</code>, try it with <code>tools/fake-board.js</code>, pack it with <code>tools/make-web-files.js</code> and upload." },
        ],

        // THE LAST WORD
        endTitle: "One sketch, one upload",
        endLead: "The page, the API and the setup are all in it.",

        // FOOTER
        footerText: "OzdenUI ESP Panel is a community project with a basic.js interface, not a product of Espressif or Arduino. {license}.",
        footerMade: "Made with basic.js, as this page.",

    },

    tr: {

        htmlLang: "tr",
        pageTitle: "OzdenUI ESP Panel – Kartınızın kendi sunduğu web paneli",
        pageDescription: "Bir ESP32'ye ya da ESP8266'ya tek bir kod yükleyin ve adresini açın: canlı grafikler, anahtarlar, sürgüler ve düğmeler, kartın flash belleğindeki 53 KB'lık bir sayfadan gelir. Uygulama yok, bulut yok, kurulacak kütüphane yok.",
        languageButton: "EN",
        languageHint: "English",
        nav: { demo: "Deneyin", why: "Neden", how: "Nasıl çalışır", install: "Kurulum", api: "API" },
        navBasicJs: "basic.js",
        navHandbook: "El kitabı",
        navComponents: "Bileşenler",
        menu: "Menü",
        copy: "Kopyala",
        copied: "Kod kopyalandı.",
        copyFailed: "Kod kopyalanamadı.",

        // HERO
        heroEyebrow: "v{version} · ESP32 · ESP8266 · Arduino",
        heroTitle: "Kartınız kendi panelini sunar",
        heroLead: "Bir ESP32'ye ya da ESP8266'ya tek bir kod yükleyin, adresini telefonunuzda açın: her sensör için canlı bir grafik; yönetmek istediğiniz şey için bir anahtar, bir sürgü ya da bir düğme. Sayfa kartın flash belleğinde durur ve yalnızca {page}.",
        heroPrimary: "Burada deneyin",
        heroSecondary: "Karta yükleyin",
        heroFacts: ["{page} sayfa, flash bellekte", "kurulacak kütüphane yok", "uygulama, bulut, hesap yok", "{license}"],

        // DEMO
        demoEyebrow: "Deneyin",
        demoTitle: "Gerçek sayfa, çizilmiş bir kartta",
        demoLead: "Telefondaki, kartınızın sunacağı sayfanın ta kendisi. Yalnızca kart bir çizim: düğmesine basın, dokunma alanına dokunun, potansiyometreyi çevirin. Sonra telefondaki anahtarı kullanıp LED'e bakın.",
        demoFrameTitle: "Çizilmiş karta cevap veren panel sayfası",
        demoOpenAlone: "Sayfayı tek başına açın",
        demoFirstRun: "İlk açılış",
        demoNewNote: "Yeni bir kart: telefon kartın kendi ağında. Bir ağ seçin, iki şifreyi yazın ve Bağlan'a basın.",
        demoChipNotes: {
            esp32: "ESP32'de panelin bütün sensörleri var: Wi-Fi sinyali, sıcaklık, dokunma, analog giriş, düğme.",
            esp8266: "ESP8266'da dokunma pini ve sıcaklık sensörü yok; bu yüzden sayfasında onların grafiği de yok.",
        },
        boardPress: "Basın",
        boardFlashHint: "Kartın {name} düğmesi: basılı tutun",
        boardResetHint: "Kartın {name} düğmesi: kartı yeniden başlatır",
        knobTitle: "Analog giriş",
        knobHint: "Potansiyometreyi çevirin",
        padTitle: "Dokunma",
        padHint: "Parmağınızı alanın üzerinde tutun",
        padNone: "ESP8266'da dokunma pini yok.",
        logTitle: "Telefonla kart arasında",
        logNote: "saniyede bir soru",
        logNoAnswer: "cevap yok: kart yeniden başlıyor",

        // WHY
        whyEyebrow: "Neden",
        whyTitle: "Etrafında hiçbir şey olmayan bir panel",
        why: [
            { icon: "box", title: "Kurulacak bir şey yok", text: "Yalnızca kartınızın Arduino çekirdeği: kütüphane yok, dosya sistemi eklentisi yok, telefonda uygulama yok." },
            { icon: "cloudOff", title: "Bulut yok, hesap yok", text: "Sayfa da değerler de sizin ağınızda kalır. Çevrede hiç ağ yoksa kart kendi ağını açar." },
            { icon: "graph", title: "Yalnızca sizdeki sensörler", text: "Kartta olmayan bir sensör cevabında da olmaz; sayfa ona grafik çizmez." },
            { icon: "chip", title: "İki çip, tek kod", text: "ESP32 ve ESP8266 için aynı dosya. Derlenirken her çipin neler yapabildiğini bilir." },
            { icon: "phone", title: "Telefon için yapıldı", text: "Büyük anahtarlar ve net sayılar; bilgisayarda da rahat. Cihazınızın diline göre İngilizce ya da Türkçe konuşur." },
            { icon: "play", title: "Kart olmadan deneyin", text: "<code>web/index.htm</code> dosyasını bilgisayarınızda açın: değerler uydurma, anahtarlar yine cevap verir. <code>tools/fake-board.js</code> sayfayı bir kart gibi sunar." },
        ],

        // HOW IT WORKS
        howEyebrow: "Nasıl çalışır",
        howTitle: "Tek yükleme hem kodu hem sayfayı taşır",
        howLead: "Sayfa, gzip'li baytlar olarak kodun içine derlenir. Kart onları olduğu gibi gönderir, tarayıcı açar; sonra sayfa değerleri saniyede bir sorar.",
        howSteps: [
            { title: "Flash bellekte", text: "<code>tools/make-web-files.js</code> sayfayı <code>web_files.h</code> içine paketler, o da kodla birlikte yüklenir. Dosya sistemi yok, IDE eklentisi yok." },
            { title: "Olduğu gibi gönderilir", text: "Kart hiçbir dosyayı açmaz. Gzip'li baytları bir ETag ile gönderir; değişmeyen bir dosya tek bir kısa cevaba mal olur." },
            { title: "Saniyede bir soru", text: "<code>GET /api/state</code> JSON ile cevap verir, bir anahtar ise bir <code>POST</code> gönderir. WebSocket yok; bu yüzden kodda kütüphane de yok." },
        ],

        // SIZE
        sizeEyebrow: "Ölçüldü",
        sizeTitle: "Bütün sayfa {page}",
        sizeLead: "basic.js ve bileşenleri bir karta sığacak kadar küçük. Kartın sakladığı dosyaların hepsi bunlar: gzip'li, gönderdiği gibi.",
        sizeColumns: ["Dosya", "Boyut", "Gzip'li"],
        sizeTotal: "Toplam",
        sizeFlash: "ESP8266'nın program alanı",
        sizeFlashValue: "{flashUsed} / {flashTotal}",
        sizeRam: "ESP8266'nın RAM'i",
        sizeCompareTitle: "Sayfa neden cihazınızın yazı tiplerini kullanır",
        sizeComparePage: "Bütün sayfa",
        sizeCompareFont: "Yalnızca Open Sans",
        sizeCompareNote: "basic.js'in yazı tipi sayfanın {fontTimes} katından büyük olurdu; bu yüzden kart onu saklamaz bile.",
        sizeNote: "4 MB flash'lı bir ESP8266 için derlenmiş yazılımda ölçüldü: kod ve sayfa birlikte.",

        // FIRST RUN
        setupEyebrow: "İlk açılış",
        setupTitle: "Kodda Wi-Fi şifresi yok",
        setupLead: "Yeni bir kartın girecek ağı yoktur, bu yüzden kendi ağını açar. Telefonunuzdan bir kez ayarlarsınız, o da hatırlar.",
        setupSteps: [
            { title: "Ağına girin", text: "Yeni bir kart <code>ozdenui-panel</code> ağını açar, şifresi <code>12345678</code>. Telefonunuzun Wi-Fi ayarlarından bu ağa girin." },
            { title: "Wi-Fi'nizi seçin", text: "Sayfa kendiliğinden açılır ve kartın çevresindeki ağları sıralar. Kendi ağınızı seçin, şifresini ve panel için bir şifre yazın." },
            { title: "Evde açın", text: "Kart ağınıza girer ve orada kalır. Artık <code>ozdenui-panel.local</code> adresinde ya da sayfasının gösterdiği numarada." },
        ],
        setupNote: "Sonradan başka bir ağ: paneldeki <b>Bu Wi-Fi'yi unut</b>. Şifreyi mi unuttunuz? BOOT'a 5 saniye basılı tutun: kart ağı da şifreyi de unutur. Kodda kalmalarını isterseniz <code>arduino_secrets.h</code> yine çalışır.",
        setupPhone: {
            settings: "Wi-Fi",
            networks: "Ağlar",
            connected: "Bağlandı",
            title: "Bu kartı bağla",
            wifiPassword: "Wi-Fi şifresi",
            panelPassword: "Bu panel için bir şifre",
            join: "Bağlan",
            live: "Canlı",
            signal: "Wi-Fi sinyali",
            analog: "Analog giriş",
            led: "LED",
        },

        // YOUR OWN VALUES
        ownEyebrow: "Kendi değerleriniz",
        ownTitle: "Sensör, anahtar, sürgü ya da düğme: her biri bir satır",
        ownLead: "Yalnızca C++ yazarsınız. Sayfa kartın söylediğini çizer; yeni bir satır için web kodu ve yeni bir sayfa gerekmez. <code>loopMine()</code> içindeki üç satırla da kart kendi karar verir, hiçbir sayfa açık değilken bile.",
        ownResultTitle: "Sayfanın gösterdiği",
        ownSoil: "Toprak nemi",
        ownPump: "Su pompası",
        ownPumpNote: "GPIO 14",
        ownDryAt: "Şunun altında sula",
        ownResultHint: "Sürgüyü toprak neminin üstüne çekin: kart pompayı kendiliğinden açar.",
        ownPoints: [
            { title: "Her sensör", text: "Okuma fonksiyonu her kütüphaneyi çağırabilir: DHT22, BME280, bir toprak sondası." },
            { title: "API de onunla büyür", text: "<code>/api/state</code> içine <code>soil</code> gelir, <code>/api/set?pump=1</code> pompayı çalıştırır, <code>dryAt=40</code> sürgüyü oynatır." },
            { title: "İsterseniz sayfayı da değiştirin", text: "<code>web/panel.js</code> içinde düz basic.js. <code>node tools/make-web-files.js</code> yeniden paketler." },
        ],

        // ON THE WALL
        wallEyebrow: "Duvarda",
        wallTitle: "Bir kez kuruldu mu, kurulu kalır",
        wallLead: "Dolabın arkasındaki bir kart için kablo gerekmemeli; Wi-Fi'nizdeki herkes de düğmelerine basamamalı.",
        wall: [
            { icon: "upload", title: "Wi-Fi ile güncelleme", text: "Panelde yeni bir <code>.bin</code> seçin. Kart onu denetler, yazar ve yeniden başlar; başka bir çipin dosyasında ya da yarım bir dosyada eskisi yerinde kalır." },
            { icon: "lock", title: "Panel için bir şifre", text: "Sayfa da API de ilk açılışta belirlediğiniz şifreyi ister. Başka bir sitedeki sayfa düğmelerinize basamaz." },
            { icon: "refresh", title: "Kendiliğinden geri gelir", text: "Elektrik kesilince aynı ağa yeniden girer. Ağ yoksa denemeyi sürdürür, bu arada kendi ağını panelin şifresiyle açar." },
        ],

        // INSTALL
        installEyebrow: "Kurulum",
        installTitle: "Karta yüklemenin üç yolu",
        installLead: "Tek gereken, veri taşıyan bir USB kablosu. Bir yükleme yaklaşık bir dakika sürer.",
        installWays: [
            { icon: "browser", title: "Tarayıcıdan", text: "IDE yok, kod yok: çip kendiliğinden bulunur, doğru yazılım yüklenir." },
            { icon: "code", title: "Arduino IDE ile", text: "Kodu indirip <code>ozdenui-panel/ozdenui-panel.ino</code> dosyasını açın. Kart Yöneticisi'nden <b>esp32 by Espressif Systems</b> paketini kurun; ESP8266 için önce aşağıdaki adresi <b>Ek kart yöneticisi adresleri</b>ne ekleyin. Kartınızı seçip Yükle'ye basın." },
            { icon: "terminal", title: "Terminalden", text: "<code>arduino-cli</code> ile ya da PlatformIO ile: depoda her çip için bir ayarı olan <code>platformio.ini</code> dosyası var." },
        ],
        installBrowserSteps: [
            "Kartı bir USB kablosuyla bilgisayara bağlayın.",
            "<b>Karta yükle</b> düğmesine basın ve kartın portunu seçin.",
            "Yaklaşık bir dakika bekleyin. Kart kendiliğinden başlar ve kendi ağını açar.",
        ],
        installUrlTitle: "Kart yöneticisi adresi",
        installSerialTitle: "Seri Port Ekranı",
        installButton: "Karta yükle",
        installNeeds: "Bilgisayarda Chrome ya da Edge.",
        installNoSerial: "Bu tarayıcı bir USB portuna ulaşamıyor. Bu sayfayı bilgisayarda Chrome ya da Edge ile açın ya da aşağıdaki yollardan birini kullanın.",
        installFailed: "Yükleyici açılamadı. Bağlantınızı denetleyip yeniden deneyin.",
        installTemplate: "Use this template",
        installZip: "ZIP indir",
        installAfterTitle: "Yüklemeden sonra",
        installAfterText: "Seri Port Ekranı (115200 baud) kartın nerede olduğunu yazar. Yeni bir kartın henüz Wi-Fi'si yoktur: yukarıdaki ilk açılışla sürdürün.",
        installSecretsTitle: "İsterseniz Wi-Fi'niz kodda",
        installSecretsText: "Bu dosya kodun yanındayken kart ağınıza hemen girer. git'e hiçbir zaman gitmez.",

        // API
        apiEyebrow: "API",
        apiTitle: "Düz JSON, okuyabilen her şey için",
        apiLead: "Sayfanın gizli bir kapısı yok: sizinle aynı API'yi kullanır. Bir betik, bir tablo ya da Home Assistant da okuyabilir.",
        apiRoutesColumns: ["İstek", "Cevap"],
        apiRoutes: [
            ["GET /api/info", "Kartın adı ve çipi, bir de sizin satırlarınız."],
            ["GET /api/state", "Değerler, JSON olarak."],
            ["POST /api/set", "Verdiğinizi değiştirir: <code>led=1</code>, <code>brightness=128</code> (0 ... 255), anahtarlarınız, sürgüleriniz (<code>dryAt=40</code>), düğmeleriniz (<code>door=1</code>). Cevap yeni durumdur."],
            ["GET /api/networks", "Kartın çevresindeki Wi-Fi ağları."],
            ["POST /api/setup", "Kendi ağındayken bir ağa girer: <code>ssid</code>, <code>pass</code>, <code>panel</code>. Çalışırsa kaydedilir."],
            ["POST /api/forget", "Ağı unutur, sonra yeniden başlar."],
            ["POST /api/restart", "Cevap verir, sonra kartı yeniden başlatır."],
            ["POST /api/update", "Yeni bir yazılım: bu kodun <code>.bin</code> dosyası, form olarak. Panelin bir şifresi olmalı."],
            ["GET başka her şey", "Sayfanın bir dosyası, gzip'li ve ETag ile."],
        ],
        apiKeysColumns: ["Anahtar", "Ne olduğu"],
        apiKeys: [
            ["name, firmware", "Kartın adı ve kodun sürümü."],
            ["board", "<code>ESP8266</code> ya da bir ESP32'nin çipi, Ör: <code>ESP32-D0WD-V3</code>."],
            ["ip, wifi", "Adresi ve bulunduğu ağ."],
            ["ownNetwork, wanted", "Kendi ağını açmışken <code>true</code>, ve denemeyi sürdürdüğü ağ."],
            ["canForget, hasPassword", "Sayfanın unutabileceği bir ağ, panelde bir şifre."],
            ["join, homeIp", "İlk açılış: <code>trying</code>, <code>done</code>, <code>failed</code> ve yeni adresi."],
            ["rssi", "dBm olarak Wi-Fi sinyali; kendi ağındayken <code>null</code>."],
            ["temperature", "Çip, °C olarak (ESP32)."],
            ["touch, analog", "GPIO 4 (dokunma pini olan çipler) ve A0, kendi satırınız yokken: ondan sonra boş pinler sizin."],
            ["button", "Düğmeye basılıyken ve 1,2 sn sonrasına kadar 1: sayfa saniyede bir soruyor."],
            ["heap, uptime", "Bayt olarak boş bellek, ms olarak açık kalma süresi."],
            ["led, brightness", "LED ve parlaklığı (0 ... 255)."],
            ["sizinkiler", "<code>SENSORS</code>, <code>SWITCHES</code> ve <code>SLIDERS</code> içindeki her satıra bir anahtar."],
        ],
        apiNote: "Kartta olmayan bir sensör cevapta yer almaz; <code>null</code>, şu an değeri olmayan bir sensördür. Panelde şifre varsa <code>/api/</code> onu alana kadar 401 döner (kullanıcı adı <code>admin</code>); başka bir sitenin sayfasından gelen istek 403 alır.",

        // BOARDS
        boardsEyebrow: "Kartlar",
        boardsTitle: "Sayfa çipe göre şekillenir",
        boardsLead: "Hepsi için tek kod. Her kartta Wi-Fi sinyali, düğme ve LED vardır; gerisi çipe bağlıdır.",
        boardsColumns: ["Çip", "Sıcaklık", "Dokunma", "Analog"],
        boardsRows: [
            { chip: "ESP32", boards: "DevKit V1, WROOM-32", temperature: 1, touch: 1, analog: "0 ... 4095" },
            { chip: "ESP32-S3", boards: "DevKitC-1, XIAO S3", temperature: 1, touch: 1, analog: "0 ... 4095" },
            { chip: "ESP32-C3", boards: "DevKitM-1, XIAO C3", temperature: 1, touch: 0, analog: "0 ... 4095" },
            { chip: "ESP8266", boards: "NodeMCU, D1 mini", temperature: 0, touch: 0, analog: "0 ... 1023" },
        ],
        boardsYes: "var",
        boardsNo: "yok",
        boardsNote: "Başka bir LED ya da düğme, kodun başında tek satırdır: <code>LED_PIN</code>, <code>BUTTON_PIN</code>, <code>TOUCH_PIN</code>. Kartta 4 MB flash olmalı; bunların hemen hepsinde var.",

        // WHERE IT FITS
        fitEyebrow: "Nerede uygun",
        fitTitle: "Bir kart, küçük bir iş",
        fitGoodTitle: "İyi bir seçim",
        fitGood: [
            "evde, atölyede ya da serada bir sensör ya da röle için",
            "ilk proje için: bir kart ve bir telefon, sunucu yok",
            "yalnızca telefonu olan birine verilecek bir araç için",
            "ders için: üye olunacak bir şey yok, telefona kurulacak bir şey yok",
        ],
        fitOtherTitle: "Başka bir şey daha iyi",
        fitOther: [
            "bütün bir evin cihazları için: ESPHome ve Home Assistant",
            "aylarca geçmiş için: sayfa yalnızca gördüğünüzü tutar, değerleri bir sunucuya gönderin",
            "VPN olmadan evin dışından ulaşmak için: bir bulut hizmeti",
            "çoğu zaman uyuyan, pille çalışan bir cihaz için: uyuyan kart sayfa sunamaz",
        ],
        fitNote: "Bu bir panel, bir platform değil: bilerek küçük ve değiştirmesi size ait.",

        // FAQ
        faqEyebrow: "Sorular",
        faqTitle: "Bilmeniz gerekenler",
        faq: [
            { q: "İnternet gerekir mi?", a: "Hayır. Sayfa kartın flash belleğinde, yazı tipleri cihazınızın kendi yazı tipleri. Çevrede ağ yoksa kart kendi ağını açar, ona doğrudan bağlanırsınız." },
            { q: "Evin dışından ulaşabilir miyim?", a: "Doğrudan hayır, ona port da yönlendirmeyin: kart düz HTTP konuşur, şifre yolda görülebilir. Ev ağınıza bir VPN ile bağlanın." },
            { q: "Telefonum ozdenui-panel.local adresini açamıyor.", a: "<code>.local</code> macOS, iOS, Windows 10+ ve Avahi'li Linux'ta çalışır. Android'de çoğu zaman çalışmaz: sayfasının ve Seri Port Ekranı'nın gösterdiği numarayı kullanın, Ör: <code>http://192.168.1.42</code>." },
            { q: "Bilgisayarım kartı görmüyor.", a: "Birçok USB kablosu yalnızca şarj eder: başka bir kablo deneyin. CH340 ya da CP2102 çipli kartlar sürücü isteyebilir. Yükleme başlamıyorsa bağlanırken BOOT'a basılı tutun." },
            { q: "Eski değerler nerede?", a: "Açık sayfada: her grafik son {history} değeri tutar, sayfayı yenileyince yeniden başlar. Kart geçmiş tutmaz. Aylarca veri için <code>/api/state</code> adresini başka bir bilgisayardan okuyun." },
            { q: "Aynı anda kaç kişi açabilir?", a: "Kart aynı anda tek bir isteğe cevap verir. İki üç telefon sorun olmaz: her biri saniyede bir sorar, sayfa her yeni telefonla biraz yavaşlar." },
            { q: "Kodum meşgulken sayfa neden bekliyor?", a: "Kart <code>loop()</code> içinden cevap verir. Orada uzun bir <code>delay()</code> sayfayı da bekletir: zamanlayıcılarınız için <code>millis()</code> kullanın." },
            { q: "Sayfanın görünüşünü değiştirebilir miyim?", a: "Evet. basic.js ile düz JavaScript: <code>web/panel.js</code> dosyasını değiştirin, <code>tools/fake-board.js</code> ile deneyin, <code>tools/make-web-files.js</code> ile paketleyip yükleyin." },
        ],

        // THE LAST WORD
        endTitle: "Tek kod, tek yükleme",
        endLead: "Sayfa, API ve kurulum, hepsi içinde.",

        // FOOTER
        footerText: "OzdenUI ESP Panel, arayüzü basic.js ile yapılmış bir topluluk projesidir; Espressif'in ya da Arduino'nun bir ürünü değildir. {license}.",
        footerMade: "Bu sayfa gibi, basic.js ile yapıldı.",

    },

};

TEXTS.fill = function (text) {
    return String(text)
        .replace(/\{version\}/g, CONFIG.version)
        .replace(/\{page\}/g, CONFIG.pageSize)
        .replace(/\{fontTimes\}/g, CONFIG.fontTimes)
        .replace(/\{flashUsed\}/g, CONFIG.flashUsed)
        .replace(/\{flashTotal\}/g, CONFIG.flashTotal)
        .replace(/\{history\}/g, CONFIG.historySize)
        .replace(/\{license\}/g, CONFIG.license);
};

// "14.4 KB" -> "14,4 KB" in Turkish
TEXTS.localNumber = function (text) {
    if (SITE.lang != "tr") return text;
    return String(text).replace(/[.,]/g, function (mark) { return (mark == ".") ? "," : "."; });
};

// 31 -> "31%" (tr: "%31")
TEXTS.percent = function (value) {
    return (SITE.lang == "tr") ? "%" + value : value + "%";
};

// 14423 -> "14.1 KB" (tr: "14,1 KB"): the bytes of a file
TEXTS.kilobytes = function (bytes) {
    return TEXTS.localNumber((bytes / 1024).toFixed(1) + " KB");
};
