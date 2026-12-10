 "use client";
import {studioText,styleName} from "./lib/studio-polish-locale";
import LegalLinks from "./components/LegalLinks";
import {getLabels} from "./lib/locale";
import {studioKeys,westernStudioRows} from "./lib/studio-west";
import {otherStudioRows} from "./lib/studio-other";
import {actionText} from "./lib/studio-actions";
import {creditText} from "./lib/credit-locale";
import InstallApp from "./components/InstallApp";
import dynamic from "next/dynamic";
import {chatText} from "./lib/chat-locale";
import Image from "next/image";
import {compressPhoto,photoDataUrl,inspectPhoto} from "./lib/photo-client";
import {extraText} from "./lib/studio-extras";
import {accountUser,authenticatedFetch} from "./lib/client-auth";
import { useEffect, useMemo, useRef, useState } from "react";
const LiveMirror=dynamic(()=>import("./components/LiveMirror"),{ssr:false,loading:()=>null});

const translations: Record<string, Record<string,string>> = {
 en:{nav:"Your personal hair stylist",tag:"THE HAIR EDIT, MADE PERSONAL",title:"Find the hairstyle that feels like you.",intro:"Get thoughtful hairstyle ideas based on your face shape, hair texture and everyday routine — plus clear steps to recreate the look at home.",start:"Create my hair plan",upload:"Upload a front-facing photo",uploadHint:"Natural light works best. No filters, sunglasses or heavy angles.",texture:"Natural hair texture",straight:"Straight",wavy:"Wavy",curly:"Curly",coily:"Coily / tightly curled",density:"Hair density",fine:"Fine",medium:"Medium",thick:"Thick",face:"Face shape (optional)",unknown:"Not sure",oval:"Oval",round:"Round",square:"Square",heart:"Heart",oblong:"Oblong",diamond:"Diamond",length:"Current length",short:"Short",shoulder:"Shoulder length",long:"Long",time:"Daily styling time",five:"5 minutes or less",ten:"About 10 minutes",twenty:"15–20 minutes",more:"30+ minutes",vibe:"Desired vibe",natural:"Natural & effortless",polished:"Elegant & polished",playful:"Trendy & playful",romantic:"Soft & romantic",bold:"Bold & edgy",analyze:"Analyze my photo ✦",loading:"Your stylist is thinking…",result:"Your StyleMuse hair plan",privacy:"Your photo is sent securely for this analysis and is not saved by this demo. Avoid uploading photos of anyone else without their permission.",error:"We couldn't analyze that photo. Please try a clearer, front-facing image.",demo:"Demo mode: add an API key to enable real AI photo analysis.",why:"Why this could suit you",routine:"Your at-home routine",tools:"What you'll need",salon:"What to ask your stylist",disclaimer:"AI suggestions are creative guidance, not a guarantee. Face-shape labels are approximate; personal taste, hair health and professional advice matter most.",language:"Language"},
 de:{nav:"Dein persönlicher KI-Haarstylist",tag:"DEIN PERSÖNLICHER HAAR-LOOK",title:"Finde eine Frisur, die zu dir passt.",intro:"Entdecke Frisuren passend zu Gesichtsform, Haarstruktur und Alltag – mit einfachen Anleitungen zum Nachstylen.",start:"Mein Haarstyling finden",upload:"Frontalfoto hochladen",uploadHint:"Natürliches Licht ist ideal. Ohne Filter oder Sonnenbrille.",texture:"Natürliche Haarstruktur",straight:"Glatt",wavy:"Wellig",curly:"Lockig",coily:"Sehr kraus",density:"Haardichte",fine:"Fein",medium:"Mittel",thick:"Dick",face:"Gesichtsform (optional)",unknown:"Nicht sicher",oval:"Oval",round:"Rund",square:"Eckig",heart:"Herzförmig",oblong:"Länglich",diamond:"Diamant",length:"Aktuelle Haarlänge",short:"Kurz",shoulder:"Schulterlang",long:"Lang",time:"Zeit fürs tägliche Styling",five:"5 Minuten oder weniger",ten:"Etwa 10 Minuten",twenty:"15–20 Minuten",more:"30+ Minuten",vibe:"Gewünschter Stil",natural:"Natürlich & unkompliziert",polished:"Elegant & gepflegt",playful:"Trendig & verspielt",romantic:"Sanft & romantisch",bold:"Mutig & auffällig",analyze:"Mein Foto analysieren ✦",loading:"Dein Stylist denkt nach …",result:"Dein StyleMuse-Haarplan",privacy:"Dein Foto wird sicher zur Analyse übertragen und in dieser Demo nicht gespeichert.",error:"Das Foto konnte nicht analysiert werden. Bitte versuche ein klares Frontalfoto.",demo:"Demomodus: API-Schlüssel hinzufügen, um echte KI-Fotoanalyse zu aktivieren.",why:"Warum dieser Look passen könnte",routine:"Dein Styling zu Hause",tools:"Das brauchst du",salon:"Das kannst du im Salon sagen",disclaimer:"KI-Vorschläge sind Inspiration und keine Garantie. Gesichtsformen sind nur Näherungen.",language:"Sprache"},
 sr:{nav:"Tvoj lični AI frizer",tag:"FRIZURA PO TVOJOJ MERI",title:"Pronađi frizuru koja je baš tvoja.",intro:"Dobij predloge prema obliku lica, teksturi kose i svakodnevnoj rutini — uz jasne korake za samostalno stilizovanje.",start:"Pronađi moju frizuru",upload:"Otpremi fotografiju lica spreda",uploadHint:"Najbolje je prirodno svetlo, bez filtera i naočara.",texture:"Prirodna tekstura kose",straight:"Ravna",wavy:"Talasasta",curly:"Kovrdžava",coily:"Veoma kovrdžava",density:"Gustina kose",fine:"Tanka",medium:"Srednja",thick:"Gusta",face:"Oblik lica (opciono)",unknown:"Nisam siguran/na",oval:"Ovalno",round:"Okruglo",square:"Četvrtasto",heart:"Srcoliko",oblong:"Duguljasto",diamond:"Dijamantsko",length:"Trenutna dužina",short:"Kratka",shoulder:"Do ramena",long:"Duga",time:"Vreme za svakodnevno sređivanje",five:"5 minuta ili manje",ten:"Oko 10 minuta",twenty:"15–20 minuta",more:"30+ minuta",vibe:"Željeni stil",natural:"Prirodno i opušteno",polished:"Elegantno i sređeno",playful:"Moderno i razigrano",romantic:"Nežno i romantično",bold:"Upadljivo i smelo",analyze:"Analiziraj moju fotografiju ✦",loading:"AI frizer analizira…",result:"Tvoj StyleMuse plan",privacy:"Fotografija se bezbedno šalje radi analize i ova demo verzija je ne čuva.",error:"Analiza nije uspela. Pokušaj sa jasnijom fotografijom spreda.",demo:"Demo režim: dodaj API ključ za pravu AI analizu fotografije.",why:"Zašto bi ti ovaj stil odgovarao",routine:"Kako da napraviš frizuru",tools:"Šta ti je potrebno",salon:"Šta da tražiš od frizera",disclaimer:"AI predlozi su inspiracija, ne garancija. Oblik lica je približna procena.",language:"Jezik"}
};
const extraTranslations: Record<string, Record<string,string>> = {
 es:{nav:"Tu estilista personal con IA",tag:"TU ESTILO, A TU MEDIDA",title:"Encuentra el peinado que habla de ti.",intro:"Ideas de peinados según tu rostro, textura del cabello y rutina diaria, con pasos sencillos para recrearlos en casa.",start:"Encontrar mi peinado",upload:"Sube una foto frontal",uploadHint:"La luz natural funciona mejor. Sin filtros ni gafas de sol.",texture:"Textura natural",straight:"Liso",wavy:"Ondulado",curly:"Rizado",coily:"Muy rizado",density:"Densidad del cabello",fine:"Fino",medium:"Medio",thick:"Grueso",face:"Forma del rostro (opcional)",unknown:"No lo sé",oval:"Ovalado",round:"Redondo",square:"Cuadrado",heart:"Corazón",oblong:"Alargado",diamond:"Diamante",length:"Largo actual",short:"Corto",shoulder:"Hasta los hombros",long:"Largo",time:"Tiempo diario para peinarte",five:"5 minutos o menos",ten:"Unos 10 minutos",twenty:"15–20 minutos",more:"30+ minutos",vibe:"Estilo deseado",natural:"Natural y sencillo",polished:"Elegante y pulido",playful:"Moderno y divertido",romantic:"Suave y romántico",bold:"Atrevido",analyze:"Analizar mi foto ✦",loading:"Tu estilista está pensando…",result:"Tu plan StyleMuse",privacy:"La foto se envía de forma segura para el análisis y esta demo no la guarda.",error:"No se pudo analizar la foto. Prueba con una imagen frontal más clara.",why:"Por qué podría favorecerte",routine:"Tu rutina en casa",tools:"Qué necesitas",salon:"Qué pedir en la peluquería",disclaimer:"Las sugerencias de IA son orientación creativa, no una garantía.",language:"Idioma"},
 fr:{nav:"Votre coiffeur personnel IA",tag:"VOTRE STYLE, PERSONNALISÉ",title:"Trouvez la coiffure qui vous ressemble.",intro:"Des idées adaptées à votre visage, à la texture de vos cheveux et à votre quotidien, avec des étapes simples à refaire chez vous.",start:"Trouver ma coiffure",upload:"Importer une photo de face",uploadHint:"La lumière naturelle est idéale. Sans filtre ni lunettes.",texture:"Texture naturelle",straight:"Lisses",wavy:"Ondulés",curly:"Bouclés",coily:"Très frisés",density:"Densité des cheveux",fine:"Fins",medium:"Moyens",thick:"Épais",face:"Forme du visage (facultatif)",unknown:"Je ne sais pas",oval:"Ovale",round:"Rond",square:"Carré",heart:"Cœur",oblong:"Allongé",diamond:"Diamant",length:"Longueur actuelle",short:"Courts",shoulder:"Aux épaules",long:"Longs",time:"Temps de coiffage quotidien",five:"5 minutes ou moins",ten:"Environ 10 minutes",twenty:"15–20 minutes",more:"30+ minutes",vibe:"Style souhaité",natural:"Naturel et facile",polished:"Élégant et soigné",playful:"Tendance et ludique",romantic:"Doux et romantique",bold:"Audacieux",analyze:"Analyser ma photo ✦",loading:"Votre coiffeur réfléchit…",result:"Votre plan StyleMuse",privacy:"Votre photo est envoyée de manière sécurisée pour l'analyse et n'est pas conservée par cette démo.",error:"Analyse impossible. Essayez une photo de face plus nette.",why:"Pourquoi ce style pourrait vous convenir",routine:"Votre routine à la maison",tools:"Ce qu'il vous faut",salon:"Que demander au coiffeur",disclaimer:"Les suggestions de l'IA sont des conseils créatifs, pas une garantie.",language:"Langue"},
 it:{nav:"Il tuo hairstylist personale AI",tag:"IL TUO STILE, SU MISURA",title:"Trova l'acconciatura che ti rappresenta.",intro:"Idee in base al viso, alla texture dei capelli e alla routine quotidiana, con passaggi semplici da replicare a casa.",start:"Trova la mia acconciatura",upload:"Carica una foto frontale",uploadHint:"La luce naturale è ideale. Niente filtri o occhiali da sole.",texture:"Texture naturale",straight:"Lisci",wavy:"Mossi",curly:"Ricci",coily:"Molto ricci",density:"Densità dei capelli",fine:"Sottili",medium:"Medi",thick:"Spessi",face:"Forma del viso (facoltativa)",unknown:"Non so",oval:"Ovale",round:"Rotondo",square:"Quadrato",heart:"Cuore",oblong:"Allungato",diamond:"Diamante",length:"Lunghezza attuale",short:"Corti",shoulder:"Alle spalle",long:"Lunghi",time:"Tempo per lo styling quotidiano",five:"5 minuti o meno",ten:"Circa 10 minuti",twenty:"15–20 minuti",more:"30+ minuti",vibe:"Stile desiderato",natural:"Naturale e semplice",polished:"Elegante e curato",playful:"Trendy e vivace",romantic:"Morbido e romantico",bold:"Audace",analyze:"Analizza la mia foto ✦",loading:"Il tuo stylist sta pensando…",result:"Il tuo piano StyleMuse",privacy:"La foto viene inviata in modo sicuro per l'analisi e questa demo non la conserva.",error:"Analisi non riuscita. Prova una foto frontale più nitida.",why:"Perché potrebbe valorizzarti",routine:"La tua routine a casa",tools:"Cosa ti serve",salon:"Cosa chiedere al parrucchiere",disclaimer:"I suggerimenti AI sono spunti creativi, non garanzie.",language:"Lingua"},
 pt:{nav:"Seu cabeleireiro pessoal com IA",tag:"SEU ESTILO, DO SEU JEITO",title:"Encontre o penteado que combina com você.",intro:"Ideias de penteados para seu rosto, textura do cabelo e rotina, com passos simples para reproduzir em casa.",start:"Encontrar meu penteado",upload:"Envie uma foto de frente",uploadHint:"A luz natural é melhor. Sem filtros ou óculos escuros.",texture:"Textura natural",straight:"Liso",wavy:"Ondulado",curly:"Cacheado",coily:"Crespo",density:"Densidade do cabelo",fine:"Fino",medium:"Médio",thick:"Grosso",face:"Formato do rosto (opcional)",unknown:"Não sei",oval:"Oval",round:"Redondo",square:"Quadrado",heart:"Coração",oblong:"Alongado",diamond:"Diamante",length:"Comprimento atual",short:"Curto",shoulder:"Na altura dos ombros",long:"Longo",time:"Tempo diário para arrumar",five:"5 minutos ou menos",ten:"Cerca de 10 minutos",twenty:"15–20 minutos",more:"30+ minutos",vibe:"Estilo desejado",natural:"Natural e descomplicado",polished:"Elegante e polido",playful:"Moderno e divertido",romantic:"Suave e romântico",bold:"Ousado",analyze:"Analisar minha foto ✦",loading:"Seu stylist está pensando…",result:"Seu plano StyleMuse",privacy:"A foto é enviada com segurança para análise e não é armazenada por esta demonstração.",error:"Não foi possível analisar. Tente uma foto frontal mais nítida.",why:"Por que pode combinar com você",routine:"Sua rotina em casa",tools:"O que você vai precisar",salon:"O que pedir no salão",disclaimer:"As sugestões de IA são orientações criativas, não garantias.",language:"Idioma"},
 nl:{nav:"Jouw persoonlijke AI-haarstylist",tag:"JOUW STIJL, OP JOUW MAAT",title:"Vind het kapsel dat bij jou past.",intro:"Kapselideeën op basis van je gezicht, haarstructuur en dagelijkse routine, met eenvoudige stappen om thuis na te maken.",start:"Vind mijn kapsel",upload:"Upload een foto van voren",uploadHint:"Daglicht werkt het best. Geen filters of zonnebril.",texture:"Natuurlijke haarstructuur",straight:"Steil",wavy:"Golvend",curly:"Krullend",coily:"Sterk kroezend",density:"Haardichtheid",fine:"Fijn",medium:"Gemiddeld",thick:"Dik",face:"Gezichtsvorm (optioneel)",unknown:"Weet ik niet",oval:"Ovaal",round:"Rond",square:"Vierkant",heart:"Hart",oblong:"Langwerpig",diamond:"Diamant",length:"Huidige lengte",short:"Kort",shoulder:"Schouderlengte",long:"Lang",time:"Dagelijkse stylingtijd",five:"5 minuten of minder",ten:"Ongeveer 10 minuten",twenty:"15–20 minuten",more:"30+ minuten",vibe:"Gewenste uitstraling",natural:"Natuurlijk en moeiteloos",polished:"Elegant en verzorgd",playful:"Trendy en speels",romantic:"Zacht en romantisch",bold:"Gedurfd",analyze:"Analyseer mijn foto ✦",loading:"Je stylist denkt na…",result:"Jouw StyleMuse-plan",privacy:"Je foto wordt veilig verzonden voor analyse en wordt niet opgeslagen door deze demo.",error:"Analyse mislukt. Probeer een duidelijkere foto van voren.",why:"Waarom dit bij je kan passen",routine:"Je routine thuis",tools:"Wat je nodig hebt",salon:"Wat je aan je kapper kunt vragen",disclaimer:"AI-suggesties zijn creatieve begeleiding, geen garantie.",language:"Taal"},
 pl:{nav:"Twój osobisty stylista AI",tag:"STYL DOPASOWANY DO CIEBIE",title:"Znajdź fryzurę, która jest naprawdę Twoja.",intro:"Pomysły na fryzury dopasowane do kształtu twarzy, struktury włosów i codziennej rutyny — z prostymi instrukcjami.",start:"Znajdź moją fryzurę",upload:"Prześlij zdjęcie z przodu",uploadHint:"Najlepsze jest naturalne światło. Bez filtrów i okularów.",texture:"Naturalna struktura włosów",straight:"Proste",wavy:"Falowane",curly:"Kręcone",coily:"Mocno skręcone",density:"Gęstość włosów",fine:"Cienkie",medium:"Średnie",thick:"Grube",face:"Kształt twarzy (opcjonalnie)",unknown:"Nie wiem",oval:"Owalna",round:"Okrągła",square:"Kwadratowa",heart:"Serce",oblong:"Podłużna",diamond:"Diamentowa",length:"Obecna długość",short:"Krótkie",shoulder:"Do ramion",long:"Długie",time:"Codzienny czas stylizacji",five:"5 minut lub mniej",ten:"Około 10 minut",twenty:"15–20 minut",more:"30+ minut",vibe:"Wybrany styl",natural:"Naturalny i swobodny",polished:"Elegancki i dopracowany",playful:"Modny i zabawny",romantic:"Delikatny i romantyczny",bold:"Odważny",analyze:"Przeanalizuj moje zdjęcie ✦",loading:"Stylista analizuje…",result:"Twój plan StyleMuse",privacy:"Zdjęcie jest bezpiecznie przesyłane do analizy i nie jest przechowywane przez tę wersję demo.",error:"Nie udało się przeanalizować zdjęcia. Spróbuj wyraźniejszego zdjęcia z przodu.",why:"Dlaczego ta fryzura może pasować",routine:"Twoja domowa rutyna",tools:"Czego potrzebujesz",salon:"O co poprosić fryzjera",disclaimer:"Sugestie AI to inspiracja, a nie gwarancja.",language:"Język"},
 tr:{nav:"Kişisel yapay zekâ saç stilistin",tag:"SANA ÖZEL SAÇ STİLİ",title:"Sana en çok yakışan saç modelini bul.",intro:"Yüz şekline, saç dokuna ve günlük rutinine uygun fikirler ve evde uygulayabileceğin adımlar.",start:"Saç modelimi bul",upload:"Önden çekilmiş fotoğraf yükle",uploadHint:"Doğal ışık en iyisidir. Filtre ve güneş gözlüğü kullanma.",texture:"Doğal saç dokusu",straight:"Düz",wavy:"Dalgalı",curly:"Kıvırcık",coily:"Sık kıvırcık",density:"Saç yoğunluğu",fine:"İnce",medium:"Orta",thick:"Kalın",face:"Yüz şekli (isteğe bağlı)",unknown:"Emin değilim",oval:"Oval",round:"Yuvarlak",square:"Kare",heart:"Kalp",oblong:"Uzun",diamond:"Elmas",length:"Mevcut uzunluk",short:"Kısa",shoulder:"Omuz hizası",long:"Uzun",time:"Günlük şekillendirme süresi",five:"5 dakika veya daha az",ten:"Yaklaşık 10 dakika",twenty:"15–20 dakika",more:"30+ dakika",vibe:"İstenen tarz",natural:"Doğal ve zahmetsiz",polished:"Zarif ve bakımlı",playful:"Trend ve eğlenceli",romantic:"Yumuşak ve romantik",bold:"Cesur",analyze:"Fotoğrafımı analiz et ✦",loading:"Stilistin düşünüyor…",result:"StyleMuse saç planın",privacy:"Fotoğraf analiz için güvenli şekilde gönderilir ve bu demo tarafından saklanmaz.",error:"Fotoğraf analiz edilemedi. Daha net, önden bir fotoğraf dene.",why:"Neden sana uygun olabilir",routine:"Evde şekillendirme rutinin",tools:"İhtiyacın olanlar",salon:"Kuaförüne ne söylemelisin",disclaimer:"Yapay zekâ önerileri yaratıcı rehberliktir, garanti değildir.",language:"Dil"},
 ar:{nav:"مصفف الشعر الشخصي بالذكاء الاصطناعي",tag:"إطلالتك مصممة لك",title:"اكتشفي التسريحة التي تناسبك.",intro:"أفكار تسريحات تناسب شكل الوجه وملمس الشعر وروتينك اليومي، مع خطوات سهلة لتطبيقها في المنزل.",start:"اكتشفي تسريحتي",upload:"ارفعي صورة أمامية",uploadHint:"الإضاءة الطبيعية أفضل. تجنبي الفلاتر والنظارات الشمسية.",texture:"ملمس الشعر الطبيعي",straight:"ناعم",wavy:"مموج",curly:"مجعد",coily:"شديد التجعد",density:"كثافة الشعر",fine:"خفيف",medium:"متوسط",thick:"كثيف",face:"شكل الوجه (اختياري)",unknown:"لست متأكدة",oval:"بيضاوي",round:"دائري",square:"مربع",heart:"قلب",oblong:"طويل",diamond:"ماسي",length:"الطول الحالي",short:"قصير",shoulder:"حتى الكتفين",long:"طويل",time:"وقت التصفيف اليومي",five:"5 دقائق أو أقل",ten:"حوالي 10 دقائق",twenty:"15–20 دقيقة",more:"أكثر من 30 دقيقة",vibe:"الإطلالة المطلوبة",natural:"طبيعية وبسيطة",polished:"أنيقة ومرتبة",playful:"عصرية ومرحة",romantic:"ناعمة ورومانسية",bold:"جريئة",analyze:"حللي صورتي ✦",loading:"مصففك يفكر…",result:"خطة StyleMuse الخاصة بك",privacy:"تُرسل صورتك بأمان للتحليل ولا تحفظها هذه النسخة التجريبية.",error:"تعذر تحليل الصورة. جربي صورة أمامية أوضح.",why:"لماذا قد تناسبك",routine:"روتين التصفيف في المنزل",tools:"ما ستحتاجينه",salon:"ماذا تطلبين من مصفف الشعر",disclaimer:"اقتراحات الذكاء الاصطناعي إرشادات إبداعية وليست ضماناً.",language:"اللغة"},
 hi:{nav:"आपका निजी AI हेयर स्टाइलिस्ट",tag:"आपके लिए खास हेयर स्टाइल",title:"अपनी पसंद की सबसे अच्छी हेयरस्टाइल खोजें।",intro:"चेहरे के आकार, बालों की बनावट और रोज़मर्रा की दिनचर्या के अनुसार सुझाव और घर पर बनाने के आसान तरीके।",start:"मेरी हेयरस्टाइल खोजें",upload:"सामने से ली गई फोटो अपलोड करें",uploadHint:"प्राकृतिक रोशनी बेहतर है। फ़िल्टर और धूप के चश्मे न पहनें।",texture:"बालों की प्राकृतिक बनावट",straight:"सीधे",wavy:"लहरदार",curly:"घुंघराले",coily:"बहुत घुंघराले",density:"बालों का घनत्व",fine:"पतले",medium:"मध्यम",thick:"घने",face:"चेहरे का आकार (वैकल्पिक)",unknown:"पता नहीं",oval:"अंडाकार",round:"गोल",square:"चौकोर",heart:"दिल",oblong:"लंबा",diamond:"हीरे जैसा",length:"मौजूदा लंबाई",short:"छोटे",shoulder:"कंधे तक",long:"लंबे",time:"रोज़ाना स्टाइल करने का समय",five:"5 मिनट या कम",ten:"लगभग 10 मिनट",twenty:"15–20 मिनट",more:"30+ मिनट",vibe:"पसंदीदा अंदाज़",natural:"प्राकृतिक और आसान",polished:"सलीकेदार और सुंदर",playful:"ट्रेंडी और चंचल",romantic:"नरम और रोमांटिक",bold:"बोल्ड",analyze:"मेरी फोटो का विश्लेषण करें ✦",loading:"आपका स्टाइलिस्ट सोच रहा है…",result:"आपकी StyleMuse योजना",privacy:"विश्लेषण के लिए फोटो सुरक्षित रूप से भेजी जाती है और यह डेमो उसे सहेजता नहीं है।",error:"फोटो का विश्लेषण नहीं हो सका। कृपया साफ़ सामने वाली फोटो आज़माएँ।",why:"यह आप पर क्यों जँच सकती है",routine:"घर पर स्टाइल करने का तरीका",tools:"आपको क्या चाहिए",salon:"हेयर स्टाइलिस्ट से क्या कहें",disclaimer:"AI सुझाव रचनात्मक मार्गदर्शन हैं, गारंटी नहीं।",language:"भाषा"},
 ja:{nav:"あなた専用のAIヘアスタイリスト",tag:"あなたらしいヘアスタイル",title:"自分にぴったりの髪型を見つけよう。",intro:"顔の形、髪質、毎日の習慣に合わせたヘアスタイルと、自宅で再現する簡単な手順をご提案します。",start:"髪型を見つける",upload:"正面の写真をアップロード",uploadHint:"自然光がおすすめです。フィルターやサングラスは避けてください。",texture:"自然な髪質",straight:"ストレート",wavy:"ウェーブ",curly:"カール",coily:"強いカール",density:"髪の量",fine:"細い",medium:"普通",thick:"多い",face:"顔の形（任意）",unknown:"わからない",oval:"卵型",round:"丸型",square:"四角型",heart:"ハート型",oblong:"面長",diamond:"ひし形",length:"現在の長さ",short:"ショート",shoulder:"肩まで",long:"ロング",time:"毎日のスタイリング時間",five:"5分以内",ten:"約10分",twenty:"15〜20分",more:"30分以上",vibe:"好みの雰囲気",natural:"ナチュラル",polished:"上品で洗練",playful:"トレンドで遊び心",romantic:"柔らかくロマンチック",bold:"大胆",analyze:"写真を分析する ✦",loading:"スタイリストが考えています…",result:"あなたのStyleMuseプラン",privacy:"写真は分析のため安全に送信され、このデモでは保存されません。",error:"写真を分析できませんでした。より鮮明な正面写真をお試しください。",why:"似合う可能性がある理由",routine:"自宅でのスタイリング",tools:"必要なもの",salon:"美容師へのオーダー",disclaimer:"AIの提案は参考情報であり、仕上がりを保証するものではありません。",language:"言語"},
 ko:{nav:"나만의 AI 헤어 스타일리스트",tag:"나에게 맞춘 헤어 스타일",title:"나에게 어울리는 헤어스타일을 찾아보세요.",intro:"얼굴형, 모발 질감, 일상에 맞는 스타일과 집에서 따라 할 수 있는 쉬운 단계를 제안합니다.",start:"내 헤어스타일 찾기",upload:"정면 사진 업로드",uploadHint:"자연광이 가장 좋습니다. 필터와 선글라스는 피해주세요.",texture:"자연 모발 질감",straight:"직모",wavy:"웨이브",curly:"곱슬",coily:"강한 곱슬",density:"모발 밀도",fine:"가는 모발",medium:"보통",thick:"굵고 풍성함",face:"얼굴형 (선택)",unknown:"잘 모르겠어요",oval:"계란형",round:"둥근형",square:"각진형",heart:"하트형",oblong:"긴 얼굴형",diamond:"다이아몬드형",length:"현재 길이",short:"짧은 머리",shoulder:"어깨 길이",long:"긴 머리",time:"매일 스타일링 시간",five:"5분 이하",ten:"약 10분",twenty:"15~20분",more:"30분 이상",vibe:"원하는 분위기",natural:"자연스럽고 편안한",polished:"세련되고 단정한",playful:"트렌디하고 발랄한",romantic:"부드럽고 로맨틱한",bold:"대담한",analyze:"사진 분석하기 ✦",loading:"스타일리스트가 분석 중…",result:"나만의 StyleMuse 플랜",privacy:"사진은 분석을 위해 안전하게 전송되며 이 데모에서는 저장하지 않습니다.",error:"사진을 분석하지 못했습니다. 더 선명한 정면 사진을 사용해 주세요.",why:"잘 어울릴 수 있는 이유",routine:"집에서 스타일링하기",tools:"필요한 도구",salon:"미용사에게 요청할 내용",disclaimer:"AI 추천은 참고용이며 결과를 보장하지 않습니다.",language:"언어"},
 zh:{nav:"你的专属 AI 发型顾问",tag:"为你量身打造的发型",title:"找到真正适合你的发型。",intro:"根据脸型、发质和日常习惯推荐发型，并提供在家复刻造型的简单步骤。",start:"寻找我的发型",upload:"上传正面照片",uploadHint:"自然光效果最佳。请勿使用滤镜或太阳镜。",texture:"自然发质",straight:"直发",wavy:"波浪发",curly:"卷发",coily:"紧密卷发",density:"发量",fine:"细软",medium:"中等",thick:"浓密",face:"脸型（选填）",unknown:"不确定",oval:"椭圆形",round:"圆形",square:"方形",heart:"心形",oblong:"长形",diamond:"菱形",length:"当前发长",short:"短发",shoulder:"齐肩",long:"长发",time:"每日造型时间",five:"5 分钟以内",ten:"约 10 分钟",twenty:"15–20 分钟",more:"30 分钟以上",vibe:"偏好风格",natural:"自然随性",polished:"优雅精致",playful:"时尚活泼",romantic:"柔美浪漫",bold:"大胆个性",analyze:"分析我的照片 ✦",loading:"造型顾问正在思考…",result:"你的 StyleMuse 发型方案",privacy:"照片会安全发送用于分析，本演示不会保存照片。",error:"无法分析照片，请尝试更清晰的正面照片。",why:"它可能适合你的原因",routine:"居家造型步骤",tools:"所需工具",salon:"可以向发型师提出的要求",disclaimer:"AI 建议仅供参考，不保证实际效果。",language:"语言"}
};
const languageOptions = [{id:"en",name:"English"},{id:"de",name:"Deutsch"},{id:"sr",name:"Srpski"},{id:"es",name:"Español"},{id:"fr",name:"Français"},{id:"it",name:"Italiano"},{id:"pt",name:"Português"},{id:"nl",name:"Nederlands"},{id:"pl",name:"Polski"},{id:"tr",name:"Türkçe"},{id:"ar",name:"العربية"},{id:"hi",name:"हिन्दी"},{id:"ja",name:"日本語"},{id:"ko",name:"한국어"},{id:"zh",name:"中文"}];

export default function Home(){
 const publicPrelaunch=process.env.NEXT_PUBLIC_STYLEMUSE_PUBLIC_PRELAUNCH==="true";
  const [darkMode,setDarkMode]=useState(true);

 useEffect(()=>{
   const saved=localStorage.getItem("stylemuse-theme");
   setDarkMode(saved ? saved==="dark" : true);
 },[]);

 function toggleTheme(){
   setDarkMode(v=>{
     const next=!v;
     localStorage.setItem("stylemuse-theme",next?"dark":"light");
     return next;
   });
 }
 const [lang,setLang]=useState("en"), [photo,setPhoto]=useState<File|null>(null), [preview,setPreview]=useState(""), [busy,setBusy]=useState(false), [result,setResult]=useState<any>(null), [error,setError]=useState("");
 const [form,setForm]=useState({texture:"Not sure",density:"Not sure",face:"Not sure",length:"Not sure",time:"10 minutes",vibe:"Natural and effortless"});
 const [desired,setDesired]=useState("");
 const [styleMode,setStyleMode]=useState<"auto"|"custom">("auto");
 const [resultMode,setResultMode]=useState<"auto"|"custom">("auto");
 const [resultRequest,setResultRequest]=useState("");
 const [resultProfile,setResultProfile]=useState<{texture:string;density:string;length:string}|null>(null);
 const [lastPreviewRequest,setLastPreviewRequest]=useState<{hairstyle:string;requested:string;hairProfile:{texture:string;density:string;length:string}}|null>(null);
 const [tryOnBusy,setTryOnBusy]=useState(false);
const [tryOnImage,setTryOnImage]=useState("");
const [previewStyle,setPreviewStyle]=useState("");
const [automaticPreview,setAutomaticPreview]=useState(true);
const [copyNotice,setCopyNotice]=useState("");
const chatScroll=useRef<HTMLDivElement>(null);
const workLock=useRef(false),imageLock=useRef(false),chatLock=useRef(false);
const [alternative,setAlternative]=useState("Soft waves");
const [customPreview,setCustomPreview]=useState("");
const [photoAdvice,setPhotoAdvice]=useState<string[]>([]);
useEffect(()=>{let current=true;setPhotoAdvice([]);if(preview)inspectPhoto(preview).then(v=>{if(current)setPhotoAdvice(v)}).catch(()=>{if(current)setPhotoAdvice(["The photo could not be opened. Choose another image."])});return()=>{current=false};},[preview]);
const [split,setSplit]=useState(50);
const [comparisonMode,setComparisonMode]=useState(false);
const [localSaving,setLocalSaving]=useState(false);
const [premium,setPremium]=useState(false);
type Credits={plan:"none"|"starter"|"premium"|"advanced";remaining:Record<string,number>;provider?:"paddle"|"stripe"};
const [credits,setCredits]=useState<Credits|null>(null),[creditsLoading,setCreditsLoading]=useState(false);
const creditRequest=useRef(0);
async function refreshCredits(){const request=++creditRequest.current;setCreditsLoading(true);try{const r=await authenticatedFetch("/api/usage",{cache:"no-store"});if(!r.ok)throw Error("Credits unavailable");const d=await r.json();if(!["none","starter","premium","advanced"].includes(d.plan)||!Array.isArray(d.usage))throw Error("Invalid credits");const remaining=Object.fromEntries(d.usage.map((x:any)=>[x.feature,Math.max(0,Number(x.remaining)||0)]));if(request===creditRequest.current){setCredits({plan:d.plan,remaining,provider:d.billingProvider});setPremium(d.plan==="premium"||d.plan==="advanced");}}catch{if(request===creditRequest.current){setCredits(null);setPremium(false);}}finally{if(request===creditRequest.current)setCreditsLoading(false);}}
const [signedIn,setSignedIn]=useState<boolean|null>(null);
const [consent,setConsent]=useState(false);
const [comparison,setComparison]=useState<number[]>([]);
useEffect(()=>{accountUser().then(u=>{setSignedIn(Boolean(u));if(u)void refreshCredits();}).catch(()=>setSignedIn(null));},[]);
useEffect(()=>{try{const l=localStorage.getItem("sm-language")||navigator.language.split("-")[0].toLowerCase();if(l&&(translations[l]||extraTranslations[l]))setLang(l);}catch{}},[]);
useEffect(()=>{document.documentElement.lang=lang;document.documentElement.dir=lang==="ar"?"rtl":"ltr";},[lang]);

const [savedLooks,setSavedLooks]=useState<{name:string;image:string}[]>([]);
const [saveNotice,setSaveNotice]=useState("");
const [cloudSaving,setCloudSaving]=useState(false);
async function saveCloud(){if(cloudSaving||localSaving||!premium||!tryOnImage||tryOnBusy||busy)return;setCloudSaving(true);setSaveNotice("");try{const image=await photoDataUrl(await compressPhoto(tryOnImage,768,0.78,450000));const r=await authenticatedFetch("/api/looks",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:String(previewStyle||result?.hairstyle||"My look").slice(0,120),image})});const d=await r.json();if(!r.ok)throw Error(d.error);setSaveNotice("Saved to your private account gallery.");}catch(e){setSaveNotice(e instanceof Error?e.message:"Could not save your look.");}finally{setCloudSaving(false);}}
useEffect(()=>{try{const v=JSON.parse(localStorage.getItem("stylemuse-looks")||"[]");if(Array.isArray(v))setSavedLooks(v.filter(x=>typeof x.name==="string"&&typeof x.image==="string").slice(0,10));}catch{}},[]);
async function saveLook(){if(localSaving||busy||tryOnBusy||cloudSaving||!tryOnImage)return;setComparison([]);setLocalSaving(true);setSaveNotice("");try{const image=await photoDataUrl(await compressPhoto(tryOnImage,768,0.75,220000));if(savedLooks.some(l=>l.image===image)){setSaveNotice("Already saved.");return;}if(savedLooks.length>=(premium?10:3)){setSaveNotice("Your collection is full. Remove a saved look before adding a new one.");return;}const next=[{name:previewStyle||result?.hairstyle||"My look",image},...savedLooks];localStorage.setItem("stylemuse-looks",JSON.stringify(next));setSavedLooks(next);setSaveNotice("Saved on this device.");}catch{setSaveNotice("Device storage is full or the preview could not be read. Download your photo instead.");}finally{setLocalSaving(false);}}
function removeLook(i:number){setComparison([]);try{const next=savedLooks.filter((_,j)=>i!==j);localStorage.setItem("stylemuse-looks",JSON.stringify(next));setSavedLooks(next);}catch{setSaveNotice("Could not update saved looks.");}}
const [tryOnError,setTryOnError]=useState("");
const [chatOpen,setChatOpen]=useState(false);
const [chatInput,setChatInput]=useState("");
const [chatBusy,setChatBusy]=useState(false);
const [chatContext,setChatContext]=useState(false),[chatError,setChatError]=useState("");
const chatLabel=(key:string)=>chatText(lang,key);
useEffect(()=>{setChatContext(false)},[result]);
const [chatMessages,setChatMessages]=useState<{role:"user"|"assistant";content:string}[]>([]);
 const ui=getLabels(lang);
 const action=(en:string)=>actionText(lang,en);
 const polish=(en:string)=>studioText(lang,en);
 useEffect(()=>{if(chatOpen&&chatScroll.current)chatScroll.current.scrollTop=chatScroll.current.scrollHeight;},[chatOpen,chatMessages,chatBusy]);
 const credit=(en:string)=>creditText(lang,en);
 const allowed=(feature:string)=>!publicPrelaunch&&!!credits&&credits.plan!=="none"&&(credits.remaining[feature]||0)>0;
 function creditIssue(feature:string){return !credits?credit("Credits temporarily unavailable. Try refreshing."):credits.plan==="none"?credit("Choose a plan to use AI."):credit(feature==="analysis"?"No analysis credits left this month.":feature==="image"?"No image credits left this month.":"No stylist messages left this month.");}
 const t=translations[lang]||extraTranslations[lang]||translations.en;
 const pick=(en:string,sr:string,de:string)=>lang==="sr"?sr:lang==="de"?de:(westernStudioRows[lang]||otherStudioRows[lang])?.[studioKeys.indexOf(en)]||en;
 useEffect(()=>{if(result){document.querySelector(".results")?.scrollIntoView({behavior:"smooth",block:"start"});}},[result]);
 useEffect(()=>()=>{if(preview)URL.revokeObjectURL(preview)},[preview]);
 function choosePhoto(f?:File){if(publicPrelaunch||!f||busy||tryOnBusy||cloudSaving||localSaving)return;if(!["image/jpeg","image/png","image/webp"].includes(f.type)){setError(polish("Choose a JPEG, PNG or WebP photo."));return;}if(f.size>20*1024*1024){setError(polish("Choose a photo under 20 MB."));return;}setCustomPreview("");setPhoto(f);setPreview(URL.createObjectURL(f));setResult(null);setTryOnImage("");setTryOnError("");setError("");setSaveNotice("");setConsent(false);}
 function clearPhoto(){if(busy||tryOnBusy||cloudSaving||localSaving)return;setCustomPreview("");setPhoto(null);setPreview("");setResult(null);setTryOnImage("");setTryOnError("");setError("");setSaveNotice("");setConsent(false);}
 function compareLook(i:number){setComparison(prev=>prev.includes(i)?prev.filter(x=>x!==i):[...prev.slice(-1),i]);}
 
 const labels:any={texture:[t.unknown,t.straight,t.wavy,t.curly,t.coily],density:[t.unknown,t.fine,t.medium,t.thick],face:[t.unknown,t.oval,t.round,t.square,t.heart,t.oblong,t.diamond],length:[t.unknown,t.short,t.shoulder,t.long],time:[t.five,t.ten,t.twenty,t.more],vibe:[t.natural,t.polished,t.playful,t.romantic,t.bold]};
 const options:any={texture:["Not sure","Straight","Wavy","Curly","Coily"],density:["Not sure","Fine","Medium","Thick"],face:["Not sure","Oval","Round","Square","Heart","Oblong","Diamond"],length:["Not sure","Short","Shoulder length","Long"],time:["5 minutes or less","10 minutes","15–20 minutes","30+ minutes"],vibe:["Natural and effortless","Elegant and polished","Trendy and playful","Soft and romantic","Bold and edgy"]};
 async function analyze(){
  if(workLock.current||imageLock.current||busy||tryOnBusy||cloudSaving||localSaving)return;
  const requested=styleMode==="custom"?desired.trim():"";
  if(styleMode==="custom"&&!requested)return;
  if(signedIn!==true){setError(polish("Sign in with a verified email first."));return;}
  if(!allowed("analysis")){setError(creditIssue("analysis"));return;}
  if(!consent){setError(polish("Please confirm permission to process your photo."));return;}
  if(!photo){setError(polish("Please upload a photo first."));return;}
  workLock.current=true;setBusy(true);setError("");setCopyNotice("");setLastPreviewRequest(null);setResult(null);setTryOnImage("");setTryOnError("");setSaveNotice("");
  try{
    const compressed = await compressPhoto(photo,1400,0.8,1800000);
    const fd=new FormData();
    fd.append("photo",compressed,"photo.jpg");
    fd.append("consent","yes");
    fd.append("profile",JSON.stringify(form));
    fd.append("language",lang);
    fd.append("desired",requested);
    const res=await authenticatedFetch("/api/analyze",{method:"POST",body:fd});
    const data=await res.json().catch(()=>({error:"The analysis service is temporarily unavailable."}));
    if(!res.ok)throw new Error(data.error||t.error);
    setResultMode(styleMode);setResultRequest(requested);setResultProfile({...form});setResult(data);
    if(automaticPreview&&allowed("image"))void tryOn(data.hairstyle,requested,form);
  }catch(e:any){
    setError(polish(e.message||t.error));
  }finally{
    workLock.current=false;setBusy(false);void refreshCredits();
  }
}
async function tryOn(hairstyleOverride?:string,requested=hairstyleOverride?"":resultRequest,hairProfile=resultProfile||form){
  const hairstyle=hairstyleOverride||result?.hairstyle;
  if(!photo||!hairstyle||!consent||signedIn!==true||tryOnBusy||imageLock.current)return;
  if(!allowed("image")){setTryOnError(creditIssue("image"));return;}

  setLastPreviewRequest({hairstyle,requested,hairProfile:{...hairProfile}});
  imageLock.current=true;setTryOnBusy(true);
  setTryOnError("");
  setSaveNotice("");
  // Retain the last successful preview while generating a different look.

  try{
    const compressed = await compressPhoto(photo,1536,0.89,2000000);

    const fd = new FormData();
    fd.append("photo",compressed,"photo.jpg");
    fd.append("consent","yes");
    fd.append("hairstyle",hairstyle);
    fd.append("desired",requested);fd.append("hairDetails",JSON.stringify(Object.fromEntries(Object.entries({texture:hairProfile.texture,density:hairProfile.density,length:hairProfile.length}).filter(([,v])=>v!=="Not sure"))));

    const res = await authenticatedFetch("/api/try-on",{
      method:"POST",
      body:fd
    });

    const responseText = await res.text();
    let data:any;

    try{
      data = JSON.parse(responseText);
    }catch{
      throw new Error("The preview service is temporarily unavailable.");
    }

    if(!res.ok) throw new Error(data.error||"Virtual Try-On failed.");
    if(!data.image) throw new Error("No generated image returned.");

    setTryOnImage(data.image);
    setPreviewStyle(requested||hairstyle);
    setSplit(50);

  }catch(e:any){
    setTryOnError(polish(e.message||"Virtual Try-On failed."));
  }finally{
    imageLock.current=false;setTryOnBusy(false);void refreshCredits();
  }
}

async function sendChat(e?:any){
  e?.preventDefault();if(publicPrelaunch)return;

  const message=chatInput.trim();
  if(!message||chatBusy||chatLock.current)return;
  if(signedIn!==true){setChatError(chatLabel("Please sign in first."));return;}

  if(!allowed("chat")){setChatError(creditIssue("chat"));return;}
  const next=[
    ...chatMessages.slice(-39),
    {role:"user" as const,content:message}
  ];

  setChatMessages(next);setChatError("");
  setChatInput("");
  chatLock.current=true;setChatBusy(true);

  try{
    const res=await authenticatedFetch("/api/chat",{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({
        messages:next.slice(-12).map(m=>({role:m.role,content:m.content.slice(0,1000)})),
        language:lang,
        ...(chatContext&&result?{context:{hairstyle:String(result.hairstyle||"").slice(0,300),summary:String(result.summary||"").slice(0,600)}}:{})
      })
    });

    const data=await res.json();

    if(!res.ok){
      throw new Error(data.error||"AI assistant is unavailable.");
    }

    setChatMessages([
      ...next,
      {role:"assistant",content:data.reply}
    ]);
  }catch(err:any){
    setChatMessages(chatMessages);setChatInput(message);setChatError(chatLabel("Message could not be sent. Check your connection and credits."));
  }finally{
    chatLock.current=false;setChatBusy(false);void refreshCredits();
  }
}
 
   return <main className={darkMode?"theme-dark":"theme-light"} dir={lang==="ar"?"rtl":"ltr"}>
  <header className="top"><a className="brand" href="#">style<span>muse</span><i>.</i></a><div className="navright"><a className="pricingNavLink" href="/account">{ui.account}</a><span>{t.nav}</span><a className="pricingNavLink" href="/pricing">{ui.plans}</a><button type="button" className="themeToggle" onClick={toggleTheme}>{darkMode?"☀️ Light":"🌙 Dark"}</button><select aria-label={t.language} disabled={busy||tryOnBusy} value={lang} onChange={e=>{const next=e.target.value;setLang(next);try{localStorage.setItem("sm-language",next);}catch{}}}>{languageOptions.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select></div></header>
  <section className="hero"><div className="heroText"><div className="eyebrow">{t.tag}</div><h1>{t.title}</h1><p>{t.intro}</p><a className="primary" href={publicPrelaunch?"/pricing":"#scanner"}>{publicPrelaunch?pick("Explore plans","Pogledaj pakete","Pakete entdecken"):t.start} <b>↗</b></a><div className="heroBenefits"><span>✦ {pick("Personal AI styling","Lični AI stilista","Persönliches KI-Styling")}</span><span>✦ {pick("Photo try-on","Isprobavanje na slici","Foto-Anprobe")}</span><span>✦ {pick("Live camera beta","Kamera uživo – beta","Live-Kamera – Beta")}</span></div><a className="heroPlans" href="/pricing">{pick("Explore plans","Pogledaj pakete","Pakete entdecken")} ↗</a></div><div className="heroVisual editorial"><div className="editorialPortrait"><Image width={640} height={800} sizes="(max-width: 850px) 50vw, 260px" src="https://images.pexels.com/photos/32349722/pexels-photo-32349722.jpeg?auto=compress&cs=tinysrgb&w=640" alt={pick("Textured men's hairstyle inspiration","Inspiracija za mušku frizuru","Inspiration für Herrenfrisuren")} referrerPolicy="no-referrer"/><span>01 · {pick("HIM","ZA NJEGA","FÜR IHN")}</span></div><div className="editorialPortrait"><Image width={640} height={800} sizes="(max-width: 850px) 50vw, 260px" src="https://images.pexels.com/photos/4186422/pexels-photo-4186422.jpeg?auto=compress&cs=tinysrgb&w=640" alt={pick("Wavy women's hairstyle inspiration","Inspiracija za žensku frizuru","Inspiration für Damenfrisuren")} referrerPolicy="no-referrer"/><span>02 · {pick("HER","ZA NJU","FÜR SIE")}</span></div><div className="editorialMark">STYLEMUSE <b>✦</b><small>{pick("Style inspiration","Inspiracija za stil","Stil-Inspiration")}</small></div></div></section>
  <section id="scanner" className="scanner"><div className="sectionIntro"><div className="eyebrow">{pick("THE PERSONAL STUDIO","TVOJ LIČNI STUDIO","DEIN PERSÖNLICHES STUDIO")}</div><h2>{pick("Your next look","Tvoja nova frizura","Dein neuer Look")}<br/><em>{pick("starts here.","počinje ovde.","beginnt hier.")}</em></h2><p>{pick("One clear photo, a few choices, and an AI preview tailored to you. No need to describe your current hair.","Jedna jasna fotografija, nekoliko izbora i AI prikaz po tvojoj meri. Bez opisivanja postojeće kose.","Ein klares Foto, wenige Angaben und eine persönliche KI-Vorschau. Du musst dein aktuelles Haar nicht beschreiben.")}</p><div className="studioSteps"><span><b>01</b>{pick("Add your photo","Dodaj fotografiju","Foto hinzufügen")}</span><span><b>02</b>{pick("Choose your hair profile","Izaberi profil kose","Haarprofil wählen")}</span><span><b>03</b>{pick("Find or design a look","Pronađi ili kreiraj frizuru","Look finden oder gestalten")}</span></div>{publicPrelaunch&&<div className="studioAccount"><strong>{pick("Coming soon","Uskoro dostupno","Demnächst verfügbar")}</strong><p>{pick("This is a public pre-launch website. Photo uploads, AI requests and new subscriptions are not available yet.","Ovo je javni sajt pre lansiranja. Dodavanje fotografija, AI zahtevi i nove pretplate još nisu dostupni.","Dies ist die öffentliche Vorschau vor dem Start. Foto-Uploads, KI-Anfragen und neue Abos sind noch nicht verfügbar.")}</p><a className="secondary" href="/pricing">{ui.plans} ↗</a></div>}{!publicPrelaunch&&signedIn===false&&<div className="studioAccount"><strong>{pick("Start with your account","Započni sa svojim nalogom","Starte mit deinem Konto")}</strong><p>{pick("Sign in before uploading so you don’t lose your choices when creating an account.","Prijavi se pre dodavanja fotografije da ne izgubiš izabrane opcije.","Melde dich vor dem Upload an, damit deine Auswahl erhalten bleibt.")}</p><a className="secondary" href="/account">{ui.account} ↗</a></div>}{signedIn===true&&<section className="studioCredits" aria-label={credit("Your AI credits")}><div className="creditHead"><strong>{credit("Your AI credits")}</strong>{credits&&credits.plan!=="none"&&<span>{credits.plan==="advanced"?"Advanced":credits.plan==="premium"?(credits.provider==="paddle"?"Pro":"Premium"):"Starter"}</span>}</div>{credits?<><div className="creditItems">{["analysis","image","chat"].map((feature,i)=><div key={feature}><span>{credit(["Analyses","Photo previews","Stylist messages"][i])}</span><b>{credits.remaining[feature]||0}</b></div>)}</div>{credits.plan==="none"?<><p>{credit("Choose a plan to use AI.")}</p><a className="primary full" href="/pricing">{credit("Choose a plan")}</a></>:<p>{credit("Credits reset monthly. Requests that start processing count toward the allowance.")}</p>}</>:<p role="status">{credit(creditsLoading?"Checking your allowance…":"Credits temporarily unavailable. Try refreshing.")}</p>}<button type="button" className="secondary full" disabled={creditsLoading||busy||tryOnBusy||chatBusy} onClick={()=>void refreshCredits()}>{credit("Refresh credits")}</button></section>}</div>
   <div className="formPanel"><div className="uploadBox"><div className="profileHeading"><span className="eyebrow">{pick("01 · YOUR PHOTO","01 · TVOJA FOTOGRAFIJA","01 · DEIN FOTO")}</span><h3>{pick("Start with a selfie","Započni selfijem","Starte mit einem Selfie")}</h3></div><label className="drop" htmlFor="photo"><input id="photo" type="file" accept="image/jpeg,image/png,image/webp" disabled={publicPrelaunch||busy||tryOnBusy} onChange={e=>{choosePhoto(e.target.files?.[0]);e.target.value="";}}/>{preview?<img src={preview} alt="Your uploaded portrait"/>:<><span className="uploadIcon">＋</span><strong>{t.upload}</strong><small>{t.uploadHint}</small></>}</label>
   <input id="cameraPhoto" type="file" accept="image/*" capture="user" style={{display:"none"}} disabled={publicPrelaunch||busy||tryOnBusy} onChange={e=>{choosePhoto(e.target.files?.[0]);e.target.value="";}}/>
<label className="primary" style={{display:"flex",width:"100%",justifyContent:"center",cursor:busy||tryOnBusy||cloudSaving||localSaving?"not-allowed":"pointer",opacity:busy||tryOnBusy||cloudSaving||localSaving?0.6:1}} htmlFor="cameraPhoto">📸 {ui.takePhoto}</label> <p className="privacy">{pick("Face the camera, keep your hair visible and use even lighting.","Gledaj pravo u kameru, neka kosa bude vidljiva i svetlo ravnomerno.","Schau in die Kamera, zeige dein Haar und nutze gleichmäßiges Licht.")}</p>{photoAdvice.length>0&&<div className="photoAdvice" role="status">{photoAdvice.map(w=><p key={w}>{extraText(lang,w)}</p>)}</div>}<p className="privacy">🔒 <a href="/privacy">{ui.photoData} ↗</a></p>{preview&&<button type="button" className="secondary" disabled={busy||tryOnBusy} onClick={clearPhoto}>{action("Remove photo")}</button>}</div>
    <div className="fields"><div className="profileHeading full"><span className="eyebrow">{pick("02 · YOUR HAIR PROFILE","02 · PROFIL KOSE","02 · DEIN HAARPROFIL")}</span><h3>{pick("A few quick choices","Nekoliko brzih izbora","Ein paar schnelle Angaben")}</h3><p>{pick("Choose what you know. If you’re unsure, leave it to the AI to estimate from your photo.","Izaberi ono što znaš. Ako nisi siguran/na, AI će pokušati da proceni sa fotografije.","Wähle, was du weißt. Wenn du unsicher bist, schätzt die KI anhand deines Fotos.")}</p></div>{Object.keys(options).map((key:any)=><label className="field" key={key}><span>{t[key]}</span><select aria-label={t[key]} disabled={busy||tryOnBusy} value={(form as any)[key]} onChange={e=>setForm({...form,[key]:e.target.value})}>{options[key].map((v:string,i:number)=><option key={v} value={v}>{labels[key][i]}</option>)}</select></label>)}<div className="customBrief full"><div className="eyebrow">{pick("03 · YOUR VISION","03 · TVOJA IDEJA","03 · DEIN WUNSCHLOOK")}</div><h3>{pick("A new look, your way","Nova frizura po tvojoj meri","Ein neuer Look nach deinem Wunsch")}</h3><div className="styleChoices" role="group" aria-label={pick("Hairstyle choice","Izbor frizure","Frisurenwahl")}><button type="button" className="styleChoice" aria-label={pick("Let AI choose for me","Neka AI izabere za mene","KI soll für mich wählen")} aria-pressed={styleMode==="auto"} disabled={busy||tryOnBusy} onClick={()=>{setStyleMode("auto");setError("");}}><span aria-hidden="true">✦</span><span><strong>{pick("Let AI choose for me","Neka AI izabere za mene","KI soll für mich wählen")}</strong><small>{pick("A personal recommendation based on your photo, hair and routine.","Lična preporuka prema fotografiji, kosi i tvojoj rutini.","Persönliche Empfehlung anhand deines Fotos, deiner Haare und Routine.")}</small></span><span aria-hidden="true">{styleMode==="auto"?"✓":"○"}</span></button><button type="button" className="styleChoice" aria-label={pick("My own hairstyle","Imam svoju ideju","Meine Wunschfrisur")} aria-pressed={styleMode==="custom"} disabled={busy||tryOnBusy} onClick={()=>{setStyleMode("custom");setError("");}}><span aria-hidden="true">✎</span><span><strong>{pick("My own hairstyle","Imam svoju ideju","Meine Wunschfrisur")}</strong><small>{pick("Choose a preset or describe your dream hairstyle.","Izaberi predlog ili opiši željenu frizuru.","Wähle einen Stil oder beschreibe deine Wunschfrisur.")}</small></span><span aria-hidden="true">{styleMode==="custom"?"✓":"○"}</span></button></div>{styleMode==="custom"&&<><label className="field">{pick("Desired hairstyle","Željena frizura","Wunschfrisur")}<textarea rows={3} maxLength={400} value={desired} disabled={busy||tryOnBusy} onChange={e=>setDesired(e.target.value)} placeholder={pick("e.g. low taper fade, textured top, keep natural dark color","Npr. low taper fade, tekstura gore, prirodna tamna boja","z. B. Low Taper Fade, Struktur oben, natürliche dunkle Farbe")}/></label><div className="suggestionChips">{["Low taper fade","Textured crop","Middle part","Buzz cut","Curtain bangs","Soft layers","Curly bob","Sleek bob"].map(style=><button type="button" className="secondary" key={style} aria-pressed={desired===style} disabled={busy||tryOnBusy} onClick={()=>setDesired(desired===style?"":style)}>{styleName(lang,style)}</button>)}</div></>}<p className="privacy">{pick("A complete plan with a preview uses one analysis and one image credit.","Kompletan plan sa slikom troši jedan kredit za analizu i jedan za sliku.","Ein Plan mit Vorschau verbraucht eine Analyse und ein Bildkontingent.")}</p></div>
    <label className="consent"><input type="checkbox" checked={consent} disabled={busy||tryOnBusy} onChange={e=>setConsent(e.target.checked)}/><span>{ui.consent}</span></label>
    {signedIn!==true&&<a href="/account" className="secondary full">{action("Sign in or create an account")}</a>}
    <label className="consent"><input type="checkbox" checked={automaticPreview&&allowed("image")} disabled={busy||tryOnBusy||!allowed("image")} onChange={e=>setAutomaticPreview(e.target.checked)}/><span>{action("Automatically create a preview after analysis (uses one image credit).")}</span></label>{!allowed("image")&&<p className="privacy" role="status">{signedIn===false?pick("Sign in to use image credits.","Prijavi se da koristiš kredite za slike.","Melde dich an, um Bildkontingente zu nutzen."):!credits?credit(creditsLoading?"Checking your allowance…":"Credits temporarily unavailable. Try refreshing."):credits.plan==="none"?credit("Choose a plan to use AI."):credit("No image credits left this month.")}</p>}
    <p className="studioHint full" aria-live="polite">{!photo?pick("Add a photo to begin.","Dodaj fotografiju za početak.","Füge zuerst ein Foto hinzu."):!consent?pick("Confirm permission to process your photo.","Potvrdi dozvolu za obradu fotografije.","Bestätige die Einwilligung zur Fotoverarbeitung."):signedIn!==true?pick("Sign in to continue.","Prijavi se da nastaviš.","Melde dich an, um fortzufahren."):!allowed("analysis")?creditIssue("analysis"):pick("Your profile is ready. AI credits are used when processing starts.","Profil je spreman. AI krediti se troše kada obrada počne.","Dein Profil ist bereit. KI-Kontingente werden beim Start verbraucht.")}</p><button className="primary full" disabled={busy||tryOnBusy||cloudSaving||localSaving||!photo||!consent||signedIn!==true||!allowed("analysis")||(styleMode==="custom"&&!desired.trim())} onClick={analyze}>{busy?t.loading:styleMode==="custom"?pick("Create my custom look ✦","Napravi moju frizuru ✦","Meinen Wunschlook erstellen ✦"):pick("Find my best match ✦","Pronađi frizuru za mene ✦","Finde meinen passenden Look ✦")}</button>{error&&<p className="error" role="alert">{error}</p>}
    </div></div>
  </section>
 
    {result&&<section className="results"><div className="eyebrow">{pick("THE PERSONAL STUDIO","TVOJ LIČNI STUDIO","DEIN PERSÖNLICHES STUDIO")}</div><h2>{t.result}</h2><div className="resultHero"><div><div className="tiny">{resultMode==="auto"?pick("AI’s personalized pick","AI preporuka za tebe","Persönliche KI-Empfehlung"):pick("YOUR CUSTOM LOOK","TVOJA ŽELJENA FRIZURA","DEIN WUNSCHLOOK")}</div><h3>{result.hairstyle}</h3><p>{result.summary}</p></div><span>✦</span></div><div className="tryOnPanel">
  <div className="eyebrow">{pick("VIRTUAL TRY-ON","VIRTUELNO ISPROBAVANJE","VIRTUELLE ANPROBE")}</div><h3>{pick("See your next look","Pogledaj svoju novu frizuru","Entdecke deinen neuen Look")}</h3><p className="privacy">{pick("AI-generated preview, not a guaranteed salon result. Compare with your original photo before deciding.","AI prikaz, ne garantovani rezultat kod frizera. Uporedi sa originalnom fotografijom pre odluke.","KI-Vorschau, kein garantiertes Salonergebnis. Vergleiche sie vor deiner Entscheidung mit dem Originalfoto.")}</p>
  {tryOnBusy&&<p role="status" aria-live="polite">{action("Creating your AI preview. Your styling guide is ready below.")}</p>}
  {(!tryOnImage||tryOnError)&&<button
    className="primary full"
    disabled={tryOnBusy||busy||!allowed("image")}
    onClick={() => void (tryOnError&&lastPreviewRequest?tryOn(lastPreviewRequest.hairstyle,lastPreviewRequest.requested,lastPreviewRequest.hairProfile):tryOn())}
  >
    {action(tryOnBusy?"Creating your look…":"Try Virtual Try-On ✦")}
  </button>}
  {!allowed("image")&&<p className="privacy">{creditIssue("image")}</p>}
  {tryOnError&&<><p className="error" role="alert">{tryOnError}</p><a className="secondary full" href="/account">{action("Check your remaining AI allowance")}</a></>}
{tryOnImage&&(
  <>
    <p className="previewStyle">{previewStyle}</p><div className="previewModes"><button type="button" className="secondary" aria-pressed={!comparisonMode} onClick={()=>setComparisonMode(false)}>{action("Side by side")}</button><button type="button" className="secondary" aria-pressed={comparisonMode} onClick={()=>setComparisonMode(true)}>{action("Slider")}</button></div>{comparisonMode?<div className="previewSlider"><div className="previewStage"><img src={preview} alt="Original photo"/><img src={tryOnImage} alt="AI-generated hairstyle preview" style={{clipPath:"inset(0 "+(100-split)+"% 0 0)"}}/><span className="previewDivider" style={{left:split+"%"}} aria-hidden="true"/></div><label className="previewRange"><span>{ui.preview} / {ui.original}</span><input aria-label="Before and after comparison" type="range" min={0} max={100} value={split} onChange={e=>setSplit(Number(e.target.value))}/></label></div>:<div className="beforeAfter"><figure><img src={preview} alt="Original photo"/><figcaption>{ui.original}</figcaption></figure><figure><img src={tryOnImage} alt="AI-generated hairstyle preview"/><figcaption>{ui.preview}</figcaption></figure></div>}
    <a
      href={tryOnImage}
      download="StyleMuse-hairstyle.jpg"
      className="primary full"
      style={{display:"block",textAlign:"center",marginTop:12}}
    >
      {ui.download} ↓
    </a>
    <button className="primary full" type="button" disabled={localSaving||tryOnBusy||cloudSaving||busy} onClick={()=>void saveLook()} style={{marginTop:12}}>{localSaving?action("Saving…"):ui.saveLocal} ♡</button>
    {premium&&<><button className="secondary full" type="button" disabled={cloudSaving||localSaving||tryOnBusy||busy} onClick={()=>void saveCloud()}>{cloudSaving?action("Saving…"):ui.saveCloud}</button><a className="secondary full" href="/looks">{ui.gallery}</a></>}
    <p role="status">{saveNotice}</p>
    {!tryOnBusy&&<LiveMirror key={tryOnImage.slice(0,200)+tryOnImage.length} image={tryOnImage} lang={lang}/>}
  </>
)}
<div className="alternativeLook"><h4>{action("Explore another hairstyle")}</h4><label className="field">{action("Choose a style")}<select value={alternative} disabled={tryOnBusy||busy} onChange={e=>setAlternative(e.target.value)}>{["Soft waves","Sleek bob","Curtain bangs","Long layers","Textured pixie","High ponytail","Low taper fade","Textured crop","Middle part","Buzz cut","Soft layers","Curly bob"].map(v=><option key={v} value={v}>{styleName(lang,v)}</option>)}</select></label><p className="privacy">{action("Each new preview uses one image credit. The guide below is for your original recommendation.")}</p><button className="secondary full" type="button" disabled={busy||tryOnBusy||localSaving||cloudSaving||!allowed("image")} onClick={()=>void tryOn(alternative,"")}>{action("Generate another preview")}</button><div className="customPreview"><h4>{extraText(lang,"Your own preview")}</h4><label className="field">{extraText(lang,"Describe a different hairstyle")}<textarea value={customPreview} maxLength={300} rows={3} disabled={busy||tryOnBusy} onChange={e=>setCustomPreview(e.target.value)}/></label><p className="privacy">{extraText(lang,"This uses one image credit, not an analysis credit.")}</p><button type="button" className="secondary full" disabled={!customPreview.trim()||busy||tryOnBusy||localSaving||cloudSaving||!allowed("image")} onClick={()=>{const brief=customPreview.trim();if(brief)void tryOn(brief,brief)}}>{extraText(lang,"Create custom preview")}</button></div></div>
</div>
   <div className="resultCards" id="styling-guide"><article><h4>{t.why}</h4><p>{result.why}</p></article><article><h4>{t.routine}</h4><ol>{(result.steps||[]).map((s:string,i:number)=><li key={i}>{s}</li>)}</ol></article><article><h4>{t.tools}</h4><ul>{(result.tools||[]).map((s:string,i:number)=><li key={i}>{s}</li>)}</ul></article><article><h4>{t.salon}</h4><p>{result.salon_request}</p><button className="secondary full" type="button" onClick={async()=>{try{await navigator.clipboard.writeText(result.salon_request);setCopyNotice(polish("Copied to clipboard."));}catch{setCopyNotice(polish("Copy is unavailable. Select the text manually."));}}}>{action("Copy salon request")}</button><p role="status">{copyNotice}</p></article></div>
   <p className="disclaimer">{t.disclaimer}</p></section>}

<div style={{position:"fixed",insetInlineEnd:18,bottom:"calc(18px + env(safe-area-inset-bottom, 0px))",zIndex:50,fontFamily:"inherit"}}>
  {chatOpen&&(
    <section aria-label={action("AI Stylist")} style={{width:"min(380px,calc(100vw - 36px))",height:540,maxHeight:"75dvh",background:"var(--panel)",color:"var(--ink)",border:"1px solid var(--line)",borderRadius:18,boxShadow:"0 12px 40px #0002",display:"flex",flexDirection:"column",overflow:"hidden",marginBottom:12}}>
      <div style={{padding:"14px 16px",background:"#22201b",color:"#e8c987",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <strong>StyleMuse {action("AI Stylist")}</strong>
        <button type="button" aria-label={polish("Close AI stylist")} onClick={()=>setChatOpen(false)} style={{background:"transparent",color:"#fff",border:0,fontSize:22}}>×</button>
      </div>
      <div className="chatTools"><button type="button" className="secondary" disabled={chatBusy||!chatMessages.length} onClick={()=>{setChatMessages([]);setChatInput("");setChatError("");setChatContext(false)}}>{chatLabel("Clear conversation")}</button>{result&&<><label className="chatContext"><input type="checkbox" checked={chatContext} disabled={chatBusy} onChange={e=>setChatContext(e.target.checked)}/>{chatLabel("Use my hair recommendation")}</label><small>{chatLabel("Only the hairstyle name and summary are shared; no photo is sent.")}</small></>}</div>
      <div ref={chatScroll} role="log" aria-live="polite" style={{padding:12,overflowY:"auto",flex:1,display:"flex",flexDirection:"column",gap:10}}> 
        {chatMessages.length===0&&<><p style={{fontSize:14}}>{polish("Hi! Ask me about hairstyles and hair care.")}</p>{result&&<div className="chatPrompts"><button type="button" className="secondary" disabled={chatBusy} onClick={()=>{setChatContext(true);setChatInput(chatLabel("How can I recreate this hairstyle at home?"))}}>{chatLabel("Ask about my styling routine")}</button><button type="button" className="secondary" disabled={chatBusy} onClick={()=>{setChatContext(true);setChatInput(chatLabel("What should I ask my hairstylist for?"))}}>{chatLabel("Ask about salon instructions")}</button></div>}</>}
        {chatMessages.map((m,i)=>(
          <div key={i} style={{alignSelf:m.role==="user"?"flex-end":"flex-start",maxWidth:"88%",padding:"9px 12px",borderRadius:13,background:m.role==="user"?"#d9b66e":"var(--surface)",color:m.role==="user"?"#17130d":"var(--ink)",fontSize:14,whiteSpace:"pre-wrap"}}>
            {m.content}
          </div>
        ))}
        {chatBusy&&<small>{action("Thinking…")}</small>}
      </div>
      {chatError&&<p role="alert" className="privacy" style={{padding:"0 12px"}}>{chatError}</p>}
      {signedIn===true&&!allowed("chat")&&<p className="privacy" style={{padding:"0 12px"}}>{creditIssue("chat")}</p>}
      <form onSubmit={sendChat} style={{display:"flex",gap:7,padding:10,borderTop:"1px solid var(--line)"}}>
        <input aria-label={polish("Message to AI stylist")} value={chatInput} onChange={e=>setChatInput(e.target.value)} placeholder={action("Ask your stylist…")} maxLength={1000} style={{minWidth:0,flex:1,padding:"11px 12px",border:"1px solid var(--line)",background:"var(--surface)",color:"var(--ink)",borderRadius:10,fontSize:16}}/>
        <button type="submit" aria-label={polish("Send message")} disabled={chatBusy||!chatInput.trim()||(signedIn===true&&!allowed("chat"))} style={{padding:"0 14px",border:0,borderRadius:10,background:"#d9b66e",color:"#17130d"}}>➤</button>
      </form>
    </section>
  )}
  <button type="button" aria-expanded={chatOpen} disabled={publicPrelaunch} onClick={()=>setChatOpen(!chatOpen)} style={{display:"block",marginLeft:"auto",border:0,borderRadius:999,padding:"14px 19px",background:"#d9b66e",color:"#17130d",fontWeight:700,boxShadow:"0 5px 20px #0003"}}>
    {chatOpen?action("Close"):"✦ "+action("AI Stylist")}
  </button>
</div>
{savedLooks.length>0&&<section className="results"><div className="eyebrow">YOUR PRIVATE COLLECTION</div><h2>{action("Saved looks")}</h2><p>{premium?"Up to ten previews with test Premium.":"Up to three saved previews."} Stored in this browser, not in an online account. Remove them anytime. Select two to compare.</p>{comparison.length===2&&<div className="beforeAfter">{comparison.map(i=>savedLooks[i]&&<figure key={i}><img src={savedLooks[i].image} alt={savedLooks[i].name}/><figcaption>{savedLooks[i].name}</figcaption></figure>)}</div>}<div className="resultCards">{savedLooks.map((look,i)=><article key={i}><img src={look.image} alt={look.name} style={{width:"100%",borderRadius:12}}/><h4>{look.name}</h4><div className="lookActions"><button className="secondary" type="button" onClick={()=>compareLook(i)} aria-pressed={comparison.includes(i)}>{comparison.includes(i)?action("Selected"):ui.compare}</button><button className="secondary" type="button" onClick={()=>removeLook(i)}>{ui.remove}</button></div></article>)}</div></section>}
<section className="how-it-works">
  <div className="eyebrow">{pick("THE PERSONAL STUDIO","TVOJ LIČNI STUDIO","DEIN PERSÖNLICHES STUDIO")}</div>
  <h2>
    {pick("Your next look","Tvoja nova frizura","Dein neuer Look")}
    <br />
    <em>{pick("starts here.","počinje ovde.","beginnt hier.")}</em>
  </h2>

  <div className="resultCards">
    <article>
      <h4>01 — {pick("Add your photo","Dodaj fotografiju","Foto hinzufügen")}</h4>
      <p>{pick("Upload a clear photo and choose your hair characteristics. No writing needed.","Dodaj jasnu fotografiju i izaberi karakteristike kose. Bez pisanja.","Lade ein klares Foto hoch und wähle deine Haareigenschaften. Kein Text nötig.")}</p>
    </article>
    <article>
      <h4>02 — {action("AI Stylist")}</h4>
      <p>{pick("A personal recommendation based on your photo, hair and routine.","Lična preporuka prema fotografiji, kosi i tvojoj rutini.","Persönliche Empfehlung anhand deines Fotos, deiner Haare und Routine.")}</p>
    </article>
    <article>
      <h4>03 — {pick("Photo try-on","Isprobavanje na slici","Foto-Anprobe")}</h4>
      <p>{pick("AI-generated preview, not a guaranteed salon result. Compare with your original photo before deciding.","AI prikaz, ne garantovani rezultat kod frizera. Uporedi sa originalnom fotografijom pre odluke.","KI-Vorschau, kein garantiertes Salonergebnis. Vergleiche sie vor deiner Entscheidung mit dem Originalfoto.")}</p>
    </article>
  </div>

  <div style={{textAlign:"center",padding:"40px 20px"}}>
    <h2>{t.title}</h2>
    <a className="primary" href="#scanner">
      {t.start} ✦
    </a>
  </div>
</section>
    <footer><InstallApp/><a className="brand" href="#">style<span>muse</span><i>.</i></a><p>{t.nav}</p><a className="pricingNavLink" href="/pricing">{ui.plans} ✦</a><p><a href="/privacy">{ui.photoData}</a> · <a href="/account">{ui.account}</a></p><p><a href="mailto:getstylemuse@gmail.com">getstylemuse@gmail.com</a></p><LegalLinks/><small>© 2026 StyleMuse · AI styling previews</small></footer>
 </main>
}
