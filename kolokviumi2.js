/* Kolokviumi 2: memory expansion, Hamming (7 bits), I/O, cache and virtual memory, mock exam.
   Loaded before app.js. Helpers such as pick, R, MCQ and $ live in app.js and are only used
   inside functions, which run after app.js has loaded. */
'use strict';

// ---------- pure calculations (covered by tests/kolokviumi2.test.js) ----------
const GUARDS = { P1: [3, 5, 7], P2: [3, 6, 7], P4: [5, 6, 7] };

// '1011' -> { box: {1..7}, code: '0110011' }
function hamming7(data) {
  const box = { 3: +data[0], 5: +data[1], 6: +data[2], 7: +data[3] };
  for (const [name, boxes] of Object.entries(GUARDS)) box[+name[1]] = boxes.reduce((s, b) => s + box[b], 0) % 2;
  return { box, code: [1, 2, 3, 4, 5, 6, 7].map(b => box[b]).join('') };
}

// chip (loc x bits) -> memory (loc x bits), where only one of the two dimensions grows
function expandMemory(chipLoc, chipBits, memLoc, memBits) {
  const horizontal = memBits > chipBits;
  const chips = horizontal ? memBits / chipBits : memLoc / chipLoc;
  const step = horizontal ? chipBits : chipLoc;
  const ranges = Array.from({ length: chips }, (_, i) => [i * step, (i + 1) * step - 1]);
  return { type: horizontal ? 'Horizontal' : 'Vertikal', chips, ranges };
}

// ---------- small helpers ----------
const sizeName = n => n >= 1024 ? n / 1024 + 'K' : String(n);
const memName = (loc, bits) => `${sizeName(loc)} x ${bits}`;
const TYPE_OPTS = ['Horizontal', 'Vertikal'];

// Draws every item once, in random order, before any item repeats
const decks = {};
function draw(key, bank) {
  if (!decks[key] || !decks[key].length) decks[key] = shuffle(bank);
  return decks[key].pop();
}
const mcqGen = (key, bank) => ({ name: 'Teori: zgjedhje', theory: true, gen() { const [q, a, wrong, why] = draw(key + '-mcq', bank); return MCQ(q, a, wrong, `<b>${a}</b>. ${why}${lessonLink(key, q)}`); } });
const shortGen = (key, bank) => ({ name: 'Teori: përgjigje e shkurtër', theory: true, gen() { const [q, a] = draw(key + '-short', bank); return { q: `${q} <span class="hint">(1–2 fjali)</span>`, type: 'self', sol: a + lessonLink(key, q) }; } });
const readAll = bank => `<details class="read"><summary>Lexo të gjitha pyetjet me përgjigje (${bank.length})</summary>${bank.map(([q, a]) => `<p><b>${q}</b><br>${a}</p>`).join('')}</details>`;

// ---------- theory: short answers [question, model answer] ----------
// The first items of cache, io and ham are the 8 questions of the preparation PDF, in its order.
const SHORT = {
  mem: [
    ['Çfarë është zgjerimi i memories dhe pse e bëjmë?', 'Lidhim disa çipa të vegjël bashkë për të ndërtuar një memorie më të madhe. E bëjmë sepse çipat që kemi janë më të vegjël se memoria që na duhet.'],
    ['Cili është dallimi mes zgjerimit horizontal dhe vertikal?', 'Te horizontali rriten bitet e çdo lokacioni, kurse lokacionet mbeten njësoj. Te vertikali rritet numri i lokacioneve, kurse bitet mbeten njësoj.'],
    ['Çfarë do të thotë 128 x 4?', 'Çipi ka 128 lokacione dhe çdo lokacion ka 4 bit.'],
    ['Si i gjejmë sa çipa duhen?', 'Horizontal: bitet që duam pjesëtuar me bitet e çipit. Vertikal: lokacionet që duam pjesëtuar me lokacionet e çipit.'],
    ['Sa çipa punojnë njëherësh te secili zgjerim?', 'Te horizontali punojnë të gjithë, sepse e njëjta adresë shkon te çdo çip dhe secili jep një pjesë të biteve. Te vertikali punon vetëm një: ai që e ka adresën.'],
    ['Çfarë bën dekoderi te zgjerimi vertikal?', 'Merr bitet e tepërta të adresës (p.sh. A9 A8) dhe ndez vetëm një çip. Bitet e tjera zgjedhin lokacionin brenda atij çipi.'],
    ['Çfarë është adresa e një lokacioni?', 'Është numri i lokacionit. Me të gjendet vendi në memorie ku ruhen bitet.'],
  ],
  ham: [
    ['Pse bitet e kontrollit te Hamming vendosen në pozitat 1, 2, 4?', 'Sepse 1, 2 dhe 4 janë si monedha: me to formohet çdo numër nga 1 deri 7. Kutitë që janë vetëm një monedhë bëhen roje, dhe çdo roje ruan kutitë ku përdoret monedha e saj.'],
    ['Çfarë është kodi i Hammingut?', 'Një metodë që mbron bitet kur dërgohen ose ruhen. Shtohen bit kontrolli që e ndihmojnë marrësin të gjejë dhe të rregullojë një bit të gabuar.'],
    ['Çfarë është biti i kontrollit (parity bit)?', 'Një bit i shtuar që kontrollon një grup bitesh të tjerë. Te detyrat tona janë tre: P1, P2 dhe P4.'],
    ['Çfarë do të thotë pariteti çift?', 'Numri i njëshave në çdo grup, bashkë me rojen, duhet të jetë çift. Nëse njëshat janë tek, roja bëhet 1; nëse janë çift, roja bëhet 0.'],
    ['Pse marrësi nuk e vëren gabimin pa bitet e kontrollit?', 'Sepse një bit i ndryshuar jep prapë një varg që duket normal. P.sh. dërgohet 1011 dhe arrin 1001, por asgjë nuk tregon se është gabim.'],
    ['Cilat kuti ruan secila roje?', 'P1 ruan 1, 3, 5, 7. P2 ruan 2, 3, 6, 7. P4 ruan 4, 5, 6, 7.'],
    ['Ku përdoret kodi i Hammingut?', 'Te memoria RAM e serverëve (ECC) dhe te dërgimi i të dhënave në rrjet ose nga satelitët.'],
  ],
  io: [
    ['Çfarë bën moduli I/O?', 'Është ndërmjetësi mes CPU-së dhe pajisjes. Përkthen komandat, i ruan të dhënat përkohësisht në buffer dhe raporton statusin READY, BUSY ose ERROR.'],
    ['Cilat janë tri linjat e bus-it dhe çfarë mbart secila?', 'Data bus mbart vetë të dhënat, address bus mbart adresën ku shkojnë, dhe control bus mbart komandën Read ose Write.'],
    ['Cilat janë tri teknikat e I/O? Cila e harxhon më shumë kohën e CPU-së?', 'Programmed I/O, Interrupt-driven I/O dhe DMA. Më shumë kohë harxhon Programmed I/O, sepse CPU rri duke pyetur a mbaroi pajisja (busy waiting).'],
    ['Pse CPU nuk flet direkt me pajisjet?', 'Pajisjet janë shumë më të ngadalta se CPU, secila ka „gjuhën“ e vet dhe rregullat e veta. Prandaj mes tyre vendoset moduli I/O.'],
    ['Çfarë është një interrupt?', 'Një sinjal që pajisja i dërgon CPU-së kur ka mbaruar. CPU ndalet pak, e trajton, pastaj vazhdon aty ku ishte.'],
    ['Çfarë është DMA dhe kur përdoret?', 'Një modul që i kalon të dhënat direkt në RAM, pa CPU-në, dhe dërgon një interrupt në fund. Përdoret për transferime të mëdha, si file, video dhe disk.'],
    ['Çfarë është busy waiting?', 'CPU e pyet pajisjen pa pushim „Mbarove?“ dhe gjatë kësaj kohe nuk bën punë të dobishme. Ndodh te Programmed I/O.'],
    ['Cili është dallimi mes memory-mapped I/O dhe isolated I/O?', 'Te memory-mapped pajisja ka adresë si RAM-i dhe përdoren të njëjtat instruksione (lw, sw). Te isolated pajisjet kanë adresa të veçanta dhe instruksione të veçanta, p.sh. IN dhe OUT. <span class="hint">(Leksioni 12 e shpjegon ndryshe: hapësira e adresave është e njëjtë dhe një linjë komande tregon nëse adresa është e memories apo e I/O.)</span>'],
    ['Çfarë është driver-i?', 'Një program i vogël që i përkthen komandat e sistemit operativ për një pajisje të caktuar, p.sh. për një printer.'],
    ['Çfarë bën sistemi operativ për I/O?', 'Përdor driver-at, e fsheh ndërlikimin nga programet, menaxhon buffer-at, vendos radhën e kërkesave dhe mbron pajisjet nga përdorimi pa leje.'],
    ['Çfarë është buffer-i dhe pse duhet?', 'Një zonë ku të dhënat ruhen përkohësisht derisa pala tjetër të jetë gati. Balancon shpejtësitë e ndryshme.'],
    ['Cilat janë funksionet e modulit I/O?', 'Kontrolli dhe koordinimi në kohë, komunikimi me CPU-në, komunikimi me pajisjen, ruajtja e përkohshme e të dhënave (buffering) dhe zbulimi i gabimeve.'],
    ['Çfarë i tregon CPU kontrollerit të DMA-së para transferimit?', 'Nëse kërkohet Read apo Write, adresën e pajisjes I/O, adresën e fillimit në memorie dhe sa bajt do të kalojnë.'],
    ['Çfarë bën CPU kur merr një interrupt?', 'E ruan gjendjen (PC dhe regjistrat), ekzekuton rutinën e sistemit operativ që e trajton interrupt-in, pastaj e rikthen gjendjen dhe vazhdon programin.'],
    ['Pse DMA është më e mirë se interrupt-et për blloqe të mëdha të dhënash?', 'Me interrupt-e CPU ndërhyn në çdo transferim. Me DMA ajo jep vetëm komandën në fillim dhe njoftohet një herë në fund.'],
  ],
  cache: [
    ['Çfarë është memoria cache dhe pse përdoret?', 'Një memorie e vogël dhe shumë e shpejtë mes CPU-së dhe RAM-it. Mban kopje të të dhënave që përdoren shpesh, që CPU të mos presë RAM-in çdo herë.'],
    ['Çfarë është hit dhe çfarë është miss?', 'Hit: e dhëna që kërkon CPU gjendet në cache. Miss: nuk gjendet, prandaj duhet marrë nga niveli tjetër, p.sh. RAM-i, dhe kjo zgjat më shumë.'],
    ['Cili është dallimi mes direct mapping dhe fully associative?', 'Te direct mapping çdo bllok i RAM-it ka vetëm një vend të mundshëm në cache. Te fully associative blloku mund të vendoset kudo, por kërkimi është më i shtrenjtë sepse krahasohen të gjitha vendet.'],
    ['Çfarë është page fault dhe çfarë bën TLB?', 'Page fault ndodh kur faqja e kërkuar nuk është në RAM dhe sistemi operativ duhet ta sjellë nga disku. TLB ruan përkthimet e fundit nga adresa virtuale në adresë fizike, që përkthimi të jetë i shpejtë.'],
    ['Çfarë është memoria virtuale?', 'Një teknikë ku çdo program sheh hapësirën e vet të adresave, edhe më të madhe se RAM-i. Faqet që nuk nxihen në RAM mbahen në disk.'],
    ['Çfarë është page table?', 'Një tabelë që tregon në cilën kornizë (frame) të RAM-it ndodhet çdo faqe virtuale. Përdoret për përkthimin e adresave.'],
    ['Pse funksionon cache-i? Shpjego lokalitetin.', 'Lokaliteti kohor: e dhëna e përdorur tani ka gjasa të përdoret përsëri së shpejti. Lokaliteti hapësinor: ka gjasa të përdoren edhe të dhënat afër saj.'],
    ['Cili është problemi i direct mapping?', 'Dy blloqe që kanë të njëjtin vend në cache e nxjerrin njëri-tjetrin, edhe kur ka vende të tjera bosh. Kjo quhet conflict miss.'],
    ['Çfarë është set associative mapping?', 'Një zgjidhje e mesme: blloku shkon në një grup (set) të caktuar, por brenda grupit mund të zërë cilindo vend.'],
    ['Cili është dallimi mes cache miss dhe page fault?', 'Te cache miss e dhëna mungon në cache dhe merret nga niveli tjetër i memories. Te page fault faqja mungon në RAM dhe merret nga disku, prandaj është shumë më i ngadaltë.'],
    ['Çfarë janë hit rate dhe miss rate?', 'Hit rate është përqindja e aksesimeve që gjenden në cache. Miss rate = 1 − hit rate.'],
    ['Çfarë është blloku te cache dhe pse kopjohet i gjithë?', 'Është sasia më e vogël e të dhënave që zhvendoset mes dy niveleve. Kopjohet i gjithë sepse, nga lokaliteti hapësinor, së shpejti mund të duhen edhe të dhënat afër.'],
    ['Si e di cache-i direct mapped nëse ka hit?', 'Shikon vendin e caktuar për atë bllok: valid bit duhet të jetë 1 dhe tag-u duhet të përputhet me tag-un e adresës. Përndryshe është miss.'],
    ['Cilat janë përparësia dhe mangësia e direct mapping?', 'Përparësia: është i lirë, sepse kontrollohet vetëm një vend. Mangësia: dy blloqe me të njëjtin vend zëvendësojnë vazhdimisht njëri-tjetrin.'],
    ['Cilat janë përparësia dhe mangësia e fully associative?', 'Përparësia: blloku vendoset kudo, prandaj nuk ka konflikt për një vend të vetëm. Mangësia: duhet harduer i shtrenjtë që i krahason të gjitha vendet në paralel.'],
    ['Pse fully associative ka nevojë për algoritëm zëvendësimi, kurse direct mapping jo?', 'Te fully associative, kur cache-i është plot, duhet zgjedhur cili bllok hiqet. Te direct mapping blloku ka vetëm një vend, prandaj nuk ka çfarë të zgjidhet.'],
    ['Cili është dallimi mes adresës virtuale dhe adresës fizike?', 'Adresa virtuale është ajo që gjeneron CPU për programin. Adresa fizike është vendi real në memorien kryesore.'],
    ['Cili është dallimi mes faqes (page) dhe page frame?', 'Faqja është bllok i memories virtuale, kurse page frame është bllok i memories fizike. Të dyja kanë të njëjtën madhësi.'],
    ['Çfarë ndodh hap pas hapi kur ka page fault?', 'Valid bit në page table është 0, prandaj kontrolli i kalon sistemit operativ. Ai e sjell faqen nga disku (duke hequr një tjetër nëse duhet), e përditëson page table dhe instruksioni riniset.'],
    ['Pse e shpejton TLB punën?', 'Pa TLB çdo aksesim kërkon dy hyrje në memorie: një për page table dhe një për të dhënën. TLB është si cache për page table brenda procesorit, prandaj e para shpesh nuk duhet.'],
  ],
};

// ---------- theory: multiple choice [question, correct, wrong options, explanation] ----------
const CHOICE = {
  mem: [
    ['Çfarë rritet te zgjerimi horizontal?', 'Numri i biteve në çdo lokacion', ['Numri i lokacioneve', 'Shpejtësia e çipit', 'Numri i adresave'], 'Lokacionet mbeten njësoj, çdo lokacion bëhet më i gjerë.'],
    ['Çfarë rritet te zgjerimi vertikal?', 'Numri i lokacioneve', ['Numri i biteve në çdo lokacion', 'Madhësia e një çipi', 'Shpejtësia e memories'], 'Bitet mbeten njësoj, shtohen adresa të reja.'],
    ['Te 128 x 4, çfarë tregon numri 4?', 'Sa bit ka çdo lokacion', ['Sa çipa kemi', 'Sa lokacione ka çipi', 'Sa bit ka adresa'], '128 janë lokacionet, 4 janë bitet e secilit.'],
    ['Sa çipa punojnë njëherësh te zgjerimi horizontal?', 'Të gjithë', ['Vetëm një', 'Gjysma', 'Asnjë, derisa dekoderi t’i ndezë me radhë'], 'E njëjta adresë shkon te të gjithë çipat dhe secili jep një pjesë të biteve.'],
    ['Sa çipa punojnë njëherësh te zgjerimi vertikal?', 'Vetëm një', ['Të gjithë', 'Dy', 'Gjysma'], 'Punon vetëm çipi që e ka adresën e kërkuar.'],
    ['Kush e zgjedh çipin te zgjerimi vertikal?', 'Dekoderi', ['Data bus', 'Biti i paritetit', 'Buffer-i'], 'Dekoderi merr bitet e tepërta të adresës dhe ndez një çip.'],
    ['Nga 256 x 8 në 1024 x 8. Cili zgjerim është?', 'Vertikal', ['Horizontal', 'Të dy bashkë', 'Asnjëri'], 'Bitet janë njësoj (8), ndryshojnë lokacionet.'],
    ['Për çfarë shërbejnë bitet e adresës që nuk shkojnë te dekoderi?', 'Zgjedhin lokacionin brenda çipit', ['Zgjedhin çipin', 'Mbartin të dhënat', 'Kontrollojnë gabimet'], 'P.sh. A0–A7 zgjedhin njërin nga 256 lokacionet.'],
  ],
  ham: [
    ['Në cilat kuti vendosen rojet te kodi me 7 bit?', '1, 2, 4', ['1, 2, 3', '3, 5, 7', '5, 6, 7'], 'Janë kutitë që shkruhen me një monedhë të vetme.'],
    ['Në cilat kuti vendosen të dhënat?', '3, 5, 6, 7', ['1, 2, 4, 7', '4, 5, 6, 7', '1, 3, 5, 7'], 'Janë kutitë që mbeten pas rojeve 1, 2, 4.'],
    ['Cilat kuti ruan P1?', '1, 3, 5, 7', ['2, 3, 6, 7', '4, 5, 6, 7', '1, 2, 4, 7'], 'Janë kutitë ku përdoret monedha 1.'],
    ['Cilat kuti ruan P2?', '2, 3, 6, 7', ['1, 3, 5, 7', '4, 5, 6, 7', '2, 4, 6, 7'], 'Janë kutitë ku përdoret monedha 2.'],
    ['Cilat kuti ruan P4?', '4, 5, 6, 7', ['1, 3, 5, 7', '2, 3, 6, 7', '1, 2, 3, 4'], 'Janë kutitë ku përdoret monedha 4.'],
    ['Kutitë e rojes kanë vlerat 1, 1, 1. Sa bëhet roja?', '1', ['0', '3', '7'], 'Tre njësha janë tek, prandaj roja shton një njësh që të bëhen çift.'],
    ['Kutitë e rojes kanë vlerat 0, 0, 0. Sa bëhet roja?', '0', ['1', '3', 'Nuk mund të gjendet'], 'Zero njësha është numër çift.'],
    ['Me cilat monedha shkruhet kutia 6?', '4 + 2', ['4 + 1', '2 + 1', '4 + 2 + 1'], 'Prandaj kutinë 6 e ruajnë P4 dhe P2, por jo P1.'],
    ['Sa bit ka kodi i plotë për 4 bit të dhënash?', '7', ['4', '3', '8'], '4 bit të dhënash dhe 3 roje.'],
  ],
  io: [
    ['Cila linjë e bus-it mbart komandën Read ose Write?', 'Control bus', ['Data bus', 'Address bus', 'I/O modul'], 'Data = çfarë, address = ku, control = çfarë të bëjë.'],
    ['Printeri sapo filloi të printojë 50 faqe. Çfarë statusi raporton moduli?', 'BUSY', ['READY', 'ERROR', 'WRITE'], 'Printeri është i zënë.'],
    ['Te cila teknikë CPU pyet vazhdimisht „Mbarove?“', 'Programmed I/O', ['Interrupt-driven I/O', 'DMA', 'Isolated I/O'], 'Kjo quhet busy waiting.'],
    ['Sa interrupt merr CPU nga DMA për një transferim?', 'Një, në fund', ['Një për çdo bajt', 'Asnjë', 'Një për çdo sekondë'], 'DMA e njofton CPU-në kur mbaron i gjithë transferimi.'],
    ['Me cilën mënyrë CPU përdor të njëjtat lw dhe sw si për RAM-in?', 'Memory-mapped I/O', ['Isolated I/O', 'DMA', 'Programmed I/O'], 'Pajisja ka adresë si RAM-i. Përdoret edhe në MIPS.'],
    ['Ekrani me prekje është:', 'Input dhe output', ['Vetëm input', 'Vetëm output', 'As input, as output'], 'Shfaq figurën dhe merr prekjen.'],
    ['Cili bus është më i shpejtë?', 'Processor–Memory bus', ['I/O bus', 'Janë njësoj', 'Varet nga printeri'], 'Lidh CPU-në me RAM-in; I/O bus është më i ngadaltë.'],
    ['Lidhni një printer të ri dhe nuk printon. Çfarë mungon zakonisht?', 'Driver-i', ['DMA', 'Address bus', 'Cache'], 'Driver-i përkthen komandat e sistemit operativ për atë printer.'],
    ['Cila është radha nga CPU te pajisja?', 'CPU ↔ bus-i ↔ moduli I/O ↔ pajisja', ['CPU ↔ pajisja ↔ bus-i ↔ moduli I/O', 'CPU ↔ moduli I/O ↔ bus-i ↔ pajisja', 'Moduli I/O ↔ CPU ↔ pajisja ↔ bus-i'], 'CPU nuk flet kurrë direkt me pajisjen.'],
    ['Çfarë ndryshon nga Programmed I/O te DMA?', 'Sa kohë humb CPU', ['Pajisja bëhet më e shpejtë', 'RAM-i bëhet më i madh', 'Bus-i merr më shumë linja'], 'Pajisja nuk bëhet më e shpejtë, por CPU lirohet.'],
    ['Kush vendos radhën e kërkesave për disk?', 'Sistemi operativ', ['Address bus', 'Përdoruesi', 'Tastiera'], 'Ai menaxhon edhe buffer-at, driver-at dhe mbrojtjen.'],
    ['Çfarë ruan CPU para se ta trajtojë një interrupt?', 'PC dhe regjistrat', ['Të gjithë RAM-in', 'Vetëm adresën e printerit', 'Asgjë'], 'Kështu mund të vazhdojë programin aty ku ishte.'],
    ['Cila NUK është punë e modulit I/O?', 'Ekzekutimi i programit të përdoruesit', ['Ruajtja e përkohshme e të dhënave', 'Zbulimi i gabimeve', 'Komunikimi me CPU-në'], 'Programin e ekzekuton CPU.'],
    ['Cila NUK i duhet DMA-së nga CPU para transferimit?', 'Fjalëkalimi i përdoruesit', ['Adresa e fillimit në memorie', 'Numri i bajtëve', 'Read apo Write'], 'I duhet edhe adresa e pajisjes I/O.'],
  ],
  cache: [
    ['Ku ndodhet cache-i?', 'Mes CPU-së dhe RAM-it', ['Mes RAM-it dhe diskut', 'Brenda modulit I/O', 'Në hard disk'], 'Është më i vogël dhe më i shpejtë se RAM-i.'],
    ['CPU e gjen të dhënën në cache. Si quhet?', 'Hit', ['Miss', 'Page fault', 'Interrupt'], 'Nuk duhet të shkohet te RAM-i.'],
    ['Te direct mapping, në sa vende mund të vendoset një bllok?', 'Vetëm në një', ['Kudo', 'Në dy', 'Në asnjë'], 'Vendi caktohet nga numri i bllokut.'],
    ['Te fully associative, ku mund të vendoset një bllok?', 'Në cilindo vend të cache-it', ['Vetëm në një vend', 'Vetëm në vendin e parë', 'Vetëm në disk'], 'Prandaj duhet të krahasohen të gjitha vendet kur kërkohet.'],
    ['Kur ndodh page fault?', 'Kur faqja nuk është në RAM', ['Kur e dhëna nuk është në cache', 'Kur printeri është BUSY', 'Kur biti i paritetit është gabim'], 'Sistemi operativ e sjell faqen nga disku.'],
    ['Çfarë ruan TLB?', 'Përkthimet e fundit nga adresa virtuale në fizike', ['Bitet e paritetit', 'Programet e instaluara', 'Radhën e printimit'], 'Kështu nuk lexohet page table çdo herë.'],
    ['Cila radhë shkon nga më e shpejta te më e ngadalta?', 'Regjistrat, cache, RAM, disku', ['RAM, cache, regjistrat, disku', 'Disku, RAM, cache, regjistrat', 'Cache, regjistrat, disku, RAM'], 'Sa më afër CPU-së, aq më e shpejtë dhe më e vogël.'],
    ['Një program përdor të njëjtën variabël shumë herë me radhë. Cili lokalitet është?', 'Lokaliteti kohor', ['Lokaliteti hapësinor', 'Page fault', 'Direct mapping'], 'E njëjta e dhënë përdoret përsëri së shpejti.'],
    ['Kush e trajton page fault-in?', 'Sistemi operativ', ['Printeri', 'Dekoderi i çipave', 'Data bus'], 'Ai e gjen faqen në disk dhe e vendos në RAM.'],
    ['Hit rate është 95%. Sa është miss rate?', '5%', ['95%', '50%', '0%'], 'Miss rate = 1 − hit rate.'],
    ['Kur ka hit te direct mapping?', 'Kur valid bit është 1 dhe tag-u përputhet', ['Kur vetëm valid bit është 1', 'Kur vetëm tag-u përputhet', 'Kur cache-i është bosh'], 'Duhen të dy kushtet.'],
    ['Blloqet 0 dhe 4 kanë të njëjtin vend në cache dhe përdoren me radhë: 0, 4, 0, 4. Çfarë ndodh te direct mapping?', 'Zëvendësojnë vazhdimisht njëri-tjetrin', ['Të dy qëndrojnë në cache', 'Ndodh page fault çdo herë', 'Cache-i zgjerohet vetë'], 'Kjo është mangësia kryesore e direct mapping.'],
    ['Cila teknikë kërkon algoritëm zëvendësimi?', 'Fully associative', ['Direct mapping', 'Memory-mapped I/O', 'Asnjëra'], 'Te direct mapping blloku ka vetëm një vend të mundshëm.'],
    ['Cilën adresë gjeneron CPU kur përdoret memoria virtuale?', 'Adresën virtuale', ['Adresën fizike', 'Adresën e diskut', 'Numrin e çipit'], 'Pastaj ajo përkthehet në adresë fizike.'],
    ['Si quhen blloqet në të cilat ndahet memoria fizike?', 'Page frames', ['Pages', 'Tag-e', 'Buffer-a'], 'Faqet (pages) janë blloqet e memories virtuale.'],
    ['Valid bit në page table është 0. Çfarë do të thotë?', 'Faqja nuk është në memorien kryesore', ['Faqja është në RAM', 'Adresa është gabim', 'TLB është plot'], 'Gjenerohet page fault.'],
    ['Pa TLB, sa aksesime të memories duhen për një të dhënë?', 'Dy', ['Një', 'Asnjë', 'Dhjetë'], 'Një për page table dhe një për vetë të dhënën.'],
  ],
};

const SITUATIONS = [
  ['Kopjon një film 4 GB nga USB në kompjuter.', 'DMA', 'Transferim i madh; CPU mbetet e lirë.'],
  ['Shtyp një tast ndërsa shikon një video.', 'Interrupt', 'Tastiera e njofton CPU-në kur shtyp.'],
  ['Pajisje shumë e thjeshtë, CPU pyet pa pushim „gati?“', 'Programmed I/O', 'CPU pret (busy waiting).'],
  ['Disku lexon një file 800 MB direkt në RAM.', 'DMA', 'Të dhënat kalojnë në RAM pa CPU-në.'],
  ['Lëviz miun ndërsa një program po llogarit.', 'Interrupt', 'Miu dërgon sinjal dhe CPU ndalet vetëm pak.'],
  ['CPU nuk bën asgjë tjetër derisa pajisja të mbarojë.', 'Programmed I/O', 'CPU është e zënë duke pritur.'],
  ['CPU jep vetëm: çfarë, ku dhe sa. Pastaj merr një njoftim në fund.', 'DMA', 'DMA e bën vetë transferimin.'],
  ['CPU punon tjetër; printeri i dërgon sinjal kur mbaron një punë të vogël.', 'Interrupt', 'Është si zilja e derës.'],
];

// ---------- exercises ----------
// [chip loc, chip bits, memory loc, memory bits] from the slides, the preparation PDF and the extra sheets
const COURSE_TASKS = [
  [128, 4, 128, 16], [256, 8, 1024, 8], [1024, 8, 2048, 8], [256, 4, 256, 16], [512, 8, 2048, 8],
  [1024, 8, 1024, 16], [512, 8, 1024, 8], [512, 4, 512, 8],
];
function expansionExercise(horizontal, given) {
  let cl, cb, ml, mb;
  if (given) [cl, cb, ml, mb] = given;
  else {
    const f = pick([2, 4]);
    if (horizontal) { cl = ml = pick([128, 256, 512, 1024, 2048]); cb = pick([4, 8]); mb = cb * f; }
    else { cl = pick([128, 256, 512, 1024, 2048]); ml = cl * f; cb = mb = pick([4, 8, 16]); }
  }
  const x = expandMemory(cl, cb, ml, mb), h = x.type === 'Horizontal';
  const fields = [
    { label: 'Horizontal apo vertikal?', opts: TYPE_OPTS, answer: x.type },
    { label: 'Sa çipa duhen?', answer: x.chips },
    ...(h ? [{ label: 'Sa bit jep secili çip?', answer: cb }]
      : x.ranges.map((r, i) => ({ label: `Adresat e çipit ${i}`, range: r, placeholder: 'fillimi - fundi' }))),
  ];
  const sol = h
    ? `Lokacionet janë njësoj (${cl}), bitet rriten → <b>horizontal</b>.<br>Çipa: ${mb} / ${cb} = <b>${x.chips}</b>.<br>Secili çip jep <b>${cb} bit</b>: ${x.ranges.map((r, i) => `çipi ${i + 1} bitet ${r[0]}–${r[1]}`).join(', ')}.`
    : `Bitet janë njësoj (${cb}), lokacionet rriten → <b>vertikal</b>.<br>Çipa: ${ml} / ${cl} = <b>${x.chips}</b>.<br>${x.ranges.map((r, i) => `Çipi ${i}: <b>${r[0]} – ${r[1]}</b>`).join('<br>')}<br>Kontroll: çipi i fundit mbaron te ${ml} − 1 = ${ml - 1}.`;
  const hint = [cl, ml].filter((n, i, a) => n >= 1024 && a.indexOf(n) === i).map(n => `${sizeName(n)} = ${n}`).join(', ');
  return { q: `Zgjero memorien: <b>${memName(cl, cb)} → ${memName(ml, mb)}</b>${hint ? ` <span class="hint">(${hint})</span>` : ''}`, type: 'nums', fields, sol };
}

function decoderExercise() {
  const inside = R(7, 11), select = R(1, 3), cl = 2 ** inside, ml = cl * 2 ** select, b = pick([4, 8]);
  return {
    q: `Zgjerim vertikal: <b>${memName(cl, b)} → ${memName(ml, b)}</b>. Si ndahen bitet e adresës?`, type: 'nums',
    fields: [{ label: 'Bit adrese gjithsej', answer: inside + select }, { label: 'Bit brenda çipit', answer: inside }, { label: 'Bit për zgjedhjen e çipit', answer: select }],
    sol: `Memoria ka ${ml} = 2<sup>${inside + select}</sup> lokacione → <b>${inside + select} bit</b>.<br>Çipi ka ${cl} = 2<sup>${inside}</sup> lokacione → <b>${inside} bit</b>.<br>Mbeten ${inside + select} − ${inside} = <b>${select} bit</b> për ${2 ** select} çipa.`,
  };
}

function hammingExercise(data = R(1, 15).toString(2).padStart(4, '0')) {
  const { box, code } = hamming7(data);
  const row = f => [1, 2, 3, 4, 5, 6, 7].map(f).join('');
  const isGuard = b => [1, 2, 4].includes(b);
  const table = val => `<div class="scroll"><table><tr><th>Kutia</th>${row(b => `<th>${b}</th>`)}</tr><tr><th>Lloji</th>${row(b => `<td>${isGuard(b) ? 'P' + b : 'D'}</td>`)}</tr><tr><th>Biti</th>${row(b => `<td>${val(b)}</td>`)}</tr></table></div>`;
  return {
    q: `Kodo të dhënat <b class="mono">${data}</b> me kodin e Hammingut (paritet çift).${table(() => '&nbsp;')}`, type: 'nums',
    fields: [...Object.keys(GUARDS).map(p => ({ label: p, bin: true, answer: String(box[p[1]]) })), { label: 'Kodi i plotë (7 bit)', bin: true, answer: code }],
    sol: table(b => isGuard(b) ? `<b>${box[b]}</b>` : box[b]) + Object.entries(GUARDS).map(([p, bs]) => {
      const vals = bs.map(b => box[b]), n = vals.reduce((a, b) => a + b, 0);
      return `${p}: kutitë ${bs.join(', ')} → ${vals.join(', ')} → njësha: ${n} (${n % 2 ? 'tek' : 'çift'}) → <b>${box[p[1]]}</b>`;
    }).join('<br>') + `<br>Kodi: <b class="mono">${code}</b>`,
  };
}

function busExercise() {
  const n = R(2, 99), addr = R(1, 9) * 100;
  const [what, line, why] = pick([[`numrin ${n}`, 'Data bus', 'Mbart vetë të dhënat.'], [`adresën ${addr}`, 'Address bus', 'Tregon ku shkojnë të dhënat.'], ['komandën Write', 'Control bus', 'Tregon çfarë të bëhet.']]);
  return MCQ(`CPU shkruan numrin ${n} në RAM, te adresa ${addr}. Cila linjë mbart <b>${what}</b>?`, line, ['Data bus', 'Address bus', 'Control bus'].filter(x => x !== line), `<b>${line}</b>. ${why}`);
}

// ---------- mock exam ----------
// original = true gives exactly the tasks of the preparation PDF
function buildMock(original) {
  const theory = original
    ? [...SHORT.cache.slice(0, 4), ...SHORT.io.slice(0, 3), SHORT.ham[0]]
    : [...shuffle(SHORT.cache).slice(0, 4), ...shuffle(SHORT.io).slice(0, 3), pick(SHORT.ham)];
  return {
    exercises: original
      ? [expansionExercise(true, [256, 4, 256, 16]), expansionExercise(false, [512, 8, 2048, 8]), hammingExercise('0110')]
      : [expansionExercise(true), expansionExercise(false), hammingExercise()],
    theory,
  };
}

function renderMock(L, original = true) {
  const { exercises, theory } = buildMock(original);
  const total = exercises.length + theory.length;
  $('#main').innerHTML = `<span class="hint">${L.week}</span><h1>${L.title}</h1>
    <p class="sub">${original ? 'Detyrat dhe pyetjet e PDF-së së përgatitjes.' : 'Version i ri: numra dhe pyetje të tjera, me të njëjtën strukturë.'} Çdo detyrë ose pyetje vlen 1 pikë. Te detyrat duhen të gjitha fushat e sakta.</p>
    <h2>Detyra</h2>
    ${exercises.map((ex, i) => `<section class="card"><div class="q"><b>${i + 1}.</b> ${ex.q}</div>${ex.fields.map((f, k) => fieldRow(f, `m${i}_${k}`)).join('')}<div class="fb" id="mfb${i}" role="status"></div><div class="sol" id="msol${i}"><b>Zgjidhja:</b><br>${ex.sol}</div></section>`).join('')}
    <h2>Pyetje teorike</h2><p class="sub">Përgjigju me një ose dy fjali.</p>
    ${theory.map(([q, a], i) => `<section class="card"><label class="q" for="t${i}"><b>${exercises.length + i + 1}.</b> ${q}</label><textarea id="t${i}" class="short"></textarea>
      <div class="sol" id="tsol${i}"><b>Përgjigjja model:</b><br>${a}<div class="row" role="group" aria-label="Vlerëso përgjigjen"><button class="btn ghost" data-t="${i}" data-ok="1" aria-pressed="false">E saktë</button><button class="btn ghost" data-t="${i}" data-ok="0" aria-pressed="false">Jo e saktë</button></div></div></section>`).join('')}
    <div class="card"><div id="mres" role="status">Kur të mbarosh, dorëzoje. Detyrat kontrollohen vetë, teorinë e vlerëson ti.</div>
    <div class="row"><button class="btn" id="msubmit">Dorëzo</button><button class="btn ghost" id="mnew">Version i ri</button>${original ? '' : '<button class="btn ghost" id="morig">Versioni i PDF-së</button>'}</div></div>`;

  let exOk = 0, warned = false;
  const grades = {};
  const showResult = () => {
    const left = theory.length - Object.keys(grades).length;
    const ok = exOk + Object.values(grades).reduce((a, b) => a + b, 0);
    $('#mres').innerHTML = left
      ? `Detyrat: <b>${exOk} / ${exercises.length}</b>. Vlerëso edhe ${left} përgjigje teorike më lart për rezultatin e plotë.`
      : `Rezultati: <b>${ok} / ${total}</b> (detyra ${exOk} / ${exercises.length}, teori ${ok - exOk} / ${theory.length}).`;
    if (!left) { store[L.id] = { ok, tot: total }; save(); renderNav(); renderScore(); }
  };
  $('#msubmit').onclick = () => {
    const inputs = [...document.querySelectorAll('#main input, #main select, #main textarea')];
    const blank = inputs.filter(el => !el.value.trim()).length;
    if (blank && !warned) { warned = true; $('#mres').textContent = `Ke ${blank} fusha bosh. Plotësoji, ose shtyp Dorëzo përsëri.`; return; }
    exercises.forEach((ex, i) => {
      const ok = ex.fields.map((f, k) => markField(f, `m${i}_${k}`)).every(Boolean);
      if (ok) exOk++;
      $(`#mfb${i}`).className = 'fb ' + (ok ? 'ok' : 'bad');
      $(`#mfb${i}`).textContent = ok ? '✔ Saktë!' : '✘ Fushat me të kuqe janë gabim.';
      $(`#msol${i}`).classList.add('show');
    });
    theory.forEach((_, i) => $(`#tsol${i}`).classList.add('show'));
    inputs.forEach(el => el.disabled = true);
    $('#msubmit').disabled = true;
    showResult();
  };
  document.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
    grades[b.dataset.t] = +b.dataset.ok;
    document.querySelectorAll(`[data-t="${b.dataset.t}"]`).forEach(x => x.setAttribute('aria-pressed', x === b));
    showResult();
  });
  const restart = o => { renderMock(L, o); window.scrollTo(0, 0); };
  $('#mnew').onclick = () => restart(false);
  if (!original) $('#morig').onclick = () => restart(true);
}

// ---------- sections shown in the menu ----------
const K2_SECTIONS = [
  {
    id: 'k2-meso', week: 'Kolokviumi 2', title: 'Mëso për kolokviumin', render: renderLearn,
    desc: 'I gjithë materiali për të lexuar, i ndarë në 5 pjesë',
  },
  {
    id: 'k2-provim', week: 'Kolokviumi 2', title: 'Provo kolokviumin', render: renderMock,
    desc: '8 pyetje teorike dhe 3 detyra, si në PDF-në e përgatitjes',
  },
  {
    id: 'k2-memoria', week: 'Kolokviumi 2', title: 'Zgjerimi i memories',
    desc: 'Horizontal, vertikal, numri i çipave, adresat, dekoderi',
    cheat: `<div class="scroll"><table><tr><th></th><th>Horizontal</th><th>Vertikal</th></tr>
      <tr><th>Çfarë rritet?</th><td>bitet</td><td>lokacionet</td></tr>
      <tr><th>Sa çipa?</th><td>bitet që duam / bitet e çipit</td><td>lokacionet që duam / lokacionet e çipit</td></tr>
      <tr><th>Sa punojnë njëherësh?</th><td>të gjithë</td><td>vetëm një</td></tr></table></div>
      <ul><li><b>128 x 4</b> = 128 lokacione, secili me 4 bit.</li>
      <li>Adresat te vertikali: fillimi = ku mbaroi çipi para tij + 1, fundi = fillimi + lokacionet e çipit − 1.</li>
      <li>Bitet e tepërta të adresës shkojnë te <b>dekoderi</b>, që ndez vetëm një çip.</li>
      <li>1K = 1024, 2K = 2048.</li></ul>${readAll(SHORT.mem)}`,
    gens: [mcqGen('mem', CHOICE.mem), shortGen('mem', SHORT.mem),
      { name: 'Detyrë: zgjerimi', gen: () => Math.random() < 0.5 ? expansionExercise(null, draw('mem-course', COURSE_TASKS)) : expansionExercise(pick([true, false])) },
      { name: 'Detyrë: bitet e adresës', gen: decoderExercise }],
  },
  {
    id: 'k2-hamming', week: 'Kolokviumi 2', title: 'Kodi i Hammingut (7 bit)',
    desc: 'Pse 1, 2, 4, pariteti çift, kodimi i 4 biteve',
    cheat: `<div class="scroll"><table><tr><th>Kutia</th><th>1</th><th>2</th><th>3</th><th>4</th><th>5</th><th>6</th><th>7</th></tr>
      <tr><th>Lloji</th><td>P1</td><td>P2</td><td>D</td><td>P4</td><td>D</td><td>D</td><td>D</td></tr></table></div>
      <ul><li>Të dhënat shkojnë me radhë te kutitë <b>3, 5, 6, 7</b>.</li>
      <li><b>P1</b> lexon 3, 5, 7. <b>P2</b> lexon 3, 6, 7. <b>P4</b> lexon 5, 6, 7.</li>
      <li>Numëro njëshat: <b>tek → 1</b>, <b>çift → 0</b>.</li>
      <li>Monedhat 1, 2, 4: kutia 6 = 4 + 2, prandaj e ruajnë P4 dhe P2.</li>
      <li>Shembull: 1011 → <b class="mono">0110011</b>.</li></ul>${readAll(SHORT.ham)}`,
    gens: [mcqGen('ham', CHOICE.ham), shortGen('ham', SHORT.ham), { name: 'Detyrë: kodimi', gen: () => hammingExercise() }],
  },
  {
    id: 'k2-io', week: 'Kolokviumi 2', title: 'Sistemi I/O',
    desc: 'Moduli I/O, bus-i, tri teknikat, roli i sistemit operativ',
    cheat: `<ul><li>Rruga: <b>CPU ↔ bus-i ↔ moduli I/O ↔ pajisja</b>.</li>
      <li><b>Moduli I/O</b>: përkthen, mban buffer, raporton READY / BUSY / ERROR.</li>
      <li><b>Bus-i</b>: data = çfarë, address = ku, control = çfarë të bëjë (Read / Write).</li>
      <li><b>Memory-mapped</b>: pajisja si RAM (lw / sw). <b>Isolated</b>: instruksione të veçanta (IN / OUT).<br><span class="hint">Leksioni 12 e shpjegon ndryshe isolated: e njëjta hapësirë adresash, dhe një linjë komande tregon nëse adresa është e memories apo e I/O.</span></li>
      <li><b>Sistemi operativ</b>: driver, buffer, radha e kërkesave, mbrojtja.</li></ul>
      <div class="scroll"><table><tr><th>Teknika</th><th>Pica</th><th>CPU</th></tr>
      <tr><th>Programmed I/O</th><td>rri te dera</td><td>pret (busy waiting)</td></tr>
      <tr><th>Interrupt</th><td>zilja</td><td>punon, pajisja e njofton</td></tr>
      <tr><th>DMA</th><td>korrieri me çelës</td><td>e lirë, një interrupt në fund</td></tr></table></div>${readAll(SHORT.io)}`,
    gens: [mcqGen('io', CHOICE.io), shortGen('io', SHORT.io),
      { name: 'Cila teknikë?', gen() { const [s, a, why] = draw('io-sit', SITUATIONS); return MCQ(`Cila teknikë I/O?<br><br><b>${s}</b>`, a, ['Programmed I/O', 'Interrupt', 'DMA'].filter(x => x !== a), `<b>${a}</b>. ${why}`); } },
      { name: 'Cila linjë e bus-it?', gen: busExercise }],
  },
  {
    id: 'k2-cache', week: 'Kolokviumi 2', title: 'Cache dhe memoria virtuale',
    desc: 'Hit dhe miss, mapping, page fault, TLB',
    cheat: `<p class="hint">Sipas leksioneve 10, 11-1 dhe 11-2.</p>
      <ul><li><b>Cache</b>: memorie e vogël dhe e shpejtë mes CPU-së dhe RAM-it.</li>
      <li><b>Hit</b> = gjendet në cache. <b>Miss</b> = nuk gjendet, merret nga niveli tjetër. Miss rate = 1 − hit rate.</li>
      <li><b>Direct mapping</b>: një vend i vetëm për çdo bllok. <b>Fully associative</b>: çdo vend.</li>
      <li>Hit te direct mapping = <b>valid bit 1</b> dhe <b>tag-u përputhet</b>.</li>
      <li><b>Memoria virtuale</b>: faqet që nuk janë në RAM mbahen në disk. Faqja (page) është bllok virtual, page frame është bllok fizik.</li>
      <li><b>Page fault</b>: faqja nuk është në RAM. <b>TLB</b>: ruan përkthimet e fundit virtuale → fizike.</li></ul>${readAll(SHORT.cache)}`,
    gens: [mcqGen('cache', CHOICE.cache), shortGen('cache', SHORT.cache)],
  },
];
