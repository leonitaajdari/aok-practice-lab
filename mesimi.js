/* "Mëso për kolokviumin": reading material for the Kolokviumi 2 questions.
   Loaded before kolokviumi2.js and app.js. Sources: the exercise slides and lectures 10, 11-1, 11-2, 12. */
'use strict';

// ---------- small building blocks ----------
const flow = (label, ...steps) => `<div class="flow" role="img" aria-label="${label}">${steps.map(s => `<span class="fbox">${s}</span>`).join('<span class="farrow" aria-hidden="true">→</span>')}</div>`;
const chipBoxes = (label, ...chips) => `<div class="chips" role="img" aria-label="${label}">${chips.map(([name, text]) => `<span class="fbox"><b>${name}</b><br>${text}</span>`).join('')}</div>`;
const tbl = (head, rows) => `<div class="scroll"><table><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${c}</td>` : `<th>${c}</th>`).join('')}</tr>`).join('')}</table></div>`;

// ---------- the five parts ----------
const LESSONS = [
  {
    id: 'mem', practice: 'k2-memoria', title: 'Zgjerimi i memories',
    body: `
      <h3>Çfarë është memoria?</h3>
      <p>Memoria është si një dollap me sirtarë. Çdo sirtar quhet <b>lokacion</b> dhe ka numrin e vet, <b>adresën</b>. Brenda çdo lokacioni ruhen disa <b>bit</b>. Me adresën gjendet vendi ku janë bitet.</p>
      <p>Memoria ndërtohet nga <b>çipa</b>. Shënimi <b>128 x 4</b> do të thotë: 128 lokacione, secili me 4 bit. Numri i parë janë gjithmonë lokacionet, i dyti bitet.</p>
      <h3>Pse e zgjerojmë?</h3>
      <p>Çipat që kemi janë më të vegjël se memoria që na duhet. Nuk bëjmë çip të ri, por lidhim disa çipa bashkë. Shiko çfarë ndryshon:</p>
      ${tbl(['', 'Horizontal', 'Vertikal'], [['Çfarë rritet?', 'bitet e çdo lokacioni', 'numri i lokacioneve'], ['Çfarë mbetet njësoj?', 'lokacionet', 'bitet'], ['Sa çipa?', 'bitet që duam / bitet e çipit', 'lokacionet që duam / lokacionet e çipit'], ['Sa punojnë njëherësh?', 'të gjithë', 'vetëm një']])}
      <h3>Zgjerimi horizontal: 128 x 4 → 128 x 16</h3>
      <p>Lokacionet janë njësoj (128), bitet rriten nga 4 në 16. Duhen 16 / 4 = <b>4 çipa</b>.</p>
      ${chipBoxes('Katër çipa njëri pranë tjetrit, secili jep 4 bit', ['Çipi 1', 'bitet 0–3'], ['Çipi 2', 'bitet 4–7'], ['Çipi 3', 'bitet 8–11'], ['Çipi 4', 'bitet 12–15'])}
      <p>E njëjta adresë shkon te të katër çipat. Të gjithë punojnë në të njëjtën kohë dhe secili jep 4 bit; bashkë japin 16.</p>
      <h3>Zgjerimi vertikal: 256 x 8 → 1024 x 8</h3>
      <p>Bitet janë njësoj (8), lokacionet rriten nga 256 në 1024. Duhen 1024 / 256 = <b>4 çipa</b>. Çdo çip merr një pjesë të adresave, me radhë:</p>
      ${tbl(['Çipi', 'Adresat', 'A9 A8'], [['Çipi 0', '0 – 255', '00'], ['Çipi 1', '256 – 511', '01'], ['Çipi 2', '512 – 767', '10'], ['Çipi 3', '768 – 1023', '11']])}
      <p><b>Si gjenden adresat:</b> fillimi = ku mbaroi çipi para tij + 1. Fundi = fillimi + lokacionet e çipit − 1. Kontrolli: çipi i fundit duhet të mbarojë te 1024 − 1 = 1023.</p>
      <h3>Kush e zgjedh çipin? Dekoderi</h3>
      <p>1024 = 2<sup>10</sup>, pra adresa ka 10 bit. Çipi ka 256 = 2<sup>8</sup> lokacione, pra i duhen vetëm 8 bit (A0–A7). Mbeten 2 bit, A9 dhe A8.</p>
      ${flow('Bitet e tepërta shkojnë te dekoderi, që ndez një çip', 'A9 A8', 'Dekoderi', 'ndez vetëm një çip')}
      <p>Bitet e tepërta i merr <b>dekoderi</b> dhe ndez vetëm një çip. Bitet e tjera, A0–A7, zgjedhin <b>lokacionin brenda çipit</b>. Me 2 çipa mjafton 1 bit, me 4 çipa duhen 2, me 8 çipa duhen 3.</p>`,
    know: ['128 x 4 = 128 lokacione, 4 bit secili.', 'Rriten bitet → horizontal. Rriten lokacionet → vertikal.', 'Horizontal: punojnë të gjithë çipat. Vertikal: vetëm një.', 'Dekoderi e zgjedh çipin me bitet e tepërta të adresës.', '1K = 1024, 2K = 2048.'],
  },
  {
    id: 'ham', practice: 'k2-hamming', title: 'Kodi i Hammingut',
    body: `
      <h3>Cili është problemi?</h3>
      <p>Kur bitet dërgohen ose ruhen, një bit mund të ndryshojë. Dërgohet 1011 dhe arrin 1001. Marrësi nuk e vëren, sepse 1001 duket si një varg normal.</p>
      <p><b>Kodi i Hammingut</b> shton disa <b>bit kontrolli</b> (parity bits). I quajmë <b>roje</b>. Me to marrësi mund ta gjejë dhe ta rregullojë një bit të gabuar. Përdoret te memoria RAM e serverëve (ECC) dhe te dërgimi i të dhënave në rrjet ose nga satelitët.</p>
      <h3>7 kuti: 4 të dhëna dhe 3 roje</h3>
      ${tbl(['Kutia', '1', '2', '3', '4', '5', '6', '7'], [['Lloji', 'P1', 'P2', 'D', 'P4', 'D', 'D', 'D']])}
      <p>Rojet zënë kutitë <b>1, 2, 4</b>. Të dhënat shkojnë me radhë te kutitë që mbeten: <b>3, 5, 6, 7</b>.</p>
      <h3>Pse pikërisht 1, 2, 4? Monedhat</h3>
      <p>Mendo se ke vetëm tri monedha: 1, 2 dhe 4. Me to paguan çdo shumë nga 1 deri 7, duke e përdorur secilën më së shumti një herë. Kutitë që janë vetëm një monedhë (1, 2, 4) bëhen roje. Çdo roje ruan kutitë ku përdoret monedha e saj.</p>
      ${tbl(['Kutia', 'Monedhat', 'Kush e ruan'], [['3', '2 + 1', 'P1, P2'], ['5', '4 + 1', 'P1, P4'], ['6', '4 + 2', 'P2, P4'], ['7', '4 + 2 + 1', 'P1, P2, P4']])}
      ${tbl(['Roja', 'Ruan kutitë', 'Për ta llogaritur lexon'], [['P1', '1, 3, 5, 7', '3, 5, 7'], ['P2', '2, 3, 6, 7', '3, 6, 7'], ['P4', '4, 5, 6, 7', '5, 6, 7']])}
      <h3>Pariteti çift</h3>
      <p>Në çdo grup, bashkë me rojen, numri i njëshave duhet të jetë <b>çift</b>. Numëro vetëm njëshat:</p>
      <ul><li><b>tek</b> (1 ose 3 njësha) → roja bëhet <b>1</b>. P.sh. 1, 1, 1 → 1.</li><li><b>çift</b> (0 ose 2 njësha) → roja bëhet <b>0</b>. P.sh. 0, 0, 0 → 0.</li></ul>
      <h3>Shembull i zgjidhur: 1011</h3>
      <ol>
        <li>Vizato 7 kuti dhe lëri bosh 1, 2, 4.</li>
        <li>Vendos 1, 0, 1, 1 te kutitë 3, 5, 6, 7.</li>
        <li>P1 lexon 3, 5, 7 → 1, 0, 1 → 2 njësha, çift → <b>0</b>.</li>
        <li>P2 lexon 3, 6, 7 → 1, 1, 1 → 3 njësha, tek → <b>1</b>.</li>
        <li>P4 lexon 5, 6, 7 → 0, 1, 1 → 2 njësha, çift → <b>0</b>.</li>
      </ol>
      ${tbl(['Kutia', '1', '2', '3', '4', '5', '6', '7'], [['Biti', '<b>0</b>', '<b>1</b>', '1', '<b>0</b>', '0', '1', '1']])}
      <p>Kodi që dërgohet: <b class="mono">0110011</b>.</p>`,
    know: ['Rojet: 1, 2, 4. Të dhënat: 3, 5, 6, 7.', 'P1 lexon 3, 5, 7. P2 lexon 3, 6, 7. P4 lexon 5, 6, 7.', 'Tek → 1, çift → 0.', 'Pse 1, 2, 4? Me to formohet çdo numër nga 1 deri 7.', '4 bit të dhënash + 3 roje = 7 bit.'],
  },
  {
    id: 'io', practice: 'k2-io', title: 'Sistemi I/O',
    body: `
      <h3>Input dhe output</h3>
      <p><b>Input</b> hyn në kompjuter (tastiera, miu, kamera). <b>Output</b> del prej tij (monitori, printeri, kufjet). Disa pajisje i bëjnë të dyja: ekrani me prekje shfaq figurën dhe merr prekjen, disku lexon dhe shkruan.</p>
      <h3>Moduli I/O</h3>
      <p>CPU nuk flet direkt me pajisjet. Ato janë shumë më të ngadalta, secila ka „gjuhën“ e vet dhe rregullat e veta. Prandaj mes tyre vendoset <b>moduli I/O</b>, si kamarieri mes teje dhe kuzhinës.</p>
      ${flow('Rruga nga CPU te pajisja', 'CPU', 'bus-i', 'moduli I/O', 'pajisja')}
      <ul>
        <li><b>Përkthen</b> komandat e CPU-së për pajisjen.</li>
        <li>Mban një <b>buffer</b>: një vend ku të dhënat ruhen përkohësisht derisa pala tjetër të jetë gati. Kështu balancohen shpejtësitë.</li>
        <li>Raporton <b>statusin</b>: READY (gati), BUSY (i zënë, p.sh. printeri po printon), ERROR (gabim).</li>
      </ul>
      <p>Në leksion funksionet numërohen kështu: kontrolli dhe koordinimi në kohë, komunikimi me CPU-në, komunikimi me pajisjen, buffering dhe zbulimi i gabimeve. Programin e përdoruesit e ekzekuton CPU, jo moduli.</p>
      <h3>Bus-i dhe tri linjat</h3>
      ${tbl(['Linja', 'Çfarë mbart', 'Si te posta'], [['Data bus', 'vetë të dhënat', 'pakoja'], ['Address bus', 'ku shkojnë', 'adresa në pako'], ['Control bus', 'komandën Read ose Write', '„merre“ ose „dorëzoje“']])}
      <p>Shembull: CPU shkruan numrin 7 në adresën 100. 7 shkon në data bus, 100 në address bus, Write në control bus.</p>
      <p>Bus-i <b>Processor–Memory</b> lidh CPU-në me RAM-in dhe është shumë i shpejtë. <b>I/O bus</b> lidh pajisjet dhe është më i ngadaltë.</p>
      <h3>Si e gjen CPU pajisjen?</h3>
      <ul>
        <li><b>Memory-mapped I/O:</b> pajisja ka adresë si RAM-i. CPU përdor të njëjtat instruksione, <b>lw</b> dhe <b>sw</b>. Kështu punon MIPS.</li>
        <li><b>Isolated I/O:</b> pajisjet kanë adresa të veçanta dhe instruksione të veçanta, p.sh. <b>IN</b> dhe <b>OUT</b>.</li>
      </ul>
      <p class="hint">Leksioni 12 e shpjegon ndryshe isolated I/O: hapësira e adresave është e njëjtë dhe një linjë komande tregon nëse adresa është e memories apo e I/O. Pyete asistenten cilin version e pret.</p>
      <h3>Tri teknikat: si e pret CPU pajisjen?</h3>
      <p>Ke porositur një picë:</p>
      ${tbl(['Teknika', 'Pica', 'CPU'], [['Programmed I/O', 'rri te dera dhe pret', 'nuk bën asgjë tjetër'], ['Interrupt', 'punon derisa bie zilja', 'punon, ndalet vetëm pak'], ['DMA', 'korrieri e fut vetë në frigorifer', 'pothuajse e lirë']])}
      <p><b>Programmed I/O.</b> CPU e jep komandën dhe pyet pa pushim „Mbarove?“. Kjo quhet <b>busy waiting</b>. E harxhon më shumë kohën e CPU-së; përdoret vetëm te pajisje shumë të thjeshta.</p>
      <p><b>Interrupt.</b> CPU e jep komandën dhe vazhdon punët e tjera. Kur pajisja mbaron, dërgon një <b>interrupt</b>, një sinjal „mbarova“. P.sh. kur shtyp një tast ose lëviz miun. Atëherë CPU:</p>
      <ol><li>e ruan gjendjen: <b>PC dhe regjistrat</b>;</li><li>ekzekuton rutinën e sistemit operativ që e trajton interrupt-in;</li><li>e rikthen gjendjen dhe vazhdon aty ku ishte.</li></ol>
      <p><b>DMA</b> (Direct Memory Access). Një modul i veçantë i kalon të dhënat direkt në RAM, pa CPU-në. CPU i tregon vetëm: Read apo Write, adresën e pajisjes, adresën e fillimit në memorie dhe sa bajt. Në fund merr <b>një interrupt të vetëm</b>, jo një për çdo bajt. Përdoret për transferime të mëdha: filma, file, disk.</p>
      <p><b>Kujdes:</b> pajisja nuk bëhet më e shpejtë. Ndryshon vetëm sa kohë humb CPU.</p>
      <h3>Roli i sistemit operativ</h3>
      <ul>
        <li>Përdor <b>driver-at</b>: programe të vogla që përkthejnë komandat e tij për një pajisje të caktuar. Printeri i ri nuk printon? Zakonisht mungon driver-i.</li>
        <li>E <b>fsheh ndërlikimin</b>: programi thërret vetëm print(file).</li>
        <li>Menaxhon <b>buffer-at</b> dhe vendos <b>radhën</b> e kërkesave, p.sh. për diskun.</li>
        <li><b>Mbron</b> pajisjet: asnjë program nuk i përdor pa leje.</li>
      </ul>`,
    know: ['Moduli I/O: përkthen, mban buffer, raporton READY / BUSY / ERROR.', 'Data = çfarë, address = ku, control = çfarë të bëjë.', 'Memory-mapped: lw / sw. Isolated: IN / OUT.', 'Programmed = pret te dera, interrupt = zilja, DMA = korrieri.', 'Më shumë kohë CPU harxhon Programmed I/O (busy waiting).', 'Në interrupt CPU ruan PC dhe regjistrat.'],
  },
  {
    id: 'cache', practice: 'k2-cache', title: 'Memoria cache',
    body: `
      <h3>Pse duhet cache-i?</h3>
      <p>CPU është shumë më e shpejtë se RAM-i dhe do ta priste çdo herë. <b>Cache</b> është një memorie e vogël dhe shumë e shpejtë <b>mes CPU-së dhe RAM-it</b>. Mban kopje të të dhënave që përdoren shpesh. Mendo një librari: librat që të duhen tani i mban në tavolinë, nuk i kthen çdo herë në raft.</p>
      ${flow('Nga memoria më e shpejtë te më e ngadalta', 'regjistrat', 'cache', 'RAM', 'disku')}
      <p>Majtas janë më të shpejtat dhe më të voglat, djathtas më të ngadaltat dhe më të mëdhatë.</p>
      <h3>Pse funksionon? Lokaliteti</h3>
      <ul>
        <li><b>Lokaliteti kohor:</b> ajo që u përdor tani, ka gjasa të përdoret përsëri së shpejti. P.sh. e njëjta variabël shumë herë me radhë.</li>
        <li><b>Lokaliteti hapësinor:</b> ka gjasa të duhen edhe të dhënat afër saj.</li>
      </ul>
      <p>Prandaj në cache nuk kopjohet një bajt i vetëm, por një <b>bllok</b> i tërë. Blloku është sasia më e vogël që zhvendoset mes dy niveleve.</p>
      <h3>Hit dhe miss</h3>
      <ul>
        <li><b>Hit:</b> e dhëna gjendet në cache.</li>
        <li><b>Miss:</b> nuk gjendet. Merret nga niveli tjetër, p.sh. RAM-i, dhe kjo zgjat më shumë.</li>
        <li><b>Hit rate</b> është përqindja e hit-eve. <b>Miss rate = 1 − hit rate</b>. P.sh. hit rate 95% → miss rate 5%.</li>
      </ul>
      <h3>Ku vendoset një bllok? Mapping</h3>
      ${tbl(['', 'Direct mapping', 'Fully associative'], [['Ku vendoset blloku?', 'vetëm në një vend', 'në cilindo vend'], ['Ku kërkohet?', 'kontrollohet një vend', 'krahasohen të gjitha në paralel'], ['Përparësia', 'e lirë', 'nuk ka konflikt për një vend'], ['Mangësia', 'dy blloqe mund të duan të njëjtin vend', 'harduer i shtrenjtë'], ['Algoritëm zëvendësimi?', 'jo', 'po']])}
      <p><b>Si e di direct mapping nëse ka hit?</b> Shikon vendin e caktuar dhe kontrollon dy gjëra: <b>valid bit</b> është 1 (aty ka të dhëna të vlefshme) dhe <b>tag-u</b> përputhet (është pikërisht blloku që kërkojmë). Duhen të dyja; ndryshe është miss.</p>
      <p><b>Problemi i direct mapping.</b> Supozo se blloqet 0 dhe 4 kanë të njëjtin vend dhe përdoren me radhë 0, 4, 0, 4. Çdo herë njëri e nxjerr tjetrin, edhe kur ka vende të tjera bosh. Kjo quhet <b>conflict miss</b>.</p>
      <p><b>Pse fully associative ka nevojë për algoritëm zëvendësimi?</b> Kur cache-i është plot, dikush duhet të zgjedhë cili bllok hiqet. Te direct mapping nuk ka zgjedhje, sepse vendi është vetëm një.</p>
      <p><b>Set associative</b> është zgjidhja e mesme: blloku shkon në një grup (set) të caktuar, por brenda grupit zë cilindo vend.</p>`,
    know: ['Cache: e vogël, e shpejtë, mes CPU-së dhe RAM-it.', 'Hit = gjendet. Miss = nuk gjendet.', 'Direct mapping: një vend. Fully associative: kudo.', 'Hit te direct mapping = valid bit 1 dhe tag-u përputhet.', 'Miss rate = 1 − hit rate.'],
  },
  {
    id: 'vm', practice: 'k2-cache', title: 'Memoria virtuale',
    body: `
      <h3>Ideja</h3>
      <p>Me <b>memorien virtuale</b> çdo program sheh hapësirën e vet të adresave, edhe më të madhe se RAM-i. Në RAM mbahen vetëm pjesët që përdoren; të tjerat rrinë në disk. RAM-i sillet si cache për diskun.</p>
      <h3>Dy lloje adresash</h3>
      <ul>
        <li><b>Adresa virtuale:</b> ajo që gjeneron CPU për programin.</li>
        <li><b>Adresa fizike:</b> vendi real në memorien kryesore (RAM).</li>
      </ul>
      <p>Memoria virtuale ndahet në <b>faqe (pages)</b>. Memoria fizike ndahet në <b>page frames</b>. Të dyja kanë të njëjtën madhësi, prandaj një faqe futet saktësisht në një frame.</p>
      <h3>Page table</h3>
      <p><b>Page table</b> tregon në cilin frame të RAM-it ndodhet çdo faqe. Çdo program ka tabelën e vet, dhe ajo ruhet në RAM. <b>Valid bit</b> tregon: 1 = faqja është në RAM, 0 = nuk është.</p>
      <h3>TLB</h3>
      <p>Pa ndihmë, çdo e dhënë kërkon <b>dy aksesime</b> të memories: një për page table dhe një për vetë të dhënën. <b>TLB</b> është si një cache për page table, brenda procesorit. Ruan përkthimet e fundit nga adresa virtuale në fizike, prandaj aksesimi i parë shpesh nuk duhet.</p>
      ${flow('Si gjendet një e dhënë', 'adresa virtuale', 'TLB', 'page table (nëse nuk është në TLB)', 'adresa fizike', 'e dhëna')}
      <h3>Page fault</h3>
      <p><b>Page fault</b> ndodh kur faqja e kërkuar nuk është në RAM. Hap pas hapi:</p>
      <ol>
        <li>Valid bit në page table është 0.</li>
        <li>Kontrolli i kalon <b>sistemit operativ</b>.</li>
        <li>Nëse RAM-i është plot, ai e heq një faqe tjetër.</li>
        <li>E sjell faqen e kërkuar nga disku në RAM.</li>
        <li>E përditëson page table.</li>
        <li>Instruksioni riniset.</li>
      </ol>
      <h3>Mos i ngatërro</h3>
      ${tbl(['', 'Cache miss', 'Page fault'], [['Çfarë mungon?', 'blloku në cache', 'faqja në RAM'], ['Nga merret?', 'nga niveli tjetër, p.sh. RAM-i', 'nga disku'], ['Sa zgjat?', 'pak', 'shumë më gjatë']])}`,
    know: ['Virtuale = e gjeneron CPU. Fizike = vendi real në RAM.', 'Page = bllok virtual. Page frame = bllok fizik.', 'Page fault: faqja nuk është në RAM, e sjell sistemi operativ nga disku.', 'TLB ruan përkthimet e fundit virtuale → fizike.', 'Pa TLB duhen dy aksesime të memories.'],
  },
];

// Which part explains a question: the cache topic is split into cache and virtual memory
const lessonFor = (topic, question) => topic !== 'cache' ? topic : /virtual|fizike|page|TLB|faqe/i.test(question) ? 'vm' : 'cache';
const lessonLink = (topic, question) => {
  const L = LESSONS.find(l => l.id === lessonFor(topic, question));
  return `<p><a class="readlink" href="#k2-meso/${L.id}">Lexo pjesën: ${L.title}</a></p>`;
};

// ---------- page ----------
const readMarks = () => JSON.parse(localStorage.getItem('aokRead') || '{}');

function renderLearn(L) {
  const marks = readMarks();
  $('#main').innerHTML = `<span class="hint">${L.week}</span><h1>${L.title}</h1>
    <p class="sub">Lexo pjesët me radhë. Çdo pyetje teorike e Kolokviumit 2 në këtë laborator ka përgjigjen këtu.</p>
    <nav class="card" aria-label="Përmbajtja"><b id="readCount" role="status"></b><ol class="toc">${LESSONS.map(l => `<li><a href="#k2-meso/${l.id}">${l.title}</a> <span class="hint" data-mark="${l.id}"></span></li>`).join('')}</ol></nav>
    ${LESSONS.map((l, i) => `<section class="card lesson" id="${l.id}"><h2>${i + 1}. ${l.title}</h2>${l.body}
      <div class="know"><b>Duhet ta dish përmendsh</b><ul>${l.know.map(k => `<li>${k}</li>`).join('')}</ul></div>
      <div class="row"><label class="readbox"><input type="checkbox" data-read="${l.id}" ${marks[l.id] ? 'checked' : ''}> Lexova</label><a class="btnlink" href="#${l.practice}">Ushtro këtë temë</a></div></section>`).join('')}
    <div class="card">I lexove të gjitha? <a class="readlink" href="#k2-provim">Provo kolokviumin</a></div>`;
  const update = () => {
    const m = readMarks();
    $('#readCount').textContent = `Lexuar: ${LESSONS.filter(l => m[l.id]).length} nga ${LESSONS.length}`;
    document.querySelectorAll('[data-mark]').forEach(s => s.textContent = m[s.dataset.mark] ? '✔ lexuar' : '');
  };
  document.querySelectorAll('[data-read]').forEach(c => c.onchange = () => {
    localStorage.setItem('aokRead', JSON.stringify({ ...readMarks(), [c.dataset.read]: c.checked }));
    update();
  });
  // A second click on the same link does not change the address, so scroll here
  document.querySelectorAll('.toc a').forEach(a => a.onclick = () => document.getElementById(a.hash.split('/')[1]).scrollIntoView());
  update();
}
