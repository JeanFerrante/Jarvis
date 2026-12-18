/* Plantão na UPA — segundo lote de casos (47 novos, que dobram o jogo para 94),
   com os remédios, procedimentos e o exame que eles pedem. Casos fictícios, para
   fins educativos; condutas simplificadas a partir de protocolos usados no Brasil
   (Ministério da Saúde, SBC, AHA, ESC, ATLS e outros: ver js/referencias2.js).
   Carregado depois de casos.js e antes de base.js, que monta os índices.
   Campos extras dos casos: img (usa as imagens de outro caso, para todos os exames
   ou por exame), semImg (exames que saem só com laudo) e paraCrise (o que interrompe
   a crise convulsiva). */
(() => {
  'use strict';
  const D = window.UPA_DADOS;
  if (!D) return;

  // ---------------------------------------------------------------- exame novo
  const iHemoc = D.EXAMES.findIndex(e => e.id === 'hemoc');
  D.EXAMES.splice(iHemoc + 1, 0, { id: 'liquor', k: 'puncao lombar liquor lcr liquido cefalorraquidiano raque', n: 'Punção lombar (líquor)', t: 45, c: 'Laboratório', d: 'citologia, bioquímica e Gram' });
  D.NORMAL_EX.liquor = 'Líquor límpido e incolor · 2 células/mm³ · proteínas 32 mg/dL · glicose 64 mg/dL (2/3 da glicemia) · sem hemácias · Gram sem bactérias.';

  // ---------------------------------------------------------------- remédios e procedimentos novos
  // Cada um entra no fim do bloco da sua categoria (a ficha agrupa por categoria).
  const poe = m => {
    let i = D.MEDS.findIndex(x => x.c === m.c);
    if (i < 0) i = D.MEDS.findIndex(x => x.c === 'Procedimentos');
    else while (i < D.MEDS.length && D.MEDS[i].c === m.c) i++;
    D.MEDS.splice(i < 0 ? D.MEDS.length : i, 0, m);
  };
  [
    { id: 'colchicina', k: 'gota colchis', n: 'Colchicina 0,5 mg VO', d: 'crise de gota: 1 mg e mais 0,5 mg após 1 h; pericardite: 0,5 mg 12/12 h', c: 'Analgesia e sintomáticos' },
    { id: 'lagrima', k: 'colirio lagrima artificial pomada oclusao olho cornea', n: 'Lágrima artificial e oclusão noturna do olho', d: 'proteção da córnea', c: 'Analgesia e sintomáticos' },
    { id: 'nitroprussiato', k: 'nipride vasodilatador emergencia hipertensiva bomba', n: 'Nitroprussiato de sódio EV em bomba', d: 'vasodilatador de titulação rápida', c: 'Cardiovascular' },
    { id: 'alteplase', k: 'rtpa rt-pa actilyse trombolitico fibrinolitico trombolise', n: 'Alteplase EV (rt-PA)', d: 'fibrinolítico: TEP 100 mg em 2 h; AVC 0,9 mg/kg', c: 'Cardiovascular' },
    { id: 'aciclovir', k: 'zovirax valaciclovir antiviral herpes zoster cobreiro', n: 'Aciclovir 800 mg 5x/dia VO', d: 'antiviral, receita para 7 dias', c: 'Anti-infecciosos' },
    { id: 'antirrabica', k: 'raiva vacina antirrabica mordida cachorro gato morcego', n: 'Vacina antirrábica', d: 'esquema conforme o animal e a gravidade (norma do MS)', c: 'Anti-infecciosos' },
    { id: 'sar', k: 'soro antirrabico imunoglobulina antirrabica raiva mordida morcego', n: 'Soro (ou imunoglobulina) antirrábico', d: 'infiltrado na ferida; acidente grave com animal suspeito, morto, desaparecido ou silvestre', c: 'Anti-infecciosos' },
    { id: 'sat', k: 'soro antitetanico imunoglobulina antitetanica ighat tetano', n: 'Soro antitetânico 5.000 UI IM', d: 'ou imunoglobulina humana antitetânica 250 UI IM; ferimento de alto risco com vacinação incerta', c: 'Anti-infecciosos' },
    { id: 'nimodipina', k: 'nimotop vasoespasmo hemorragia subaracnoide', n: 'Nimodipina 60 mg VO 4/4 h', d: 'previne o vasoespasmo na hemorragia subaracnoide', c: 'Neurológico' },
    { id: 'sab', k: 'soro antiveneno antibotropico jararaca cobra serpente ofidico peçonhento', n: 'Soro antibotrópico EV', d: 'ampolas conforme a gravidade do acidente', c: 'Soros antivenenos' },
    { id: 'tampao', k: 'tamponamento nasal anterior epistaxe sangramento nariz', t: 6, quem: 'med', n: 'Tamponamento nasal anterior', d: 'após compressão e vasoconstritor tópico', c: 'Procedimentos' },
    { id: 'epley', k: 'manobra reposicionamento canalicular vertigem vppb labirintite', t: 4, quem: 'med', n: 'Manobra de Epley', d: 'reposiciona as otocônias do canal semicircular posterior', c: 'Procedimentos' },
    { id: 'svd', k: 'sonda vesical demora foley cateterismo retencao urinaria bexigoma', t: 4, n: 'Sondagem vesical de demora', d: 'sonda de Foley com coletor fechado', c: 'Procedimentos' },
    { id: 'drenabscesso', k: 'incisao drenagem abscesso puncao furunculo coleção', t: 8, quem: 'med', n: 'Incisão e drenagem de abscesso', d: 'sob anestesia local, com lavagem da cavidade', c: 'Procedimentos' },
    { id: 'curativo', k: 'curativo queimadura sulfadiazina de prata', t: 6, n: 'Curativo com sulfadiazina de prata 1%', d: 'limpeza com SF, sem romper bolhas íntegras', c: 'Procedimentos' }
  ].forEach(poe);

  const C = [];
  // ---------------------------------------------------------------- PORTA
  C.push(
    {
      id: 'sinusite', via: 'porta', cor: 'verde', sexo: 'F', idade: [25, 50], facil: true,
      fala: 'Tô com o nariz entupido e uma dor no rosto que piora quando abaixo a cabeça. Já faz uns doze dias e agora voltou a febre.',
      hda: 'Começou como um resfriado há 12 dias. Melhorou em parte e há 3 dias piorou de novo, com febre de 38,3 °C, secreção nasal amarelo-esverdeada e dor na face (maxilar direito) que piora ao abaixar a cabeça. Sem alteração da visão, sem inchaço ao redor dos olhos, sem cefaleia intensa ou rigidez de nuca.',
      ant: 'Rinite alérgica.', uso: 'Loratadina nas crises.', alergia: 'Nega.',
      sv: { pa: '120x78', fc: 92, fr: 16, sat: 98, t: 38.1 },
      ef: {
        geral: 'Bom estado geral, febril, hidratada.',
        cp: 'Dor à percussão do seio maxilar direito. Rinoscopia anterior: mucosa edemaciada e secreção purulenta no meato médio direito. Secreção purulenta escorrendo na parede posterior da orofaringe. Sem edema ou hiperemia ao redor dos olhos; movimentos oculares livres e indolores.'
      },
      ex: {},
      dx: 'Rinossinusite bacteriana aguda',
      ddx: ['Resfriado comum (IVAS viral)', 'Rinite alérgica', 'Celulite periorbitária', 'Enxaqueca', 'Abscesso dentário'],
      req: [['amoxicilina', 'amoxclav']], bom: ['dipirona', 'paracetamol'],
      ruim: {
        ciprofloxacino: [-5, 'quinolona não é primeira linha na sinusite: amoxicilina, com ou sem clavulanato.'],
        azitromicina: [-4, 'o pneumococo tem alta resistência aos macrolídeos; não é boa escolha na sinusite.'],
        ceftriaxona: [-6, 'antibiótico parenteral sem indicação num quadro ambulatorial.']
      },
      essEx: [], uteis: [],
      destino: { alta: 20, obs: -5, transf: -15 },
      perola: 'Sinusite bacteriana: sintomas por mais de 10 dias sem melhora, quadro grave desde o início (febre ≥ 39 °C e secreção purulenta por 3 a 4 dias) ou piora depois de melhorar (“dupla piora”). Antes disso, é viral. Tratamento: amoxicilina (ou amoxicilina + clavulanato) por 5 a 7 dias, lavagem nasal com soro e corticoide nasal. Imagem não é necessária; edema periorbitário, alteração visual ou sinais meníngeos indicam complicação e pedem TC e internação.'
    },
    {
      id: 'zoster', via: 'porta', cor: 'verde', sexo: 'M', idade: [55, 75],
      fala: 'Apareceram umas bolhinhas nas costas que vêm pra frente do peito, só do lado direito. Antes de aparecer já doía e queimava.',
      hda: 'Há 4 dias, dor em queimação no lado direito do tórax. Há 2 dias surgiram vesículas agrupadas sobre base avermelhada, em faixa, das costas até a frente do tórax, sem cruzar a linha média. Sem febre. Sem lesões no rosto ou nos olhos.',
      ant: 'Hipertenso e diabético tipo 2. Teve catapora na infância.', uso: 'Losartana e metformina.', alergia: 'Nega.',
      sv: { pa: '138x86', fc: 84, fr: 16, sat: 97, t: 37.2 },
      ef: {
        pele: 'Vesículas agrupadas sobre base eritematosa, algumas já com crostas, em faixa no dermátomo T5 à direita, sem cruzar a linha média. Sem lesões na face, na ponta do nariz ou nos olhos. Sem sinais de infecção secundária.'
      },
      ex: { ecg: 'Ritmo sinusal, FC 82 bpm, sem alterações isquêmicas.' },
      dx: 'Herpes-zóster torácico',
      ddx: ['Síndrome coronariana aguda', 'Dermatite de contato', 'Impetigo', 'Pleurite', 'Herpes simples disseminado'],
      req: ['aciclovir'], bom: ['dipirona', 'paracetamol', 'tramadol'],
      ruim: {
        cefalexina: [-5, 'as vesículas são virais: sem infecção secundária, antibiótico não tem indicação.'],
        amoxicilina: [-5, 'antibiótico sem indicação no zóster não complicado.'],
        prednisona: [-4, 'corticoide sozinho não trata o zóster e não previne a neuralgia pós-herpética.']
      },
      essEx: [], uteis: ['ecg', 'hgt'],
      destino: { alta: 20, obs: -5, transf: -15 },
      perola: 'Dor em queimação que precede vesículas em faixa num dermátomo, sem cruzar a linha média, é zóster. Antiviral (aciclovir 800 mg 5x/dia ou valaciclovir 1 g 8/8 h por 7 dias) iniciado nas primeiras 72 h reduz a dor aguda e a duração; está indicado sobretudo depois dos 50 anos, em imunossuprimidos e no zóster oftálmico. Analgesia adequada faz parte do tratamento. Lesão na ponta do nariz (sinal de Hutchinson) sugere acometimento do olho: avaliação oftalmológica. A vacina contra zóster é recomendada a partir dos 50 anos.'
    },
    {
      id: 'mordedura', via: 'porta', cor: 'verde', sexo: 'M', idade: [18, 50],
      fala: 'O cachorro do vizinho me mordeu na mão quando fui separar uma briga. Sangrou bastante.',
      hda: 'Mordida de cão há 2 h no dorso da mão direita. O cão é do vizinho, vacinado, sem comportamento estranho, e pode ser observado. Lavou só com água. Não sabe se completou a vacinação antitetânica nem quando tomou a última dose.',
      ant: 'Hígido.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '126x80', fc: 88, fr: 16, sat: 99, t: 36.6 },
      ef: {
        pele: 'Dorso da mão direita com duas perfurações profundas e uma laceração de 2 cm de bordas irregulares, sem exposição de tendão. Flexão e extensão dos dedos preservadas, sensibilidade e perfusão normais. Sem sinais de infecção.'
      },
      ex: { rx_ext: 'Sem fraturas e sem corpo estranho radiopaco (fragmento de dente).' },
      dx: 'Mordedura de cão na mão (acidente grave para a profilaxia da raiva)',
      ddx: ['Ferimento cortocontuso simples', 'Lesão de tendão extensor', 'Fratura de metacarpo', 'Artrite séptica', 'Tenossinovite infecciosa'],
      req: ['antirrabica', 'amoxclav', 'dt', 'sat'], bom: ['dipirona', 'paracetamol'],
      ruim: {
        sutura: [-6, 'mordedura na mão não se fecha com sutura primária: o risco de infecção é alto. Lave bem e deixe aberta.'],
        cefalexina: [-3, 'cefalexina não cobre Pasteurella, comum na boca de cães e gatos: prefira amoxicilina + clavulanato.'],
        sar: [-3, 'cão sadio e que pode ser observado: o soro antirrábico não entra agora. Só se o animal adoecer, morrer ou desaparecer nos 10 dias.']
      },
      essEx: [], uteis: ['rx_ext'],
      destino: { alta: 20, obs: -5, transf: -15 },
      perola: 'Toda mordedura: lave muito com água e sabão e avalie as profilaxias do tétano e da raiva. Tétano: mordedura é ferimento de alto risco; com vacinação incerta ou menos de 3 doses, faça vacina dT e soro antitetânico (ou imunoglobulina humana); com 3 doses ou mais e a última há mais de 5 anos, só o reforço. Raiva, com cão ou gato sadio que pode ser observado: observe o animal por 10 dias. No acidente grave (mãos, pés, cabeça, face, pescoço, ferimento profundo ou múltiplo, lambedura de mucosa), inicie também a vacina antirrábica (dias 0 e 3) e encerre se o animal seguir sadio; se ele adoecer, morrer ou desaparecer, dê o soro antirrábico e complete 4 doses (dias 0, 3, 7 e 14). Soro (ou imunoglobulina) antirrábico desde o início fica para o acidente grave com animal suspeito, morto, desaparecido ou silvestre; morcego é sempre acidente grave. Notifique o atendimento antirrábico. Na mão, não suture: lave, desbride e deixe aberta, com amoxicilina + clavulanato profilática por 3 a 5 dias.'
    },
    {
      id: 'queimadura', via: 'porta', cor: 'verde', sexo: 'F', idade: [20, 45], facil: true,
      fala: 'Derramei a água fervendo do macarrão no braço. Tá ardendo demais e fez bolha.',
      hda: 'Há 1 h, escaldadura com água fervente no antebraço esquerdo. Deixou o braço debaixo da torneira por alguns minutos e depois passou pasta de dente, por orientação de uma vizinha. Vacina antitetânica em dia (reforço há 4 anos).',
      ant: 'Hígida.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '128x82', fc: 96, fr: 18, sat: 99, t: 36.7 },
      ef: {
        pele: 'Queimadura na face anterior do antebraço esquerdo, cerca de 2% da superfície corporal (menos de duas palmas da mão): área rosada, úmida, muito dolorosa, com bolhas íntegras e algumas rotas, enchimento capilar presente. Não atinge mãos, articulações ou face. Restos de pasta de dente sobre a lesão.'
      },
      ex: {},
      dx: 'Queimadura de 2º grau superficial (2% da superfície corporal)',
      ddx: ['Queimadura de 2º grau profunda', 'Queimadura de 3º grau', 'Queimadura química', 'Celulite', 'Dermatite de contato'],
      req: ['curativo', ['dipirona', 'paracetamol', 'tramadol']], bom: ['ibuprofeno'],
      ruim: {
        dt: [-2, 'o último reforço antitetânico foi há menos de 5 anos: não precisa de nova dose.'],
        sat: [-3, 'vacinação antitetânica completa e recente: soro ou imunoglobulina antitetânica não tem indicação.'],
        cefalexina: [-5, 'antibiótico profilático não está indicado em queimadura pequena e limpa.'],
        ceftriaxona: [-6, 'antibiótico parenteral sem indicação.'],
        corticoide: [-4, 'corticoide não ajuda na cicatrização da queimadura.']
      },
      essEx: [], uteis: [],
      destino: { alta: 20, obs: -5, transf: -15 },
      perola: 'Resfrie com água corrente em temperatura ambiente por 10 a 20 min (nunca gelo, pasta de dente, manteiga ou borra de café). Estime a extensão pela regra dos nove ou pela palma da mão do paciente (cerca de 1%). O 2º grau superficial é rosado, úmido, com bolhas e muito doloroso. Limpe com SF, retire as bolhas rotas, cubra com sulfadiazina de prata 1% ou curativo não aderente e reavalie em 48 h. Encaminhe a um centro de queimados se a queimadura for extensa, de 3º grau, em face, mãos, pés, genitais ou articulações, elétrica ou química, ou se houver lesão inalatória.'
    },
    {
      id: 'vppb', via: 'porta', cor: 'verde', sexo: 'F', idade: [45, 70],
      fala: 'Quando eu deito ou viro na cama, o mundo gira todo. Dura menos de um minuto, mas dá muito enjoo.',
      hda: 'Há 2 dias, crises de vertigem rotatória de segundos (menos de 1 min), desencadeadas ao deitar, ao virar para a direita na cama e ao olhar para cima. Náusea, sem vômitos. Entre as crises fica bem. Sem perda auditiva, zumbido, cefaleia, fraqueza, alteração da fala ou da visão.',
      ant: 'Hipertensa controlada.', uso: 'Losartana.', alergia: 'Nega.',
      sv: { pa: '132x82', fc: 78, fr: 16, sat: 98, t: 36.4 },
      ef: {
        cp: 'Otoscopia normal.',
        neuro: 'Glasgow 15, sem déficits focais, sem dismetria, marcha normal entre as crises. Sem nistagmo espontâneo; teste do impulso cefálico normal. Dix-Hallpike à direita: após latência de poucos segundos, nistagmo torcional e para cima, com vertigem, que dura cerca de 20 s e se esgota.'
      },
      ex: {},
      dx: 'Vertigem posicional paroxística benigna (canal posterior direito)',
      ddx: ['AVC de circulação posterior', 'Neurite vestibular', 'Doença de Ménière', 'Hipotensão ortostática', 'Enxaqueca vestibular'],
      req: ['epley'], bom: ['dimenidrinato'],
      ruim: {
        diazepam: [-3, 'benzodiazepínico atrasa a compensação vestibular e não trata a causa.']
      },
      essEx: [], uteis: ['hgt'],
      destino: { alta: 20, obs: -5, transf: -15 },
      pos: { ef: { neuro: 'Após a manobra de Epley: Dix-Hallpike à direita sem nistagmo e sem vertigem.' } },
      perola: 'Vertigem de segundos, desencadeada por mudar a posição da cabeça, sem sintomas neurológicos, é VPPB até prova em contrário. O Dix-Hallpike confirma (nistagmo torcional para cima, com latência, que se esgota) e a manobra de Epley trata na hora em cerca de 80% dos casos. Antivertiginoso só para a náusea e por pouco tempo. Vertigem contínua com nistagmo que muda de direção, desvio vertical dos olhos ou impulso cefálico normal (exame HINTS) sugere AVC de fossa posterior.'
    },
    {
      id: 'epistaxe', via: 'porta', cor: 'amarelo', sexo: 'M', idade: [55, 75],
      fala: 'Meu nariz não para de sangrar faz meia hora. Já gastei um rolo de papel.',
      hda: 'Sangramento pela narina esquerda há 40 min, iniciado espontaneamente. Apertou o nariz por poucos minutos de cada vez. Sem trauma. Engoliu um pouco de sangue. Sem tontura ou desmaio.',
      ant: 'Hipertenso.', uso: 'Anlodipino. AAS 100 mg por conta própria.', alergia: 'Nega.',
      sv: { pa: '178x102', fc: 92, fr: 18, sat: 98, t: 36.5 },
      ef: {
        geral: 'Ansioso, corado, segurando papel no nariz.',
        cp: 'Sangramento ativo pela narina esquerda, com ponto sangrante visível na porção anterior do septo (área de Kiesselbach). Pouco sangue escorrendo na orofaringe.'
      },
      ex: {
        hemo: 'Hb 14,1 g/dL · Leucócitos 7.900/mm³ · Plaquetas 245.000/mm³',
        coag: 'TAP 98% · INR 1,0 · TTPa 29 s'
      },
      dx: 'Epistaxe anterior',
      ddx: ['Epistaxe posterior', 'Coagulopatia', 'Emergência hipertensiva', 'Tumor nasal', 'Corpo estranho nasal'],
      req: ['tampao'], bom: ['tranexamico', 'dipirona'],
      ruim: {
        nifedipino: [-10, 'baixar a PA de forma brusca não para o sangramento e pode causar isquemia; a PA cai com o controle da dor e da ansiedade.'],
        enoxaparina: [-15, 'anticoagular um paciente que está sangrando.'],
        aas: [-6, 'AAS piora o sangramento.'],
        antihip: [-3, 'a PA alta na epistaxe costuma ser reação à dor e à ansiedade: o foco é parar o sangramento.']
      },
      essEx: [], uteis: ['hemo', 'coag'],
      destino: { alta: 20, obs: 8, transf: -10 },
      pos: { sv: { pa: '156x92', fc: 84 }, ef: { cp: 'Após o tamponamento: sangramento controlado, sem sangue escorrendo na orofaringe.' } },
      perola: 'Epistaxe: sente o paciente inclinado para frente e comprima a asa do nariz por 10 a 15 min sem soltar. Se não parar: vasoconstritor tópico, cauterização do ponto visível ou tamponamento anterior (pode ser embebido em ácido tranexâmico). Sangue escorrendo pela orofaringe apesar do tampão anterior sugere epistaxe posterior, que pede tamponamento posterior e otorrino. A PA alta raramente é a causa: não a reduza de forma brusca. Suspenda o AAS tomado sem indicação.'
    },
    {
      id: 'dip', via: 'porta', cor: 'amarelo', sexo: 'F', idade: [18, 35],
      fala: 'Tô com dor no pé da barriga dos dois lados, febre e um corrimento com cheiro ruim.',
      hda: 'Dor em baixo ventre bilateral há 4 dias, que piora na relação sexual, febre de 38,4 °C e corrimento vaginal amarelado e fétido. Última menstruação há 10 dias, normal. Parceiro novo há 2 meses, sem preservativo. Sem vômitos, sem sintomas urinários.',
      ant: 'Hígida.', uso: 'Anticoncepcional oral combinado.', alergia: 'Nega.',
      sv: { pa: '116x74', fc: 98, fr: 18, sat: 98, t: 38.3 },
      ef: {
        geral: 'Bom estado geral, febril, hidratada.',
        abd: 'Dor à palpação profunda do hipogástrio e das fossas ilíacas, sem defesa e com descompressão brusca negativa. Especular: colo friável com secreção mucopurulenta. Toque: dor à mobilização do colo e à palpação dos anexos, sem massas.'
      },
      ex: {
        bhcg: 'Beta-hCG negativo.',
        hemo: 'Hb 12,8 g/dL · Leucócitos 13.800/mm³ com 4% de bastões · Plaquetas 290.000/mm³',
        eas: 'Densidade 1.018 · 3 leucócitos/campo · sem nitrito · sem hematúria.',
        usg_pelv: 'Útero e ovários de aspecto normal, sem coleções e sem abscesso tubo-ovariano.'
      },
      dx: 'Doença inflamatória pélvica aguda',
      ddx: ['Apendicite aguda', 'Gravidez ectópica', 'Infecção urinária', 'Torção de ovário', 'Endometriose'],
      req: ['ceftriaxona', 'doxiciclina', 'metronidazol'], bom: ['dipirona', 'ibuprofeno'],
      ruim: {
        amoxicilina: [-6, 'amoxicilina sozinha não cobre gonococo e clamídia.'],
        fosfomicina: [-6, 'não é infecção urinária.'],
        nitrofurantoina: [-6, 'não é infecção urinária.']
      },
      essEx: ['bhcg'], uteis: ['hemo', 'eas', 'usg_pelv', 'hgt'],
      destino: { alta: 20, obs: 5, transf: -5 },
      perola: 'Dor pélvica em mulher sexualmente ativa com dor à mobilização do colo ou dos anexos, sem outra causa, já basta para tratar como DIP. Sempre afaste gravidez com beta-hCG. Ambulatorial: ceftriaxona 500 mg IM dose única + doxiciclina 100 mg 12/12 h por 14 dias + metronidazol 500 mg 12/12 h por 14 dias, com reavaliação em 72 h, tratamento do parceiro e testes para HIV, sífilis e hepatites. Interne se houver abscesso tubo-ovariano, gestação, falha do tratamento oral, vômitos ou quadro grave.'
    },
    {
      id: 'gota', via: 'porta', cor: 'verde', sexo: 'M', idade: [45, 65], semImg: ['rx_ext'],
      fala: 'Acordei de madrugada com o dedão do pé pegando fogo. Não consigo nem encostar o lençol.',
      hda: 'Dor intensa de início súbito na madrugada no hálux direito, com inchaço e vermelhidão. Na véspera, churrasco com cerveja. Teve um episódio parecido há 1 ano, que passou em uma semana. Sem febre, sem trauma.',
      ant: 'Hipertenso e obeso.', uso: 'Hidroclorotiazida 25 mg.', alergia: 'Nega.',
      sv: { pa: '146x92', fc: 86, fr: 16, sat: 98, t: 37.3 },
      ef: {
        pele: 'Primeira articulação metatarsofalangiana direita com edema, calor, eritema intenso e dor extrema à palpação e ao movimento. Sem ferida ou porta de entrada. Sem tofos visíveis.'
      },
      ex: {
        rx_ext: 'Aumento de partes moles ao redor da 1ª articulação metatarsofalangiana direita, sem fratura e sem erosões ósseas.',
        hemo: 'Hb 15,0 g/dL · Leucócitos 10.400/mm³ · Plaquetas 260.000/mm³',
        bioq: 'Ureia 34 mg/dL · Creatinina 1,0 mg/dL · Na 139 · K 4,0 · Ácido úrico 8,6 mg/dL'
      },
      dx: 'Crise aguda de gota (podagra)',
      ddx: ['Artrite séptica', 'Celulite', 'Pseudogota (condrocalcinose)', 'Fratura por estresse', 'Artrite reativa'],
      req: [['colchicina', 'ibuprofeno', 'diclofenaco', 'cetoprofeno', 'prednisona']], bom: ['dipirona', 'paracetamol'],
      ruim: {
        cefalexina: [-4, 'sem febre, sem porta de entrada e com quadro típico, não é celulite: antibiótico sem indicação.'],
        ceftriaxona: [-5, 'antibiótico sem indicação na crise de gota.']
      },
      essEx: [], uteis: ['rx_ext', 'hemo', 'bioq'],
      destino: { alta: 20, obs: -5, transf: -15 },
      perola: 'Monoartrite aguda e muito dolorosa do hálux, de madrugada, depois de álcool ou carne em excesso, em homem que usa diurético: gota. Na crise, use colchicina em dose baixa (1 mg e mais 0,5 mg após 1 h), AINE ou corticoide, o quanto antes, com gelo e repouso. Quem já usa alopurinol não deve suspendê-lo na crise; iniciá-lo durante a crise é aceito pela diretriz do ACR de 2020, desde que com profilaxia anti-inflamatória (colchicina) nos primeiros meses. Ácido úrico normal na crise não exclui gota. Febre, porta de entrada ou dúvida pedem punção articular para afastar artrite séptica. Se possível, troque a hidroclorotiazida (a losartana reduz o ácido úrico).'
    },
    {
      id: 'retencao', via: 'porta', cor: 'amarelo', sexo: 'M', idade: [62, 80], semImg: ['usg_pelv'],
      fala: 'Desde ontem à noite não consigo urinar. A barriga tá estufada e dói muito.',
      hda: 'Sem urinar há 14 h, com dor e distensão no baixo ventre. Há meses, jato fraco, gotejamento e acorda 3 vezes à noite para urinar. Ontem tomou um antigripal com descongestionante e anti-histamínico. Sem febre.',
      ant: 'Hipertenso. Aumento da próstata sem acompanhamento.', uso: 'Anlodipino. Antigripal ontem.', alergia: 'Nega.',
      sv: { pa: '162x94', fc: 98, fr: 18, sat: 98, t: 36.6 },
      ef: {
        geral: 'Inquieto, com dor.',
        abd: 'Massa suprapúbica globosa, dolorosa e maciça à percussão até perto do umbigo (bexigoma). Sem sinais de peritonite. Toque retal: próstata aumentada, fibroelástica, lisa e indolor.'
      },
      ex: {
        usg_pelv: 'Bexiga muito distendida, com volume estimado de 950 mL. Próstata aumentada (cerca de 55 g). Rins sem hidronefrose.',
        eas: 'Coletado pela sonda: densidade 1.015 · 4 leucócitos/campo · sem nitrito · 6 hemácias/campo.',
        bioq: 'Ureia 46 mg/dL · Creatinina 1,2 mg/dL · Na 138 · K 4,4'
      },
      dx: 'Retenção urinária aguda (hiperplasia prostática e antigripal)',
      ddx: ['Infecção urinária', 'Cólica renal', 'Síndrome da cauda equina', 'Câncer de próstata', 'Estenose de uretra'],
      req: ['svd'], bom: ['dipirona'],
      ruim: {
        furosemida: [-10, 'diurético com a bexiga cheia e obstruída só aumenta a dor e a distensão.'],
        escopolamina: [-6, 'anticolinérgico piora a retenção urinária.'],
        antihist: [-6, 'a prometazina tem efeito anticolinérgico e piora a retenção.'],
        dexclorfeniramina: [-4, 'anti-histamínico de 1ª geração piora a retenção.']
      },
      essEx: [], uteis: ['usg_pelv', 'eas', 'bioq', 'hemo'],
      destino: { alta: 20, obs: 6, transf: -5 },
      pos: { sv: { pa: '138x84', fc: 82 }, ef: { abd: 'Após a sondagem: drenou 950 mL de urina clara, abdome flácido e indolor.' } },
      perola: 'Retenção aguda: bexiga palpável e dolorosa, confirmada à beira-leito pelo ultrassom. Passe a sonda de Foley e drene (grandes volumes podem sair de uma vez). Procure o gatilho: anticolinérgicos, descongestionantes, opioides, álcool, constipação. Alta com sonda, alfabloqueador (tansulosina) e retorno ao urologista para tentar retirá-la em alguns dias. Retenção com perda de força nas pernas, anestesia em sela ou esfíncter anal frouxo sugere cauda equina.'
    },
    {
      id: 'hernia', via: 'porta', cor: 'laranja', sexo: 'M', idade: [55, 80], img: { rx_abd: 'obstrucao' }, semImg: ['usg_abd'],
      fala: 'Tenho uma hérnia na virilha faz anos que sempre volta pra dentro. Desde ontem ela ficou dura, não volta, e tô vomitando.',
      hda: 'Hérnia inguinal direita conhecida há 5 anos, redutível. Há 18 h, abaulamento endurecido e muito doloroso que não volta. Vômitos desde a madrugada, sem evacuar ou eliminar gases há 12 h. Sem febre aferida.',
      ant: 'Hipertenso. Aguardando cirurgia eletiva da hérnia.', uso: 'Enalapril.', alergia: 'Nega.',
      sv: { pa: '138x86', fc: 112, fr: 20, sat: 97, t: 37.8 },
      ef: {
        geral: 'Regular estado geral, desidratado +/4+.',
        abd: 'Distendido, timpânico, ruídos hidroaéreos aumentados (de luta). Abaulamento inguinal direito de 6 cm, endurecido, irredutível e muito doloroso, com a pele por cima vermelha e quente.'
      },
      ex: {
        rx_abd: 'Distensão de alças de delgado com níveis hidroaéreos em escada; pouco gás no cólon.',
        usg_abd: 'Alça de intestino delgado dentro do saco herniário inguinal direito, com parede espessada, líquido no saco e sem fluxo ao Doppler.',
        hemo: 'Hb 15,4 g/dL · Leucócitos 15.900/mm³ com 9% de bastões · Plaquetas 280.000/mm³',
        lactato: 'Lactato 3,1 mmol/L.',
        bioq: 'Ureia 52 mg/dL · Creatinina 1,3 mg/dL · Na 135 · K 3,6'
      },
      dx: 'Hérnia inguinal encarcerada com sinais de estrangulamento',
      ddx: ['Linfadenite inguinal', 'Torção testicular', 'Hidrocele', 'Hérnia femoral', 'Abscesso inguinal'],
      req: ['jejum', ['sf', 'ringer'], ['morfina', 'dipirona', 'tramadol']], bom: ['sng', 'ondansetrona', 'mov', 'cefazolina'],
      ruim: {
        escopolamina: [-3, 'antiespasmódico mascara a dor sem resolver a isquemia da alça.'],
        enoxaparina: [-6, 'anticoagulação plena antes de uma cirurgia de urgência, sem indicação.']
      },
      essEx: [], uteis: ['rx_abd', 'usg_abd', 'hemo', 'lactato', 'bioq', 'coag', 'ecg', 'hgt'],
      destino: { transf: 20, obs: -15, alta: -40 },
      pos: { sv: { fc: 96 }, ef: { geral: 'Após hidratação e analgesia: mais confortável, ainda com a hérnia endurecida.' } },
      perola: 'Hérnia que não volta é encarcerada; com dor intensa, pele vermelha e quente, febre, leucocitose, lactato alto ou obstrução intestinal, pense em estrangulamento e não tente reduzir à força (pode-se devolver ao abdome uma alça necrosada). Jejum, hidratação venosa, analgesia, sonda nasogástrica se houver vômitos e cirurgia de urgência. Encarcerada há poucas horas e sem sinais de sofrimento pode ter uma tentativa suave de redução, com analgesia.'
    },
    {
      id: 'torcao', via: 'porta', cor: 'laranja', sexo: 'M', idade: [13, 19], semImg: ['usg_pelv'],
      fala: 'Acordei com uma dor muito forte no saco, do lado esquerdo. Vomitei duas vezes.',
      hda: 'Dor súbita e intensa no testículo esquerdo há 3 h, que o acordou, irradiada para o baixo ventre. Náuseas e 2 vômitos. Sem trauma, sem febre, sem queixas urinárias, nega relação sexual.',
      ant: 'Hígido.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '132x80', fc: 106, fr: 18, sat: 99, t: 36.9 },
      ef: {
        geral: 'Com muita dor, inquieto.',
        abd: 'Abdome flácido e indolor. Bolsa escrotal: testículo esquerdo elevado, horizontalizado, endurecido e muito doloroso; reflexo cremastérico ausente à esquerda. Elevar o testículo não alivia a dor (Prehn negativo).'
      },
      ex: {
        usg_pelv: 'Ultrassom da bolsa escrotal com Doppler: testículo esquerdo aumentado e heterogêneo, sem fluxo ao Doppler colorido; cordão espermático torcido (sinal do redemoinho).',
        eas: 'Sem leucocitúria, sem nitrito, sem hematúria.'
      },
      dx: 'Torção testicular',
      ddx: ['Orquiepididimite', 'Torção de apêndice testicular', 'Hérnia inguinal encarcerada', 'Cólica renal', 'Trauma testicular'],
      req: ['jejum', ['morfina', 'dipirona', 'tramadol']], bom: ['ondansetrona', 'mov'],
      ruim: {
        ceftriaxona: [-6, 'tratar como orquiepididimite atrasa a cirurgia: tempo é testículo.'],
        ciprofloxacino: [-6, 'antibiótico para “orquite” atrasa a cirurgia de um testículo torcido.'],
        doxiciclina: [-6, 'antibiótico para “orquite” atrasa a cirurgia de um testículo torcido.']
      },
      essEx: [], uteis: ['usg_pelv', 'eas', 'hemo'],
      destino: { transf: 20, obs: -20, alta: -40 },
      perola: 'Dor testicular súbita em adolescente é torção até prova em contrário. Testículo alto e horizontalizado e ausência do reflexo cremastérico reforçam. Tempo é testículo: até 6 h, a chance de salvá-lo passa de 90%. Quando a clínica é típica, não atrase a cirurgia esperando ultrassom: jejum, analgesia e urologista já. A destorção manual (girar “abrindo o livro”, de dentro para fora) pode ser tentada enquanto se aguarda, mas não dispensa a cirurgia.'
    },
    {
      id: 'abscesso', via: 'porta', cor: 'verde', sexo: 'M', idade: [20, 45], facil: true,
      fala: 'Apareceu um caroço embaixo do braço que foi crescendo, tá muito dolorido e latejando.',
      hda: 'Nódulo na axila direita há 5 dias, crescendo, com dor latejante. Sem febre. Já teve “furúnculos” antes.',
      ant: 'Hígido.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '124x78', fc: 84, fr: 16, sat: 99, t: 37.3 },
      ef: {
        pele: 'Axila direita com nódulo de 3 cm, eritematoso e quente, com centro flutuante e pele afinada, e halo de eritema de 1 cm ao redor. Sem linfangite. Sem outras lesões.'
      },
      ex: {},
      dx: 'Abscesso cutâneo (axila)',
      ddx: ['Hidradenite supurativa', 'Linfadenite', 'Cisto epidérmico inflamado', 'Celulite', 'Linfoma'],
      req: ['drenabscesso'], bom: ['lidocaina', 'dipirona', 'ibuprofeno'],
      ruim: {
        ceftriaxona: [-6, 'abscesso pequeno, sem celulite extensa nem febre: a drenagem resolve e antibiótico EV não tem indicação.']
      },
      essEx: [], uteis: ['hgt'],
      destino: { alta: 20, obs: -5, transf: -15 },
      perola: 'Abscesso com flutuação se trata com incisão e drenagem: anestesia local, incisão sobre o ponto de flutuação, desfazer as lojas e lavar. Antibiótico (sulfametoxazol + trimetoprima, que cobre o MRSA comunitário, ou cefalexina) entra se houver celulite extensa, febre, imunossupressão, abscesso grande (acima de 2 cm, pela IDSA), em face ou mãos, ou falha da drenagem; um ensaio clínico grande (Talan, 2016) mostrou ganho pequeno de cura com sulfametoxazol + trimetoprima mesmo em abscessos simples já drenados, por isso associá-lo depois da drenagem é aceitável. Se os abscessos voltam com frequência, pense em diabetes, colonização por estafilococo e hidradenite.'
    }
  );
  C.push(
    {
      id: 'bell', via: 'porta', cor: 'verde', sexo: 'F', idade: [25, 55],
      fala: 'Acordei com a boca torta e não consigo fechar o olho direito. Tô com medo de ser derrame.',
      hda: 'Ao acordar, notou o lado direito do rosto “caído”, sem conseguir fechar o olho, com a comida escapando pela boca. Dor atrás da orelha direita no dia anterior. Sem fraqueza em braços ou pernas, sem alteração da fala ou da visão, sem bolhas na orelha.',
      ant: 'Hígida.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '122x78', fc: 80, fr: 16, sat: 99, t: 36.6 },
      ef: {
        cp: 'Otoscopia normal, sem vesículas no conduto auditivo ou no pavilhão da orelha.',
        neuro: 'Paralisia facial periférica à direita: não franze a testa, não fecha o olho (o olho roda para cima: sinal de Bell), sulco nasolabial apagado e boca desviada para a esquerda. Força, sensibilidade, fala e marcha normais. Demais nervos cranianos normais.'
      },
      ex: {},
      dx: 'Paralisia facial periférica idiopática (paralisia de Bell)',
      ddx: ['AVC isquêmico', 'Síndrome de Ramsay Hunt (zóster ótico)', 'Doença de Lyme', 'Tumor de parótida', 'Otite média complicada'],
      req: ['prednisona', 'lagrima'], bom: ['aciclovir'],
      ruim: {
        aas: [-3, 'paralisia periférica (que pega a testa) não é AVC: antiagregante sem indicação.'],
        tenecteplase: [-20, 'trombólise numa paralisia de Bell é um erro grave.'],
        alteplase: [-20, 'trombólise numa paralisia de Bell é um erro grave.']
      },
      essEx: [], uteis: ['hgt'],
      destino: { alta: 20, obs: -5, transf: -15 },
      perola: 'Paralisia facial que inclui a testa (não franze nem fecha o olho) é periférica; a central (AVC) poupa a testa e costuma vir com outros déficits. Na paralisia de Bell, prednisona nas primeiras 72 h (cerca de 60 mg/dia por 5 dias, com redução) melhora a recuperação; o antiviral pode ser associado nos casos graves. Proteja a córnea: lágrima artificial de dia, pomada e oclusão à noite. Vesículas na orelha sugerem Ramsay Hunt (zóster), que pede antiviral.'
    },
    {
      id: 'caudaequina', via: 'porta', cor: 'laranja', sexo: 'M', idade: [35, 55], semImg: ['usg_pelv'],
      fala: 'Minha dor nas costas piorou muito, desce pelas duas pernas, e hoje não consegui fazer xixi. Tá dormente perto do ânus.',
      hda: 'Lombalgia há 2 semanas, depois de carregar peso. Há 1 dia, dor irradiada para as duas pernas, formigamento e dormência no períneo e nas nádegas, e desde a manhã não consegue urinar (quase não sente a bexiga). Fraqueza para ficar na ponta dos pés.',
      ant: 'Hígido. Pedreiro.', uso: 'Diclofenaco por conta própria.', alergia: 'Nega.',
      sv: { pa: '142x88', fc: 94, fr: 16, sat: 98, t: 36.7 },
      ef: {
        abd: 'Bexiga palpável até a metade da distância entre o púbis e o umbigo.',
        neuro: 'Lasègue positivo dos dois lados a 40°. Hipoestesia em sela (períneo e face interna das coxas). Flexão plantar com força grau 4 dos dois lados, reflexos aquileus abolidos. Toque retal: tônus do esfíncter anal diminuído.'
      },
      ex: {
        usg_pelv: 'Bexiga distendida, com 780 mL depois da tentativa de urinar (resíduo muito aumentado).',
        eas: 'Sem alterações.',
        bioq: 'Ureia 30 mg/dL · Creatinina 0,9 mg/dL · Na 140 · K 4,1'
      },
      dx: 'Síndrome da cauda equina (hérnia de disco lombar)',
      ddx: ['Lombalgia mecânica', 'Retenção urinária por hiperplasia prostática', 'Abscesso epidural', 'Metástase vertebral', 'Ciatalgia sem déficit'],
      req: ['svd', ['morfina', 'dipirona', 'tramadol']], bom: ['mov'],
      ruim: {
        diazepam: [-2, 'relaxante muscular não muda o problema: há compressão das raízes nervosas.']
      },
      essEx: [], uteis: ['usg_pelv', 'eas', 'bioq', 'hemo', 'hgt'],
      destino: { transf: 20, obs: -15, alta: -40 },
      perola: 'Lombalgia com sinais de alarme não é “só lombalgia”. Anestesia em sela, retenção urinária (ou incontinência por transbordamento), esfíncter anal frouxo e déficit nas duas pernas sugerem cauda equina: ressonância e descompressão cirúrgica de urgência, de preferência em menos de 48 h. O resíduo urinário medido por ultrassom ou sonda ajuda na triagem. Outros sinais de alarme: febre, câncer, perda de peso, trauma, idade acima de 50 anos e dor noturna em repouso.'
    },
    {
      id: 'cobra', via: 'porta', cor: 'laranja', sexo: 'M', idade: [25, 60],
      fala: 'Uma cobra me picou no pé quando eu tava roçando o mato. Era tipo jararaca, marrom com uns desenhos.',
      hda: 'Picada no dorso do pé direito há 2 h, em área rural, por serpente descrita como jararaca. Dor local intensa e inchaço que sobe para a perna. Amarraram um pano acima do tornozelo e tentaram “chupar o veneno”. A gengiva está sangrando um pouco.',
      ant: 'Hígido.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '132x84', fc: 104, fr: 18, sat: 98, t: 37.0 },
      ef: {
        geral: 'Ansioso, com dor.',
        cp: 'Gengivorragia discreta.',
        neuro: 'Sem ptose palpebral, sem visão dupla, sem fraqueza.',
        pele: 'Dois pontos de picada no dorso do pé direito, com sangramento local, equimose e edema duro do pé até o joelho, muito doloroso. Sem bolhas, sem necrose. Garrote de pano acima do tornozelo.'
      },
      ex: {
        coag: 'Tempo de coagulação: sangue incoagulável após 30 min. TAP < 10% · INR incalculável · TTPa > 120 s · fibrinogênio indosável.',
        hemo: 'Hb 14,0 g/dL · Leucócitos 13.200/mm³ · Plaquetas 142.000/mm³',
        bioq: 'Ureia 36 mg/dL · Creatinina 1,0 mg/dL · Na 138 · K 4,2',
        eas: 'Sem hematúria e sem mioglobinúria.'
      },
      dx: 'Acidente botrópico moderado (jararaca)',
      ddx: ['Acidente crotálico (cascavel)', 'Acidente laquético (surucucu)', 'Picada de serpente não peçonhenta', 'Celulite', 'Síndrome compartimental'],
      req: ['sab', ['sf', 'ringer']], bom: ['dipirona', 'dt', 'mov'],
      ruim: {
        cetoprofeno: [-6, 'AINE com o sangue incoagulável aumenta o risco de sangramento.'],
        diclofenaco: [-6, 'AINE com o sangue incoagulável aumenta o risco de sangramento.'],
        enoxaparina: [-15, 'anticoagular quem já está com o sangue incoagulável pelo veneno.'],
        heparina: [-15, 'anticoagular quem já está com o sangue incoagulável pelo veneno.'],
        antihist: [-3, 'anti-histamínico não neutraliza o veneno: só o soro específico.']
      },
      essEx: ['coag'], uteis: ['hemo', 'bioq', 'eas', 'hgt'],
      destino: { transf: 20, obs: 5, alta: -40 },
      pos: { ef: { pele: 'Após o soro antibotrópico: dor e edema estáveis, gengivorragia parou. O sangue volta a coagular em 12 a 24 h.' } },
      perola: 'Jararaca (acidente botrópico): dor, edema e equimose no local e sangue incoagulável. Leve: quadro local discreto (3 ampolas de soro antibotrópico); moderado: edema que passa do segmento picado, com ou sem sangramentos discretos (6 ampolas); grave: edema de todo o membro, sangramento intenso, choque ou insuficiência renal (12 ampolas). O tempo de coagulação ajuda no diagnóstico e no controle. Tire o garrote, não corte nem chupe, eleve o membro, hidrate (protege o rim) e dê o soro EV o quanto antes, num hospital de referência para acidentes por animais peçonhentos (o CIATox orienta).'
    },
    {
      id: 'chikungunya', via: 'porta', cor: 'verde', sexo: 'F', idade: [30, 60],
      fala: 'Tô com febre e uma dor nas juntas que não consigo nem fechar a mão ou andar direito. Vários na minha rua tão assim.',
      hda: 'Febre alta de início súbito há 2 dias (até 39,5 °C) e dor intensa em punhos, mãos, tornozelos e pés, dos dois lados, com inchaço. Manchas avermelhadas no tronco desde ontem. Sem sangramentos, sem dor abdominal, sem vômitos. Vizinhos com o mesmo quadro.',
      ant: 'Hígida.', uso: 'Dipirona.', alergia: 'Nega.',
      sv: { pa: '118x76', fc: 98, fr: 17, sat: 98, t: 38.6 },
      ef: {
        geral: 'Regular estado geral, febril, hidratada, andando com dificuldade.',
        abd: 'Indolor, sem hepatomegalia.',
        pele: 'Exantema maculopapular em tronco e membros. Edema e dor à palpação de punhos, pequenas articulações das mãos e tornozelos, dos dois lados, com limitação do movimento. Sem petéquias.'
      },
      ex: {
        pl: 'Prova do laço negativa.',
        hemo: 'Hb 13,2 g/dL · Ht 39% · Leucócitos 3.600/mm³ (linfopenia) · Plaquetas 168.000/mm³',
        bioq: 'Ureia 28 mg/dL · Creatinina 0,8 mg/dL · Na 138 · K 4,0'
      },
      dx: 'Chikungunya (fase aguda)',
      ddx: ['Dengue', 'Zika', 'Artrite reumatoide', 'Febre reumática', 'Febre do Mayaro'],
      req: [['paracetamol', 'dipirona']], bom: ['sro', 'tramadol'],
      ruim: {
        ibuprofeno: [-6, 'na fase aguda, com dengue ainda não descartada, AINE aumenta o risco de sangramento.'],
        diclofenaco: [-6, 'na fase aguda, com dengue ainda não descartada, AINE aumenta o risco de sangramento.'],
        cetoprofeno: [-6, 'na fase aguda, com dengue ainda não descartada, AINE aumenta o risco de sangramento.'],
        aas: [-8, 'AAS é contraindicado enquanto não se descarta dengue.'],
        prednisona: [-6, 'corticoide não está indicado na fase aguda da chikungunya.'],
        corticoide: [-6, 'corticoide não está indicado na fase aguda da chikungunya.']
      },
      essEx: [], uteis: ['pl', 'hemo', 'bioq', 'hepat'],
      destino: { alta: 20, obs: -3, transf: -15 },
      perola: 'Febre alta e súbita com dor articular intensa, simétrica, de mãos e pés, em época de arboviroses: chikungunya. Na fase aguda, trate a dor com paracetamol e dipirona (associe tramadol ou codeína se intensa), hidratação e repouso; evite AINE e AAS até afastar dengue e não use corticoide na fase aguda. Idosos, gestantes e quem tem comorbidades pedem hemograma e acompanhamento. Notificação compulsória. A dor articular pode durar meses (fases subaguda e crônica).'
    },
    {
      id: 'leptospirose', via: 'porta', cor: 'amarelo', sexo: 'M', idade: [20, 50], bonus: { atb60: true },
      fala: 'Faz quatro dias que tô com febre, dor no corpo todo e principalmente na batata da perna. Minha casa encheu de água na semana passada.',
      hda: 'Febre alta, calafrios, cefaleia e dor intensa nas panturrilhas há 4 dias. Há 12 dias limpou a casa depois de uma enchente, na lama e sem botas. Hoje está urinando pouco e com os olhos vermelhos e amarelados. Sem sangramentos, sem falta de ar.',
      ant: 'Hígido.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '106x64', fc: 108, fr: 20, sat: 96, t: 38.7 },
      ef: {
        geral: 'Regular estado geral, febril, desidratado +/4+, ictérico +/4+.',
        cp: 'Sufusão conjuntival bilateral, sem secreção.',
        abd: 'Fígado palpável a 2 cm do rebordo, doloroso.',
        pele: 'Dor intensa à palpação das panturrilhas. Sem petéquias.'
      },
      ex: {
        hemo: 'Hb 13,0 g/dL · Leucócitos 13.400/mm³ com 12% de bastões · Plaquetas 88.000/mm³',
        bioq: 'Ureia 98 mg/dL · Creatinina 2,1 mg/dL · Na 134 · K 3,2 mEq/L',
        hepat: 'TGO 98 U/L · TGP 74 U/L · Bilirrubina total 4,2 mg/dL (direta 3,5) · CPK 1.900 U/L',
        eas: 'Proteínas + · 8 leucócitos/campo · 10 hemácias/campo',
        pl: 'Prova do laço negativa.'
      },
      dx: 'Leptospirose com sinais de alerta (icterícia e insuficiência renal)',
      ddx: ['Dengue', 'Hepatite viral aguda', 'Malária', 'Febre amarela', 'Colangite'],
      req: ['ceftriaxona', ['sf', 'ringer']], bom: ['dipirona', 'mov', 'potassio'],
      ruim: {
        aas: [-6, 'AAS com plaquetas baixas e risco de sangramento.'],
        ibuprofeno: [-6, 'AINE piora a lesão renal.'],
        cetoprofeno: [-6, 'AINE piora a lesão renal.'],
        diclofenaco: [-6, 'AINE piora a lesão renal.'],
        furosemida: [-6, 'o paciente está desidratado: primeiro volume.']
      },
      essEx: ['bioq'], uteis: ['hemo', 'hepat', 'eas', 'pl', 'gaso', 'rx', 'hgt', 'lactato', 'hemoc'],
      destino: { transf: 20, obs: -10, alta: -35 },
      pos: { sv: { pa: '118x72', fc: 94 } },
      perola: 'Febre, dor intensa nas panturrilhas e sufusão conjuntival de 1 a 30 dias depois de contato com água de enchente ou lama: leptospirose. Na forma leve, doxiciclina (ou amoxicilina) VO e retorno. Sinais de alerta (icterícia, oligúria, creatinina alta, potássio baixo, sangramentos, falta de ar, hipotensão) indicam forma grave (síndrome de Weil ou hemorragia pulmonar): hidratação, ceftriaxona ou penicilina cristalina EV e internação, de preferência com acesso a diálise. A leptospirose causa insuficiência renal com potássio baixo. Notificação compulsória.'
    },
    {
      id: 'influenza', via: 'porta', cor: 'verde', sexo: 'F', idade: [22, 36], img: { usg_pelv: 'preeclampsia' },
      fala: 'Tô grávida de 22 semanas e desde anteontem com febre, tosse e dor no corpo. Lá em casa todo mundo pegou gripe.',
      hda: 'Febre de 38,6 °C de início súbito há 2 dias, tosse seca, dor de garganta, dor no corpo e cefaleia. Sem falta de ar, sem dor no peito. Bebê mexendo bem. Marido e filho com o mesmo quadro.',
      ant: 'Segunda gestação, 22 semanas, pré-natal em dia e sem intercorrências.', uso: 'Sulfato ferroso e ácido fólico.', alergia: 'Nega.',
      sv: { pa: '112x70', fc: 98, fr: 18, sat: 97, t: 38.4 },
      ef: {
        geral: 'Bom estado geral, febril, hidratada, sem esforço respiratório.',
        cp: 'Hiperemia de orofaringe, sem exsudato.',
        resp: 'Murmúrio vesicular presente bilateralmente, sem ruídos adventícios.',
        abd: 'Útero gravídico compatível com 22 semanas, indolor. Batimentos cardíacos fetais de 148 bpm.'
      },
      ex: {
        rx: 'Campos pulmonares limpos, sem consolidações (feito com proteção abdominal).',
        usg_pelv: 'Gestação única tópica, feto vivo, biometria compatível com 22 semanas, líquido amniótico normal.',
        hemo: 'Hb 11,6 g/dL · Leucócitos 5.200/mm³ · Plaquetas 190.000/mm³'
      },
      dx: 'Síndrome gripal em gestante (grupo de risco para influenza)',
      ddx: ['Pneumonia adquirida na comunidade', 'Covid-19', 'Dengue', 'Pielonefrite', 'Síndrome respiratória aguda grave'],
      req: ['oseltamivir'], bom: ['paracetamol'],
      ruim: {
        ibuprofeno: [-8, 'AINE deve ser evitado na gestação, sobretudo depois de 20 semanas (oligoâmnio e fechamento do canal arterial do feto).'],
        cetoprofeno: [-8, 'AINE deve ser evitado na gestação, sobretudo depois de 20 semanas.'],
        diclofenaco: [-8, 'AINE deve ser evitado na gestação, sobretudo depois de 20 semanas.'],
        amoxicilina: [-4, 'quadro viral, sem sinais de pneumonia: antibiótico sem indicação.'],
        azitromicina: [-4, 'quadro viral, sem sinais de pneumonia: antibiótico sem indicação.'],
        levofloxacino: [-8, 'quinolona é evitada na gestação e não há infecção bacteriana.']
      },
      essEx: [], uteis: ['rx', 'hemo', 'usg_pelv', 'bioq'],
      destino: { alta: 20, obs: -3, transf: -10 },
      perola: 'Síndrome gripal (febre de início súbito com tosse ou dor de garganta, mais cefaleia, dor no corpo ou nas articulações) em grupo de risco (gestantes e puérperas, mais de 60 anos, menores de 5 anos, doenças crônicas, imunossupressão, obesidade) tem indicação de oseltamivir 75 mg 12/12 h por 5 dias, de preferência nas primeiras 48 h, sem esperar exame. Paracetamol para a febre; evite AINE na gestação. Oriente os sinais de gravidade (falta de ar, SpO₂ < 95%, piora da febre): síndrome respiratória aguda grave pede internação. A vacina da gripe é recomendada em toda gestação.'
    },
    {
      id: 'pacidoso', via: 'porta', cor: 'laranja', sexo: 'M', idade: [72, 88], quem: 'Filha', img: 'pac', bonus: { atb60: true },
      fala: 'Meu pai tá com tosse e febre faz três dias e hoje amanheceu confuso, trocando as palavras e sem querer comer.',
      hda: 'Tosse com catarro, febre e prostração há 3 dias. Hoje sonolento e desorientado, aceitando pouca água. Sem queda, sem fraqueza de um lado do corpo.',
      ant: 'Hipertenso, DPOC leve, ex-tabagista.', uso: 'Losartana e formoterol + budesonida inalatórios.', alergia: 'Nega.',
      sv: { pa: '102x58', fc: 108, fr: 28, sat: 89, t: 38.9 },
      ef: {
        geral: 'Regular estado geral, sonolento mas despertável, desorientado no tempo, desidratado +/4+, febril.',
        resp: 'Taquipneico, estertores crepitantes e sopro tubário na base direita.',
        neuro: 'Glasgow 14 (confuso), sem déficits focais, sem rigidez de nuca.'
      },
      ex: {
        rx: 'Consolidação (doença do espaço aéreo) no lobo inferior direito, por trás da cúpula diafragmática direita, com broncograma aéreo. Sem derrame pleural.',
        pocus: 'Consolidação subpleural com broncograma aéreo dinâmico na base direita. Sem derrame pleural. Coração sem alterações.',
        hemo: 'Hb 13,1 g/dL · Leucócitos 18.900/mm³ com 14% de bastões · Plaquetas 210.000/mm³',
        bioq: 'Ureia 68 mg/dL · Creatinina 1,5 mg/dL · Na 133 · K 4,6',
        gaso: 'pH 7,38 · pCO₂ 36 mmHg · pO₂ 56 mmHg · HCO₃ 21 mEq/L',
        lactato: 'Lactato 2,4 mmol/L.'
      },
      dx: 'Pneumonia comunitária grave (CURB-65 = 4)',
      ddx: ['Sepse de foco urinário', 'Insuficiência cardíaca descompensada', 'Exacerbação de DPOC', 'Tromboembolismo pulmonar', 'AVC'],
      req: ['o2', 'ceftriaxona', ['azitromicina', 'claritromicina'], ['sf', 'ringer']], bom: ['mov', 'dipirona'],
      ruim: {
        amoxicilina: [-6, 'pneumonia grave em idoso com comorbidade não se trata com amoxicilina oral: betalactâmico EV + macrolídeo.'],
        furosemida: [-6, 'o paciente está desidratado e com pressão baixa.'],
        diazepam: [-6, 'a confusão vem da pneumonia (hipoxemia e sepse): sedativo piora.'],
        haloperidol: [-4, 'a confusão vem da pneumonia: trate a causa antes de sedar.']
      },
      essEx: ['rx'], uteis: ['hemo', 'bioq', 'gaso', 'lactato', 'hemoc', 'pocus', 'ecg', 'hgt', 'eas'],
      destino: { transf: 20, obs: -10, alta: -35 },
      pos: { sv: { sat: 94, fr: 22, pa: '114x66', fc: 96 } },
      perola: 'No idoso, a pneumonia pode aparecer só como confusão e queda do estado geral. CURB-65 (Confusão, Ureia > 50 mg/dL, FR ≥ 30, PAS < 90 ou PAD ≤ 60, idade ≥ 65) de 3 ou mais é pneumonia grave: internar, e pensar em UTI se houver choque ou insuficiência respiratória. Colha hemoculturas sem atrasar o antibiótico: ceftriaxona EV + macrolídeo (ou quinolona respiratória) na primeira hora, oxigênio para SpO₂ ≥ 92% (88–92% no DPOC retentor) e hidratação.'
    },
    {
      id: 'iaminf', via: 'porta', cor: 'vermelho', sexo: 'M', idade: [50, 70], bonus: { ecg10: true }, semImg: ['pocus'],
      fala: 'Tô com uma dor forte no meio do peito, um aperto, faz uma hora. Tô suando frio e meio tonto.',
      hda: 'Dor precordial em aperto há 1 h, iniciada em repouso, irradiada para a mandíbula, com sudorese fria, náuseas e tontura.',
      ant: 'Hipertenso, diabético e tabagista.', uso: 'Losartana e metformina.', alergia: 'Nega.',
      sv: { pa: '92x58', fc: 54, fr: 20, sat: 95, t: 36.2 },
      ef: {
        geral: 'Pálido, sudoreico, ansioso.',
        cv: 'Bradicárdico, bulhas normofonéticas, sem sopros. Turgência jugular a 45°.',
        resp: 'Murmúrio vesicular presente bilateralmente, sem estertores.'
      },
      ex: {
        ecg: 'Supradesnivelamento do segmento ST em DII, DIII e aVF (maior em DIII que em DII), com infradesnivelamento recíproco em DI e aVL. Em V4R, supra de ST de 1,5 mm (acometimento do VD). Bradicardia sinusal, FC 54 bpm.',
        trop: 'Troponina I ultrassensível: 410 ng/L (VR < 34).',
        pocus: 'Hipocinesia da parede inferior do VE. VD dilatado e hipocinético. Veia cava inferior pletórica. Pulmões com linhas A, sem congestão.',
        bioq: 'Ureia 38 mg/dL · Creatinina 1,0 mg/dL · Na 138 · K 4,3'
      },
      dx: 'IAM com supra de ST inferior com acometimento do ventrículo direito',
      ddx: ['Dissecção aguda de aorta', 'Tromboembolismo pulmonar', 'Pericardite aguda', 'Espasmo esofágico', 'Colecistite aguda'],
      req: ['aas', 'clopidogrel', ['enoxaparina', 'heparina'], ['tenecteplase', 'alteplase'], ['sf', 'ringer']], bom: ['mov', 'atropina'],
      ruim: {
        nitrato: [-15, 'no infarto de VD, o nitrato derruba a pré-carga e causa hipotensão grave.'],
        nitroglicerina: [-15, 'no infarto de VD, o nitrato derruba a pré-carga e causa hipotensão grave.'],
        morfina: [-8, 'morfina também reduz a pré-carga no infarto de VD.'],
        furosemida: [-12, 'o VD infartado depende de volume: diurético leva ao choque.'],
        metoprolol: [-10, 'betabloqueador com bradicardia e hipotensão.']
      },
      essEx: ['ecg'], uteis: ['trop', 'hemo', 'bioq', 'coag', 'pocus', 'rx', 'hgt', 'gaso'],
      destino: { transf: 20, obs: -20, alta: -40 },
      pos: { sv: { pa: '108x66', fc: 66 }, ef: { geral: 'Após volume e reperfusão: dor menor, menos sudoreico.' } },
      perola: 'IAM inferior (supra em DII, DIII e aVF) pede V4R: supra em V4R indica infarto de VD, que vem com hipotensão, turgência jugular e pulmões limpos. Evite nitrato, morfina e diurético; dê volume (SF em alíquotas de 250 a 500 mL). Reperfusão: angioplastia primária se o tempo até a hemodinâmica for de até 120 min; sem isso, fibrinólise o quanto antes (até 30 min da chegada; a ESC pede até 10 min do diagnóstico), com AAS, clopidogrel e enoxaparina, e transferência para um centro com hemodinâmica. Bradicardia com instabilidade: atropina.'
    },
    {
      id: 'scasst', via: 'porta', cor: 'laranja', sexo: 'F', idade: [58, 78], bonus: { ecg10: true }, semImg: ['pocus'],
      fala: 'Desde cedo sinto uma dor no peito que vai e volta, parece um peso. Agora tá mais forte.',
      hda: 'Dor torácica em peso, atrás do esterno, há 6 h, em episódios de 15 a 20 min; o último começou em repouso há 40 min e ainda há dor leve. Irradia para o braço esquerdo. Há 1 semana, cansaço e dor ao subir escadas.',
      ant: 'Hipertensa, diabética e dislipidêmica. Mãe teve infarto.', uso: 'Losartana, metformina e sinvastatina.', alergia: 'Nega.',
      sv: { pa: '152x88', fc: 92, fr: 18, sat: 97, t: 36.4 },
      ef: {
        geral: 'Regular estado geral, ansiosa.',
        cv: 'Ritmo regular, presença de B4, sem sopros. Pulsos simétricos.',
        resp: 'Sem estertores.'
      },
      ex: {
        ecg: 'Ritmo sinusal, FC 90 bpm. Infradesnivelamento do segmento ST de 1,5 mm de V4 a V6, DI e aVL. Sem supradesnivelamento.',
        trop: 'Troponina I ultrassensível: 186 ng/L (VR < 34). Repetida em 1 h: 312 ng/L.',
        pocus: 'Hipocinesia discreta da parede lateral do VE, função global preservada. Sem derrame pericárdico.',
        bioq: 'Ureia 40 mg/dL · Creatinina 1,1 mg/dL · Na 139 · K 4,3'
      },
      dx: 'Síndrome coronariana aguda sem supra de ST (IAM sem supra)',
      ddx: ['Angina instável', 'Dissecção aguda de aorta', 'Tromboembolismo pulmonar', 'Pericardite aguda', 'Doença do refluxo gastroesofágico'],
      req: ['aas', ['enoxaparina', 'heparina'], ['nitrato', 'nitroglicerina']], bom: ['clopidogrel', 'mov', 'metoprolol'],
      ruim: {
        tenecteplase: [-15, 'fibrinólise não traz benefício e aumenta o sangramento na SCA sem supra de ST.'],
        alteplase: [-15, 'fibrinólise não traz benefício e aumenta o sangramento na SCA sem supra de ST.'],
        nifedipino: [-8, 'nifedipino de ação rápida aumenta a mortalidade na SCA (taquicardia reflexa).'],
        cetoprofeno: [-6, 'AINE na SCA aumenta os eventos cardiovasculares.'],
        diclofenaco: [-6, 'AINE na SCA aumenta os eventos cardiovasculares.']
      },
      essEx: ['ecg', 'trop'], uteis: ['hemo', 'bioq', 'coag', 'pocus', 'rx', 'hgt'],
      destino: { transf: 20, obs: -15, alta: -40 },
      pos: { sv: { pa: '134x80', fc: 80 }, ef: { geral: 'Após o nitrato: dor aliviada.' } },
      perola: 'Dor torácica típica com infra de ST e troponina subindo é IAM sem supra. ECG em até 10 min; sem supra, troponina na chegada e em 1 a 3 h. Tratamento: AAS 300 mg, anticoagulação (enoxaparina 1 mg/kg 12/12 h), nitrato para a dor (se a PA permitir e sem uso de sildenafila), betabloqueador oral se não houver contraindicação, estatina em dose alta e estratificação invasiva conforme o risco (GRACE). Fibrinolítico não tem lugar na SCA sem supra.'
    },
    {
      id: 'fa', via: 'porta', cor: 'amarelo', sexo: 'F', idade: [62, 80], semImg: ['pocus'],
      fala: 'Meu coração tá disparado e batendo descompassado faz uns três dias. Tô cansada.',
      hda: 'Palpitações irregulares há cerca de 3 dias (não sabe a hora exata em que começaram), cansaço aos esforços leves. Sem dor no peito, sem desmaio, sem falta de ar em repouso. Nunca teve isso.',
      ant: 'Hipertensa.', uso: 'Losartana.', alergia: 'Nega.',
      sv: { pa: '138x86', fc: 136, fr: 18, sat: 97, t: 36.5 },
      ef: {
        geral: 'Bom estado geral, corada, eupneica.',
        cv: 'Ritmo cardíaco irregularmente irregular, FC 136 bpm, com déficit de pulso. Sem sopros. Sem estase jugular.',
        resp: 'Sem estertores.'
      },
      ex: {
        ecg: 'Fibrilação atrial com resposta ventricular de 134 bpm: sem ondas P, intervalos RR irregulares, QRS estreito. Sem alterações isquêmicas.',
        bioq: 'Ureia 34 mg/dL · Creatinina 0,9 mg/dL · Na 140 · K 4,1 · Mg 2,0',
        trop: 'Troponina I ultrassensível: 12 ng/L (VR < 34). Negativa.',
        pocus: 'VE com função sistólica preservada. Átrio esquerdo aumentado. Sem derrame pericárdico. Sem linhas B.'
      },
      dx: 'Fibrilação atrial de alta resposta (início há mais de 48 h)',
      ddx: ['Flutter atrial', 'Taquicardia sinusal', 'Taquicardia supraventricular paroxística', 'Hipertireoidismo', 'Tromboembolismo pulmonar'],
      req: ['metoprolol', 'enoxaparina'], bom: ['mov'],
      ruim: {
        cardioversao: [-15, 'FA há mais de 48 h (ou de início incerto) não se cardioverte sem 3 semanas de anticoagulação ou eco transesofágico: risco de AVC.'],
        amiodarona: [-8, 'amiodarona pode reverter a FA (cardioversão química), com o mesmo risco de embolia na FA de mais de 48 h.'],
        adenosina: [-6, 'adenosina não reverte FA: só reduz a frequência por alguns segundos.']
      },
      essEx: ['ecg'], uteis: ['bioq', 'hemo', 'trop', 'pocus', 'rx', 'hgt', 'coag'],
      destino: { obs: 20, alta: 8, transf: 6 },
      pos: { sv: { fc: 92 }, ef: { cv: 'Após o betabloqueador: ritmo irregular, FC 92 bpm.' } },
      perola: 'FA estável: controle da frequência (betabloqueador ou diltiazem; digoxina ou amiodarona se houver disfunção de VE), alvo abaixo de 110 bpm em repouso. Controle do ritmo só com segurança: com início bem definido há menos de 24 h (diretriz europeia de 2024; as americanas aceitam até 48 h em quem tem baixo risco de AVC), pode-se cardioverter; com mais tempo ou início incerto, anticoagule por 3 semanas antes (ou faça eco transesofágico). Anticoagulação conforme o CHA₂DS₂-VA (a ESC 2024 deixou de pontuar o sexo; aqui: hipertensão e idade, 1 ponto de 65 a 74 anos e 2 a partir dos 75), de preferência com anticoagulante oral direto; 2 pontos ou mais é indicação clara. FA com instabilidade (hipotensão, dor, edema agudo, rebaixamento): cardioversão elétrica imediata.'
    },
    {
      id: 'pericardite', via: 'porta', cor: 'amarelo', sexo: 'M', idade: [20, 40],
      fala: 'Tô com uma dor no peito que piora quando respiro fundo e quando deito. Sentado e inclinado pra frente melhora.',
      hda: 'Dor torácica anterior em pontada há 2 dias, pior à inspiração profunda e ao deitar, aliviada sentado e inclinado para frente. Resfriado há 10 dias. Febre baixa.',
      ant: 'Hígido.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '124x78', fc: 102, fr: 20, sat: 98, t: 37.8 },
      ef: {
        cv: 'Atrito pericárdico na borda esternal esquerda, mais audível com o paciente inclinado para frente. Bulhas normofonéticas. Sem estase jugular e sem pulso paradoxal.'
      },
      ex: {
        ecg: 'Supradesnivelamento difuso do segmento ST, côncavo, em quase todas as derivações, com infradesnivelamento do segmento PR (e supra de PR em aVR). Sem imagem em espelho.',
        trop: 'Troponina I ultrassensível: 14 ng/L (VR < 34). Negativa.',
        pocus: 'Derrame pericárdico pequeno a moderado, em volta do coração (na frente do VD e atrás do VE), sem colapso das câmaras direitas. VE com contração normal.',
        hemo: 'Hb 14,8 g/dL · Leucócitos 11.200/mm³ · Plaquetas 260.000/mm³',
        rx: 'Área cardíaca normal, campos pulmonares limpos.'
      },
      dx: 'Pericardite aguda',
      ddx: ['IAM com supra de ST', 'Tromboembolismo pulmonar', 'Miocardite', 'Pneumotórax espontâneo', 'Dor torácica musculoesquelética'],
      req: [['ibuprofeno', 'aas'], 'colchicina'], bom: ['omeprazol'],
      ruim: {
        tenecteplase: [-20, 'fibrinólise na pericardite pode causar hemopericárdio e tamponamento.'],
        alteplase: [-20, 'fibrinólise na pericardite pode causar hemopericárdio e tamponamento.'],
        enoxaparina: [-10, 'anticoagulação na pericardite aumenta o risco de hemopericárdio.'],
        heparina: [-10, 'anticoagulação na pericardite aumenta o risco de hemopericárdio.'],
        corticoide: [-4, 'corticoide como primeira escolha aumenta a recorrência; fica para quem não pode usar AINE.'],
        prednisona: [-4, 'corticoide como primeira escolha aumenta a recorrência; fica para quem não pode usar AINE.']
      },
      essEx: ['ecg'], uteis: ['trop', 'pocus', 'hemo', 'rx', 'bioq'],
      destino: { alta: 20, obs: 5, transf: -5 },
      perola: 'Pericardite (diretriz ESC de 2025): 2 de 4 critérios (dor pleurítica que melhora sentado e inclinado para frente, atrito pericárdico, supra de ST difuso e côncavo com infra de PR, derrame pericárdico). Tratamento: AINE em dose alta (ibuprofeno 600 mg 8/8 h ou AAS 750–1.000 mg 8/8 h) por 1 a 2 semanas, com protetor gástrico, mais colchicina por 3 meses (reduz a recorrência). Interne se houver febre acima de 38 °C, derrame grande ou tamponamento, troponina elevada (miopericardite), imunossupressão, uso de anticoagulante ou falha do AINE.'
    },
    {
      id: 'toracica', via: 'porta', cor: 'verde', sexo: 'F', idade: [25, 45],
      fala: 'Tô com uma dor no peito do lado esquerdo que dói quando aperto e quando mexo o braço. Tô com medo de ser o coração.',
      hda: 'Dor em pontada ao lado esquerdo do esterno há 3 dias, que piora ao mexer o tronco, ao apertar o local e ao respirar fundo. Começou depois de uma mudança de casa carregando caixas. Sem falta de ar, sem sudorese, sem irradiação.',
      ant: 'Hígida. Não fuma. Não usa anticoncepcional.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '118x76', fc: 80, fr: 16, sat: 99, t: 36.5 },
      ef: {
        pele: 'Dor à palpação das junções costocondrais da 3ª e 4ª costelas à esquerda, que reproduz exatamente a queixa. Sem edema ou calor local. Panturrilhas livres.'
      },
      ex: {},
      dx: 'Dor torácica musculoesquelética (costocondrite)',
      ddx: ['Síndrome coronariana aguda', 'Tromboembolismo pulmonar', 'Pericardite aguda', 'Pneumotórax espontâneo', 'Herpes-zóster antes das vesículas'],
      req: [['ibuprofeno', 'dipirona', 'paracetamol', 'diclofenaco', 'cetoprofeno']], bom: [],
      ruim: {
        aas: [-3, 'sem suspeita de síndrome coronariana, AAS não tem indicação.'],
        enoxaparina: [-10, 'sem fator de risco nem sinal de TEP: anticoagulação sem indicação.'],
        tenecteplase: [-20, 'fibrinólise sem infarto é um erro grave.'],
        nitrato: [-4, 'nitrato sem suspeita de isquemia.']
      },
      essEx: ['ecg'], uteis: ['trop', 'rx'],
      destino: { alta: 20, obs: -5, transf: -15 },
      perola: 'Dor torácica que se reproduz à palpação e piora com o movimento, em jovem sem fatores de risco e com ECG normal, sugere causa musculoesquelética, mas só depois de pensar nas que matam: SCA, TEP, dissecção de aorta, pneumotórax, tamponamento e ruptura de esôfago. ECG em até 10 min é obrigatório em toda dor torácica. Com probabilidade clínica baixa e os critérios PERC todos negativos (idade < 50, FC < 100, SpO₂ ≥ 95%, sem hemoptise, estrogênio, TVP/TEP prévios, inchaço de perna ou cirurgia recente), nem o D-dímero é preciso. Trate com AINE e calor local.'
    }
  );
  C.push(
    {
      id: 'dispepsia', via: 'porta', cor: 'verde', sexo: 'M', idade: [22, 40], facil: true,
      fala: 'Tô com uma queimação no estômago depois que como e uma sensação de estufamento. Piorou essa semana.',
      hda: 'Queimação no epigástrio e plenitude depois das refeições há 3 semanas, pior com café e com jejum prolongado. Tomou ibuprofeno por vários dias por dor nas costas. Sem vômitos, sem fezes escuras, sem perda de peso, sem dificuldade para engolir.',
      ant: 'Hígido. Fuma 10 cigarros por dia.', uso: 'Ibuprofeno por conta própria.', alergia: 'Nega.',
      sv: { pa: '122x80', fc: 76, fr: 15, sat: 99, t: 36.4 },
      ef: {
        abd: 'Plano, flácido, dor leve à palpação profunda do epigástrio, sem defesa, sem massas, Murphy negativo.'
      },
      ex: {},
      dx: 'Dispepsia (gastrite por anti-inflamatório)',
      ddx: ['Úlcera péptica', 'Síndrome coronariana aguda', 'Pancreatite aguda', 'Colecistite aguda', 'Doença do refluxo gastroesofágico'],
      req: ['omeprazol'], bom: [],
      ruim: {
        cetoprofeno: [-8, 'o AINE é a provável causa: não trate a dor com outro AINE.'],
        diclofenaco: [-8, 'o AINE é a provável causa: não trate a dor com outro AINE.'],
        ibuprofeno: [-8, 'o AINE é a provável causa da gastrite.'],
        aas: [-6, 'AAS também agride a mucosa do estômago.']
      },
      essEx: [], uteis: ['hemo', 'ecg'],
      destino: { alta: 20, obs: -5, transf: -15 },
      perola: 'Dispepsia sem sinais de alarme (início depois dos 60 anos, sangramento, anemia, perda de peso, dificuldade para engolir, vômitos persistentes, massa) se trata sem exames: suspender o AINE, inibidor de bomba de prótons por 4 a 8 semanas e pesquisa de H. pylori (tratar se positivo). Sinais de alarme pedem endoscopia. Dor epigástrica em quem tem fator de risco cardiovascular pede ECG: o infarto inferior pode doer no estômago.'
    },
    {
      id: 'ait', via: 'porta', cor: 'amarelo', sexo: 'M', idade: [60, 78],
      fala: 'Agora há pouco meu braço direito ficou fraco e a fala enrolou. Durou uns vinte minutos e passou. Agora tô bem.',
      hda: 'Há 2 h, fraqueza súbita no braço direito e dificuldade para falar, por cerca de 20 min, com melhora completa. Sem cefaleia, sem convulsão, sem trauma. Teve um episódio igual, mais curto, há 3 dias.',
      ant: 'Hipertenso, diabético e tabagista.', uso: 'Enalapril e metformina.', alergia: 'Nega.',
      sv: { pa: '164x92', fc: 78, fr: 16, sat: 97, t: 36.5, hgt: 142 },
      ef: {
        cv: 'Ritmo regular. Sopro carotídeo à esquerda.',
        neuro: 'Glasgow 15, fala normal, sem déficits motores ou sensitivos, sem paralisia facial. NIHSS 0.'
      },
      ex: {
        ecg: 'Ritmo sinusal, FC 76 bpm, sobrecarga ventricular esquerda. Sem fibrilação atrial.',
        tc_cranio: 'Sem sangramentos, sem efeito de massa e sem sinais de isquemia aguda.'
      },
      dx: 'Ataque isquêmico transitório (ABCD2 = 6)',
      ddx: ['Hipoglicemia', 'Crise convulsiva com paralisia de Todd', 'Enxaqueca com aura', 'AVC isquêmico', 'Síncope'],
      req: ['aas', 'clopidogrel'], bom: ['mov'],
      ruim: {
        enoxaparina: [-8, 'sem FA ou outra fonte de êmbolo cardíaco comprovada, anticoagulação não é o tratamento do AIT.'],
        nifedipino: [-10, 'queda brusca da PA pode transformar o AIT em AVC.'],
        tenecteplase: [-20, 'o déficit sumiu: não há o que trombolisar, só risco de sangramento.'],
        alteplase: [-20, 'o déficit sumiu: não há o que trombolisar, só risco de sangramento.']
      },
      antes: {
        aas: { ex: 'tc_cranio', pronto: true, pts: -6, msg: 'antiagregante antes da tomografia: no déficit neurológico agudo, a TC afasta sangramento antes do AAS.' },
        clopidogrel: { ex: 'tc_cranio', pronto: true, pts: -6, msg: 'antiagregante antes da tomografia: no déficit neurológico agudo, a TC afasta sangramento antes do clopidogrel.' }
      },
      essEx: ['hgt', 'tc_cranio', 'ecg'], uteis: ['hemo', 'bioq', 'coag'],
      destino: { transf: 20, obs: 5, alta: -20 },
      perola: 'Déficit focal transitório que melhora por completo é AIT, mas o risco de AVC nos dias seguintes é alto. ABCD2: idade ≥ 60 (1), PA ≥ 140x90 (1), clínica (fraqueza de um lado 2; só fala 1), duração (≥ 60 min 2; 10 a 59 min 1) e diabetes (1). Glicemia, TC de crânio e ECG (procure FA) e, depois de afastar sangramento, antiagregação: no AIT de alto risco (ABCD2 ≥ 4) visto nas primeiras 24 h, AAS + clopidogrel (dose de ataque de 300 a 600 mg) por 21 dias e depois um só antiagregante, mais estatina de alta potência. O sopro carotídeo do lado do hemisfério afetado pede doppler: estenose sintomática de 50 a 99% vai para a endarterectomia, de preferência em até 2 semanas. Investigação rápida (doppler de carótidas, eco, monitorização) em até 24 h: com ABCD2 ≥ 4 ou episódios repetidos, interne.'
    },
    {
      id: 'abstinencia', via: 'porta', cor: 'amarelo', sexo: 'M', idade: [40, 60],
      fala: 'Tô tremendo inteiro, suando, não consigo dormir. Parei de beber anteontem porque passei mal.',
      hda: 'Bebe 1 litro de cachaça por dia há 20 anos. Última dose há 40 h. Desde ontem, tremor, sudorese, ansiedade, insônia, náuseas e “vultos” no canto do quarto à noite. Sem convulsão. Sem trauma.',
      ant: 'Etilismo. Hipertensão sem tratamento.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '162x98', fc: 118, fr: 20, sat: 97, t: 37.6, hgt: 98 },
      ef: {
        geral: 'Ansioso, sudoreico, inquieto, orientado no tempo e no espaço.',
        abd: 'Fígado palpável a 3 cm do rebordo, indolor.',
        neuro: 'Tremor de extremidades e de língua, reflexos vivos, sem déficits focais, sem sinais meníngeos. Escala CIWA-Ar: 18.'
      },
      ex: {
        bioq: 'Ureia 22 mg/dL · Creatinina 0,8 mg/dL · Na 134 · K 3,3 · Mg 1,4 mg/dL',
        hepat: 'TGO 112 U/L · TGP 54 U/L · GGT 380 U/L · Bilirrubina total 1,1 mg/dL',
        hemo: 'Hb 12,8 g/dL · VCM 104 fL · Leucócitos 7.100/mm³ · Plaquetas 118.000/mm³'
      },
      dx: 'Síndrome de abstinência alcoólica moderada (CIWA-Ar 18)',
      ddx: ['Delirium tremens', 'Hipoglicemia', 'Encefalopatia de Wernicke', 'Tireotoxicose', 'Intoxicação por estimulante'],
      req: ['diazepam', 'tiamina'], bom: ['potassio', 'magnesio', 'sf', 'mov'],
      ruim: {
        haloperidol: [-6, 'antipsicótico sozinho não trata a abstinência e reduz o limiar para convulsões: a base é o benzodiazepínico.'],
        glicose: [-6, 'glicose sem tiamina e sem hipoglicemia pode precipitar a encefalopatia de Wernicke.']
      },
      essEx: ['hgt'], uteis: ['bioq', 'hepat', 'hemo', 'ecg', 'gaso'],
      destino: { obs: 20, transf: 8, alta: -20 },
      pos: { sv: { fc: 94, pa: '142x88' }, ef: { neuro: 'Após o diazepam: tremor menor, mais calmo. CIWA-Ar: 8.' } },
      perola: 'A abstinência alcoólica começa 6 a 24 h depois da última dose; convulsões aparecem em 12 a 48 h e o delirium tremens em 48 a 96 h. Trate com benzodiazepínico guiado pela escala CIWA-Ar (diazepam 10 a 20 mg; lorazepam na hepatopatia grave), tiamina 100 a 300 mg EV antes de qualquer glicose, reposição de potássio e magnésio, hidratação e ambiente calmo. Antipsicótico só como adjuvante. Febre, confusão e alucinações intensas são delirium tremens: UTI.'
    },
    {
      id: 'agitacao', via: 'porta', cor: 'laranja', sexo: 'M', idade: [18, 35], quem: 'Mãe',
      fala: 'Meu filho não dorme há três dias, fala que tão querendo matar ele e quebrou as coisas em casa. Ele já teve isso antes.',
      hda: 'Esquizofrenia diagnosticada há 5 anos; parou a medicação há 2 meses. Há 1 semana desconfiado e ouvindo vozes; não dorme há 3 dias e ficou agressivo em casa. Segundo a mãe, não usa drogas. Sem febre, sem trauma, sem convulsão.',
      ant: 'Esquizofrenia.', uso: 'Risperidona (parou há 2 meses).', alergia: 'Nega.',
      sv: { pa: '146x90', fc: 108, fr: 20, sat: 98, t: 36.9, hgt: 104 },
      ef: {
        geral: 'Agitado, andando de um lado para o outro, gritando, desconfiado, ameaça a equipe. Não aceita conversar por muito tempo.',
        neuro: 'Vigil, orientado quanto a si mesmo, com alucinações auditivas e delírio de perseguição. Sem déficits focais aparentes, pupilas normais, sem rigidez de nuca.'
      },
      ex: {},
      dx: 'Agitação psicomotora em surto psicótico (esquizofrenia sem tratamento)',
      ddx: ['Intoxicação por cocaína ou anfetamina', 'Hipoglicemia', 'Delirium (causa orgânica)', 'Abstinência alcoólica', 'Mania (transtorno bipolar)'],
      req: [['haloperidol', 'midazolam']], bom: ['antihist'],
      ruim: {
        diazepam: [-3, 'diazepam IM tem absorção errática, e a via EV num paciente agitado é arriscada: prefira midazolam IM.'],
        propofol: [-10, 'anestesia geral para conter agitação, fora de uma intubação, é perigosa.'],
        etomidato: [-10, 'indutor anestésico não é tratamento de agitação.']
      },
      essEx: ['hgt'], uteis: ['bioq', 'hemo', 'ecg', 'tc_cranio', 'eas', 'gaso'],
      destino: { transf: 20, obs: 5, alta: -20 },
      pos: { sv: { fc: 90, pa: '132x82' }, ef: { geral: 'Após a medicação: mais calmo, sonolento, desperta ao chamado.' } },
      perola: 'Agitação: segurança da equipe primeiro, depois abordagem verbal (desescalonamento) e oferta de medicação oral. Se falhar, tranquilização rápida IM: haloperidol 5 mg + prometazina 50 mg, ou midazolam 5 a 15 mg (cuidado com a depressão respiratória se associar). Contenção mecânica só como último recurso, com monitorização. Sempre afaste causa orgânica: glicemia, sinais vitais, intoxicação, abstinência, infecção, trauma. Depois, avaliação psiquiátrica.'
    },
    {
      id: 'sincope', via: 'porta', cor: 'amarelo', sexo: 'F', idade: [18, 35],
      fala: 'Eu tava em pé na fila do banco, num calorão, comecei a suar, a vista escureceu e apaguei. Acordei logo.',
      hda: 'Perdeu a consciência há 1 h, depois de 40 min em pé num ambiente quente, com calor, náusea, sudorese e visão escurecendo antes. Caiu devagar e acordou em menos de 1 min, orientada, sem confusão. Sem palpitação, sem dor no peito, não fazia esforço. Não perdeu urina e não mordeu a língua. Nunca teve nada parecido. Ninguém na família morreu de forma súbita.',
      ant: 'Hígida.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '108x68', fc: 72, fr: 16, sat: 99, t: 36.4, hgt: 92 },
      ef: {
        cv: 'Ritmo regular, sem sopros. Sem hipotensão ao ficar em pé.'
      },
      ex: {
        ecg: 'Ritmo sinusal, FC 70 bpm. PR 160 ms, QRS 88 ms, QTc 410 ms. Sem pré-excitação, sem padrão de Brugada, sem sobrecargas.'
      },
      dx: 'Síncope vasovagal (reflexa)',
      ddx: ['Síncope por arritmia', 'Crise convulsiva', 'Hipoglicemia', 'Gravidez ectópica rota', 'Tromboembolismo pulmonar'],
      req: [], bom: ['sro'],
      ruim: {
        diazepam: [-4, 'não houve crise convulsiva.'],
        fenitoina: [-8, 'síncope não é epilepsia: anticonvulsivante sem indicação.']
      },
      essEx: ['ecg'], uteis: ['hgt', 'bhcg', 'hemo'],
      destino: { alta: 20, obs: 0, transf: -15 },
      perola: 'Síncope com gatilho (calor, muito tempo em pé, dor, emoção) e pródromo (calor, náusea, suor, visão escurecendo), recuperação rápida e completa, em jovem com ECG normal, é reflexa e de baixo risco: alta com orientações (hidratação, sal, reconhecer o pródromo e deitar com as pernas elevadas). Sinais de alto risco: síncope no esforço ou deitado, palpitação antes, cardiopatia, ECG alterado (QT longo, Brugada, pré-excitação, bloqueios), morte súbita na família. Em mulher em idade fértil, pense em gravidez.'
    },
    {
      id: 'cocaina', via: 'porta', cor: 'laranja', sexo: 'M', idade: [20, 35],
      fala: 'Comecei a sentir uma dor forte no peito e o coração disparado. Vou falar a verdade: usei cocaína na festa.',
      hda: 'Dor torácica em aperto há 1 h, iniciada cerca de 30 min depois de cheirar cocaína. Palpitações, sudorese e ansiedade. Bebeu cerveja. Nega outras drogas.',
      ant: 'Tabagista. Uso recreativo de cocaína.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '172x104', fc: 124, fr: 22, sat: 97, t: 37.7 },
      ef: {
        geral: 'Agitado, ansioso, sudoreico.',
        cp: 'Pupilas dilatadas, fotorreagentes.',
        cv: 'Taquicárdico, ritmo regular, sem sopros, pulsos simétricos nos 4 membros.'
      },
      ex: {
        ecg: 'Taquicardia sinusal, FC 122 bpm. Sem supra ou infra de ST, QRS estreito, QTc normal.',
        trop: 'Troponina I ultrassensível: 18 ng/L (VR < 34). Repetida em 3 h: 20 ng/L.',
        bioq: 'Ureia 30 mg/dL · Creatinina 1,0 mg/dL · Na 140 · K 3,8 · CPK 340 U/L',
        rx: 'Mediastino de largura normal, sem pneumotórax, sem consolidações.'
      },
      dx: 'Dor torácica associada à cocaína (síndrome simpatomimética)',
      ddx: ['IAM por vasoespasmo coronariano', 'Dissecção aguda de aorta', 'Pneumotórax espontâneo', 'Ataque de pânico', 'Tireotoxicose'],
      req: [['diazepam', 'midazolam'], 'aas'], bom: ['nitrato', 'mov', 'sf'],
      ruim: {
        metoprolol: [-12, 'betabloqueador na intoxicação por cocaína deixa o efeito alfa sem oposição: piora a hipertensão e o espasmo das coronárias.'],
        haloperidol: [-5, 'antipsicótico reduz o limiar para convulsões e piora a hipertermia: o benzodiazepínico vem primeiro.'],
        tenecteplase: [-15, 'sem supra de ST, fibrinólise não tem indicação.']
      },
      essEx: ['ecg'], uteis: ['trop', 'bioq', 'rx', 'hemo', 'hgt', 'eas'],
      destino: { obs: 20, transf: 5, alta: -15 },
      pos: { sv: { pa: '142x88', fc: 96 }, ef: { geral: 'Após o benzodiazepínico: mais calmo, dor menor.' } },
      perola: 'Na dor torácica por cocaína, o benzodiazepínico é a base (reduz a hiperatividade simpática, a PA e a FC), junto com AAS e nitrato. Evite betabloqueador na fase aguda. ECG e troponina seriada: a cocaína causa espasmo, trombose e infarto mesmo em jovens; lembre também da dissecção de aorta. Observe por 9 a 12 h; se ECG e troponina seguirem normais, alta com orientação sobre o uso.'
    },
    {
      id: 'periamigdaliano', via: 'porta', cor: 'amarelo', sexo: 'M', idade: [18, 35],
      fala: 'Minha garganta tá doendo demais de um lado só, não consigo engolir nem a saliva e a boca não abre direito.',
      hda: 'Dor de garganta há 5 dias que piorou muito há 2 dias, mais à esquerda, com dor para engolir, salivação, voz abafada (“batata quente”) e dificuldade para abrir a boca. Febre de 38,8 °C. Tomou amoxicilina por 2 dias por conta própria.',
      ant: 'Hígido.', uso: 'Amoxicilina há 2 dias.', alergia: 'Nega.',
      sv: { pa: '126x78', fc: 108, fr: 18, sat: 98, t: 38.6 },
      ef: {
        geral: 'Regular estado geral, febril, babando, voz abafada.',
        cp: 'Trismo (abre a boca 2 cm). Abaulamento do palato mole e do pilar amigdaliano à esquerda, com desvio da úvula para a direita e amígdala esquerda empurrada para o meio. Linfonodos cervicais dolorosos à esquerda. Sem estridor.'
      },
      ex: {
        hemo: 'Hb 14,6 g/dL · Leucócitos 17.800/mm³ com 10% de bastões · Plaquetas 290.000/mm³'
      },
      dx: 'Abscesso periamigdaliano',
      ddx: ['Faringoamigdalite estreptocócica', 'Celulite periamigdaliana', 'Abscesso retrofaríngeo', 'Epiglotite', 'Mononucleose infecciosa'],
      req: [['clindamicina', 'ceftriaxona', 'amoxclav']], bom: ['drenabscesso', 'dexametasona', 'dipirona'],
      ruim: {
        amoxicilina: [-4, 'amoxicilina oral não basta: há abscesso e o tratamento já falhou.'],
        azitromicina: [-4, 'macrolídeo oral não trata o abscesso.']
      },
      essEx: [], uteis: ['hemo', 'bioq'],
      destino: { transf: 20, obs: 6, alta: -15 },
      perola: 'Dor de garganta de um lado só, intensa, com trismo, voz de “batata quente”, abaulamento do palato e desvio da úvula: abscesso periamigdaliano. Tratamento: drenagem (punção aspirativa ou incisão, pelo otorrino ou médico treinado), antibiótico que cubra estreptococo e anaeróbios (amoxicilina + clavulanato ou clindamicina; EV se não engole), corticoide (reduz dor e trismo) e analgesia. Estridor, falta de ar ou inchaço no pescoço sugerem complicação que ameaça a via aérea.'
    },
    {
      id: 'hiperemese', via: 'porta', cor: 'amarelo', sexo: 'F', idade: [18, 32],
      fala: 'Tô grávida de nove semanas e não paro de vomitar. Não para nada no estômago, nem água.',
      hda: 'Gestação de 9 semanas pela data da última menstruação. Vômitos incontroláveis há 5 dias, mais de 10 vezes por dia, sem conseguir beber líquidos há 24 h. Perdeu 3 kg. Urina pouca e escura. Sem dor abdominal, sem sangramento, sem febre, sem diarreia.',
      ant: 'Primeira gestação. Hígida.', uso: 'Ácido fólico (vomita).', alergia: 'Nega.',
      sv: { pa: '98x62', fc: 112, fr: 18, sat: 99, t: 36.8, hgt: 82 },
      ef: {
        geral: 'Regular estado geral, desidratada ++/4+, mucosas secas, hálito cetônico.',
        abd: 'Flácido e indolor. Útero não palpável acima do púbis.'
      },
      ex: {
        eas: 'Densidade 1.032 · Cetonúria +++ · sem leucocitúria, sem nitrito.',
        bioq: 'Ureia 42 mg/dL · Creatinina 0,9 mg/dL · Na 133 · K 3,1 mEq/L',
        bhcg: 'Beta-hCG positivo: 98.000 mUI/mL.',
        usg_pelv: 'Gestação tópica única, embrião com batimentos cardíacos (160 bpm) e comprimento cabeça-nádega compatível com 9 semanas. Sem gestação múltipla e sem mola.',
        hemo: 'Hb 13,9 g/dL · Ht 42% · Leucócitos 9.800/mm³ · Plaquetas 260.000/mm³'
      },
      dx: 'Hiperêmese gravídica',
      ddx: ['Gastroenterite aguda', 'Mola hidatiforme', 'Gestação múltipla', 'Pielonefrite', 'Hipertireoidismo'],
      req: [['sf', 'ringer'], ['metoclopramida', 'ondansetrona', 'dimenidrinato']], bom: ['potassio', 'tiamina', 'omeprazol'],
      ruim: {
        sg5: [-3, 'soro glicosado antes da tiamina, em quem vomita há dias, pode precipitar a encefalopatia de Wernicke: hidrate com SF ou Ringer e dê tiamina.']
      },
      essEx: ['eas', 'bioq'], uteis: ['bhcg', 'usg_pelv', 'hemo', 'hgt', 'hepat'],
      destino: { obs: 20, transf: 8, alta: -10 },
      pos: { sv: { pa: '108x68', fc: 92 }, ef: { geral: 'Após hidratação e antiemético: os vômitos pararam; aceita pequenos goles de água.' } },
      perola: 'Hiperêmese: vômitos persistentes na gestação com perda de peso acima de 5%, desidratação, cetonúria e distúrbio de eletrólitos. Hidrate com SF ou Ringer, corrija o potássio, dê tiamina antes da glicose e antiemético (metoclopramida ou dimenidrinato; ondansetrona como alternativa). Ultrassom para afastar gestação múltipla e mola. Interne se ela não tolerar a via oral depois da hidratação.'
    },
    {
      id: 'abortamento', via: 'porta', cor: 'laranja', sexo: 'F', idade: [20, 38], semImg: ['usg_pelv'],
      fala: 'Tô grávida de uns dois meses e meio e tô sangrando muito, com cólica forte. Saíram uns pedaços.',
      hda: 'Gestação de 10 semanas pela data da última menstruação. Cólica no baixo ventre e sangramento vaginal há 6 h, que aumentou, com coágulos e “pedaços”. Trocou 6 absorventes encharcados. Tontura ao levantar.',
      ant: 'Terceira gestação (um parto normal e um aborto anterior). Tipo sanguíneo O positivo.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '102x64', fc: 112, fr: 20, sat: 98, t: 36.9 },
      ef: {
        geral: 'Pálida +/4+, ansiosa.',
        abd: 'Dor leve no hipogástrio, sem irritação peritoneal. Especular: sangramento ativo moderado vindo do colo, com restos ovulares no orifício externo. Toque: colo aberto, útero aumentado para 8 semanas, anexos livres.'
      },
      ex: {
        bhcg: 'Beta-hCG positivo: 12.400 mUI/mL.',
        usg_pelv: 'Cavidade uterina com conteúdo heterogêneo e irregular (restos ovulares, espessura de 28 mm), sem saco gestacional íntegro e sem embrião. Colo aberto. Anexos normais, sem líquido livre.',
        hemo: 'Hb 10,4 g/dL · Ht 31% · Leucócitos 11.000/mm³ · Plaquetas 230.000/mm³'
      },
      dx: 'Abortamento incompleto',
      ddx: ['Ameaça de abortamento', 'Gravidez ectópica', 'Mola hidatiforme', 'Abortamento infectado', 'Abortamento completo'],
      req: ['mov', ['sf', 'ringer']], bom: ['dipirona', 'escopolamina', 'ondansetrona'],
      ruim: {
        enoxaparina: [-15, 'anticoagular uma paciente que está sangrando.']
      },
      essEx: ['bhcg'], uteis: ['usg_pelv', 'hemo', 'coag', 'hgt'],
      destino: { transf: 20, obs: -10, alta: -30 },
      pos: { sv: { pa: '112x70', fc: 96 } },
      perola: 'Sangramento no início da gestação: confirme a gravidez (beta-hCG), veja se a paciente está estável e examine o colo. Colo aberto com restos ovulares é abortamento incompleto: estabilize (acesso, cristaloide), analgesia e esvaziamento do útero (AMIU até 12 semanas, ou misoprostol em casos selecionados) no hospital. Confira o tipo sanguíneo: se Rh negativo, imunoglobulina anti-D. Febre, dor e secreção com mau cheiro sugerem abortamento infectado: antibiótico e esvaziamento urgente.'
    },
    {
      id: 'tceleve', via: 'porta', cor: 'amarelo', sexo: 'M', idade: [70, 88],
      fala: 'Escorreguei no banheiro e bati a testa na pia. Não desmaiei, mas meu filho quis me trazer porque eu tomo remédio pra afinar o sangue.',
      hda: 'Queda da própria altura há 2 h, com trauma na testa. Sem perda de consciência, sem amnésia, sem vômitos, sem convulsão. Dor de cabeça leve. Usa varfarina por fibrilação atrial. Vacina antitetânica em dia.',
      ant: 'Fibrilação atrial e hipertensão.', uso: 'Varfarina 5 mg/dia e losartana.', alergia: 'Nega.',
      sv: { pa: '148x86', fc: 84, fr: 16, sat: 97, t: 36.4 },
      ef: {
        cp: 'Hematoma frontal à direita com laceração de 3 cm, de bordas regulares, sangrando pouco. Sem afundamento palpável, sem equimose atrás da orelha ou ao redor dos olhos, sem sangue no ouvido.',
        cv: 'Ritmo irregularmente irregular.',
        neuro: 'Glasgow 15, pupilas isocóricas e fotorreagentes, sem déficits focais.'
      },
      ex: {
        tc_cranio: 'Sem sangramentos intracranianos, sem fraturas, sem efeito de massa. Hematoma no couro cabeludo frontal à direita.',
        coag: 'TAP 32% · INR 2,6 · TTPa 34 s (na faixa terapêutica da varfarina).',
        ecg: 'Fibrilação atrial com resposta ventricular de 82 bpm.'
      },
      dx: 'TCE leve em idoso anticoagulado (TC normal)',
      ddx: ['Hematoma subdural agudo', 'Hematoma extradural', 'Síncope como causa da queda', 'Fratura de coluna cervical', 'Contusão cerebral'],
      req: ['sutura'], bom: ['dipirona', 'paracetamol'],
      ruim: {
        cetoprofeno: [-4, 'AINE num paciente anticoagulado com trauma de crânio.'],
        diclofenaco: [-4, 'AINE num paciente anticoagulado com trauma de crânio.'],
        dt: [-2, 'a vacina antitetânica está em dia.'],
        sat: [-3, 'vacinação antitetânica em dia: soro ou imunoglobulina antitetânica não tem indicação.']
      },
      essEx: ['tc_cranio', 'coag'], uteis: ['ecg', 'hemo', 'bioq', 'hgt', 'rx_ext'],
      destino: { obs: 20, alta: 0, transf: 5 },
      perola: 'No TCE leve com Glasgow 15, a maioria dos adultos jovens dispensa TC, mas idade de 65 anos ou mais, anticoagulação, vômitos repetidos, perda de consciência com amnésia, sinais de fratura de base do crânio ou mecanismo perigoso pedem TC. Anticoagulado com TC normal: observe e oriente os sinais de alarme (dor de cabeça que piora, vômitos, sonolência, confusão); repetir a TC é decisão caso a caso. Se houver sangramento intracraniano, reverta a anticoagulação (vitamina K e complexo protrombínico).'
    },
    {
      id: 'tvpdistal', via: 'porta', cor: 'amarelo', sexo: 'F', idade: [30, 45],
      fala: 'Fiz uma cirurgia plástica faz oito dias e agora a batata da minha perna esquerda tá doendo e um pouco inchada.',
      hda: 'Abdominoplastia com lipoaspiração há 8 dias; passou a maior parte do tempo deitada. Há 2 dias, dor na panturrilha esquerda ao andar e leve inchaço no tornozelo. Sem falta de ar, dor no peito, tosse com sangue ou desmaio.',
      ant: 'Hígida. Usava anticoncepcional oral (parou 1 mês antes da cirurgia).', uso: 'Analgésico e cinta compressiva.', alergia: 'Nega.',
      sv: { pa: '118x74', fc: 86, fr: 16, sat: 98, t: 37.1 },
      ef: {
        abd: 'Cicatriz da abdominoplastia em bom aspecto, com cinta compressiva.',
        pele: 'Panturrilha esquerda 2 cm mais grossa que a direita, dolorosa à palpação profunda, com edema discreto do tornozelo. Sem vermelhidão. Pulsos presentes.'
      },
      ex: {
        doppler: 'Trombose venosa profunda aguda nas veias tibiais posteriores esquerdas (panturrilha), distendidas e não compressíveis. Veias poplítea e femorais pérvias e compressíveis.',
        ddimero: 'D-dímero 1.850 ng/mL (VR < 500).',
        hemo: 'Hb 11,8 g/dL · Leucócitos 8.900/mm³ · Plaquetas 312.000/mm³'
      },
      dx: 'Trombose venosa profunda distal (veias da panturrilha) depois de cirurgia',
      ddx: ['Hematoma ou ruptura muscular', 'Celulite', 'Cisto de Baker roto', 'Linfedema', 'Edema pós-operatório'],
      req: ['enoxaparina'], bom: ['dipirona', 'paracetamol'],
      ruim: {
        cetoprofeno: [-4, 'AINE junto com anticoagulação aumenta o risco de sangramento, ainda mais no pós-operatório.'],
        aas: [-4, 'AAS não trata trombose venosa profunda.'],
        cefalexina: [-4, 'não é celulite: antibiótico sem indicação.']
      },
      essEx: ['doppler'], uteis: ['ddimero', 'hemo', 'bioq', 'coag', 'pocus', 'bhcg'],
      destino: { alta: 20, obs: 8, transf: 6 },
      perola: 'TVP distal isolada (veias da panturrilha, abaixo da poplítea) emboliza menos que a proximal. Com sintomas importantes ou fator de risco recente (cirurgia, imobilização), anticoagule por 3 meses; com poucos sintomas e baixo risco, uma alternativa é repetir o Doppler em 1 a 2 semanas para ver se o trombo cresce. Cirurgia plástica extensa (abdominoplastia com lipoaspiração), imobilidade e estrogênio são fatores de risco clássicos. Oriente os sinais de TEP.'
    },
    {
      id: 'hsa', via: 'porta', cor: 'laranja', sexo: 'F', idade: [25, 45],
      fala: 'Do nada me deu a pior dor de cabeça da minha vida, como uma pancada na nuca. Vomitei e a luz incomoda muito.',
      hda: 'Cefaleia súbita, de intensidade máxima em segundos, há 3 h, durante esforço na academia. Occipital, “a pior da vida”. Dois vômitos, fotofobia, nuca dura. Não desmaiou. Nunca teve dor assim; as dores de cabeça que costuma ter são leves e diferentes.',
      ant: 'Hipertensa e tabagista.', uso: 'Anticoncepcional oral.', alergia: 'Nega.',
      sv: { pa: '158x94', fc: 92, fr: 18, sat: 98, t: 37.0 },
      ef: {
        geral: 'Regular estado geral, prefere a sala escura, com as mãos na cabeça.',
        neuro: 'Glasgow 15, rigidez de nuca, Kernig e Brudzinski presentes, pupilas isocóricas e fotorreagentes, sem déficits focais. Fundo de olho sem papiledema.'
      },
      ex: {
        tc_cranio: 'Hemorragia subaracnoide nas cisternas da base (suprasselar), ao longo do tentório e nas fissuras sylvianas e inter-hemisférica. Cornos temporais e IV ventrículo dilatados (hidrocefalia inicial). Sem hematoma intraparenquimatoso.',
        ecg: 'Ritmo sinusal, FC 90 bpm. Ondas T invertidas e profundas nas precordiais e QTc de 480 ms.',
        liquor: 'Líquor hemorrágico que não clareia nos tubos sucessivos, com xantocromia.'
      },
      dx: 'Hemorragia subaracnoide (provável ruptura de aneurisma)',
      ddx: ['Enxaqueca', 'Meningite bacteriana', 'Síndrome de vasoconstrição cerebral reversível', 'Trombose venosa cerebral', 'Crise hipertensiva'],
      req: [['dipirona', 'paracetamol', 'morfina', 'tramadol']], bom: ['nimodipina', 'ondansetrona', 'metoclopramida', 'mov'],
      ruim: {
        aas: [-12, 'antiagregante numa hemorragia intracraniana.'],
        enoxaparina: [-15, 'anticoagular uma hemorragia intracraniana.'],
        heparina: [-15, 'anticoagular uma hemorragia intracraniana.'],
        cetoprofeno: [-8, 'AINE prejudica as plaquetas num sangramento.'],
        diclofenaco: [-8, 'AINE prejudica as plaquetas num sangramento.'],
        tenecteplase: [-20, 'trombólise numa hemorragia intracraniana é fatal.'],
        alteplase: [-20, 'trombólise numa hemorragia intracraniana é fatal.'],
        nifedipino: [-8, 'queda brusca da PA reduz a perfusão do cérebro.']
      },
      essEx: ['tc_cranio'], uteis: ['hemo', 'bioq', 'coag', 'ecg', 'hgt'],
      destino: { transf: 20, obs: -20, alta: -40 },
      pos: { ef: { neuro: 'Após a analgesia: dor menor; segue com rigidez de nuca, Glasgow 15, sem déficits.' } },
      perola: 'Cefaleia em trovoada (máxima em menos de 1 min), “a pior da vida”, com vômitos ou rigidez de nuca, é hemorragia subaracnoide até prova em contrário. A TC sem contraste nas primeiras 6 h detecta quase todas; se vier normal depois disso, faça a punção lombar (xantocromia). Confirmada: analgesia, antiemético, controle da PA (PAS < 160 com droga titulável), nimodipina 60 mg VO de 4/4 h por 21 dias, nada de antiagregante ou anticoagulante, e neurocirurgia com angiografia para tratar o aneurisma. Alterações do ECG são comuns (efeito neurogênico).'
    }
  );

  // ---------------------------------------------------------------- SAMU
  C.push(
    {
      id: 'meningite', via: 'samu', cor: 'vermelho', sexo: 'M', idade: [18, 30], resumo: 'jovem com febre alta, confusão e manchas roxas pelo corpo',
      ritmo: 'aesp', quem: 'Equipe do SAMU', bonus: { atb60: true }, semImg: ['pocus'],
      fala: 'Estudante, febre alta desde ontem e dor de cabeça forte. Hoje o colega de república achou ele confuso, com manchas roxas nas pernas.',
      hda: 'Febre alta e cefaleia intensa há 18 h, vômitos, depois sonolência e confusão. Manchas vermelho-arroxeadas que não somem ao apertar surgiram nas pernas há poucas horas. Mora em república. Sem trauma, sem convulsão.',
      ant: 'Hígido.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '92x54', fc: 128, fr: 24, sat: 95, t: 39.6, hgt: 104 },
      ef: {
        geral: 'Grave, sonolento, febril, extremidades frias.',
        neuro: 'Glasgow 13 (confuso), rigidez de nuca, Brudzinski positivo, sem déficits focais, pupilas isocóricas. Sem papiledema.',
        pele: 'Petéquias e púrpuras em membros inferiores e tronco, que não desaparecem à pressão. Enchimento capilar de 4 s.'
      },
      ex: {
        hemo: 'Hb 13,4 g/dL · Leucócitos 22.400/mm³ com 18% de bastões · Plaquetas 74.000/mm³',
        lactato: 'Lactato 4,2 mmol/L.',
        coag: 'TAP 58% · INR 1,5 · TTPa 42 s',
        bioq: 'Ureia 48 mg/dL · Creatinina 1,4 mg/dL · Na 136 · K 3,9',
        hemoc: 'Coletadas antes do antibiótico. Resultado em 48–72 h.',
        liquor: 'Líquor turvo: 2.800 células/mm³ (92% neutrófilos), proteínas 240 mg/dL, glicose 18 mg/dL (glicemia 104). Gram: diplococos gram-negativos.',
        tc_cranio: 'Sem lesões com efeito de massa, sem sangramentos, sem hidrocefalia.',
        pocus: 'Coração hiperdinâmico, VE pequeno. Veia cava inferior fina, colabando mais de 50% na inspiração. Pulmões com linhas A. FAST negativo.'
      },
      dx: 'Meningite meningocócica com meningococcemia (sepse)',
      ddx: ['Dengue grave', 'Leptospirose', 'Hemorragia subaracnoide', 'Encefalite herpética', 'Febre maculosa'],
      req: ['ceftriaxona', 'dexametasona', ['sf', 'ringer']], bom: ['mov', 'o2', 'dipirona'],
      ruim: {
        amoxicilina: [-10, 'antibiótico oral numa meningite com sepse.'],
        diazepam: [-4, 'sem crise convulsiva, sedação atrapalha a avaliação neurológica.']
      },
      essEx: ['hemoc'], uteis: ['hemo', 'lactato', 'coag', 'bioq', 'liquor', 'tc_cranio', 'hgt', 'gaso', 'pl', 'pocus'],
      destino: { transf: 20, obs: -20, alta: -40 },
      pos: { sv: { pa: '104x64', fc: 110 }, ef: { geral: 'Após volume e antibiótico: perfusão melhor, ainda sonolento.' } },
      perola: 'Febre, cefaleia, rigidez de nuca e alteração da consciência: meningite até prova em contrário; petéquias e púrpura que não somem à pressão sugerem meningococo. Não atrase o antibiótico: colha hemoculturas e dê ceftriaxona 2 g EV (12/12 h) na primeira hora, com dexametasona 10 mg EV antes ou junto da primeira dose. TC antes da punção só se houver déficit focal, convulsão, papiledema, Glasgow < 10 ou imunossupressão, e nunca à custa de atrasar o antibiótico. Trate o choque, notifique e faça a quimioprofilaxia (rifampicina) dos contactantes próximos.'
    },
    {
      id: 'eclampsia', via: 'samu', cor: 'vermelho', sexo: 'F', idade: [18, 30], resumo: 'gestante de 35 semanas que convulsionou em casa',
      ritmo: 'aesp', quem: 'Equipe do SAMU', convulsiona: true, paraCrise: ['magnesio', 'diazepam', 'midazolam'], img: { usg_pelv: 'preeclampsia' },
      fala: 'Gestante de 35 semanas, primeira gravidez. Convulsionou em casa e começou de novo agora, na ambulância.',
      hda: 'Primeira gestação, 35 semanas, pré-natal irregular. Dor de cabeça e “pontinhos na vista” desde ontem. Crise tônico-clônica generalizada em casa há 30 min, com recuperação parcial, e nova crise iniciada na ambulância.',
      ant: 'Primigesta.', uso: 'Sulfato ferroso.', alergia: 'Nega.',
      sv: { pa: '186x118', fc: 112, fr: 22, sat: 93, t: 37.2, hgt: 96 },
      ef: {
        geral: 'Em crise convulsiva generalizada, com edema de face e membros.',
        abd: 'Útero gravídico, altura uterina de 33 cm. Batimentos cardíacos fetais de 150 bpm.',
        neuro: 'Crise tônico-clônica generalizada em curso. Sem resposta. Pupilas isocóricas.'
      },
      ex: {
        eas: 'Proteínas +++',
        hemo: 'Hb 11,2 g/dL · Leucócitos 12.100/mm³ · Plaquetas 96.000/mm³',
        hepat: 'TGO 188 U/L · TGP 162 U/L · Bilirrubina total 1,6 mg/dL · DHL 820 U/L',
        bioq: 'Ureia 38 mg/dL · Creatinina 1,2 mg/dL · Na 136 · K 4,4',
        usg_pelv: 'Gestação única tópica, feto vivo, cefálico, biometria compatível com 34 semanas, líquido amniótico normal, placenta sem sinais de descolamento.'
      },
      dx: 'Eclâmpsia',
      ddx: ['Epilepsia', 'AVC hemorrágico', 'Hipoglicemia', 'Trombose venosa cerebral', 'Intoxicação exógena'],
      req: ['magnesio', 'hidralazina', 'o2'], bom: ['mov'],
      ruim: {
        diazepam: [-4, 'benzodiazepínico só se não houver sulfato de magnésio: o magnésio trata e previne novas crises.'],
        midazolam: [-4, 'benzodiazepínico só se não houver sulfato de magnésio: o magnésio trata e previne novas crises.'],
        fenitoina: [-8, 'fenitoína é inferior ao magnésio na eclâmpsia.'],
        antihip: [-10, 'captopril (IECA) é contraindicado na gestação.'],
        furosemida: [-8, 'diurético não trata a eclâmpsia.'],
        nifedipino: [-3, 'na gestação o nifedipino é dado por via oral, nunca sublingual.']
      },
      essEx: ['hgt'], uteis: ['eas', 'hemo', 'hepat', 'bioq', 'coag', 'usg_pelv', 'gaso'],
      destino: { transf: 20, obs: -20, alta: -40 },
      pos: { sv: { pa: '158x100', sat: 97 }, ef: { neuro: 'Após o sulfato de magnésio: a crise cessou. Sonolenta, Glasgow 12, reflexos patelares presentes.' } },
      perola: 'Convulsão em gestante depois de 20 semanas (ou no puerpério) com hipertensão é eclâmpsia. Proteja a via aérea, decúbito lateral esquerdo, O₂ e sulfato de magnésio (ataque de 4 a 6 g EV em 20 min, ou esquema de Pritchard, e manutenção), que trata e previne novas crises; o antídoto é o gluconato de cálcio. PA ≥ 160x110: hidralazina EV ou nifedipino VO. Plaquetas baixas e enzimas do fígado altas sugerem síndrome HELLP. A cura é o parto: estabilize e transfira para maternidade de alto risco.'
    },
    {
      id: 'tepmacico', via: 'samu', cor: 'vermelho', sexo: 'F', idade: [55, 75], resumo: 'mulher operada do joelho com falta de ar súbita, desmaio e pressão baixa',
      ritmo: 'aesp', quem: 'Equipe do SAMU', img: { pocus: 'tep', doppler: 'tep' },
      fala: 'Paciente operou o joelho há dez dias. Hoje, indo ao banheiro, ficou sem ar de repente e desmaiou. Tá com a pressão baixa.',
      hda: 'Prótese total do joelho direito há 10 dias, andando pouco, sem profilaxia depois da alta. Falta de ar súbita há 40 min, desmaio e dor torácica. Panturrilha direita inchada há 3 dias.',
      ant: 'Obesa e hipertensa.', uso: 'Losartana e analgésicos.', alergia: 'Nega.',
      sv: { pa: '78x48', fc: 128, fr: 32, sat: 84, t: 36.6 },
      ef: {
        geral: 'Grave, ansiosa, sudoreica, com cianose de extremidades.',
        cv: 'Taquicárdica, B2 hiperfonética, turgência jugular a 45°. Pulsos finos.',
        resp: 'Taquipneica, murmúrio vesicular presente bilateralmente, sem ruídos adventícios.',
        pele: 'Panturrilha direita edemaciada e dolorosa. Extremidades frias.'
      },
      ex: {
        ecg: 'Taquicardia sinusal, FC 126 bpm. Padrão S1Q3T3, bloqueio de ramo direito novo e inversão de T de V1 a V4.',
        pocus: 'VD muito dilatado (VD/VE > 1), septo retificado em “D”, sinal de McConnell. Veia cava inferior pletórica, sem variação. À compressão, veia poplítea direita não compressível, com trombo. Sem derrame pericárdico.',
        doppler: 'TVP aguda nas veias poplítea e tibiais posteriores direitas.',
        gaso: 'pH 7,32 · pCO₂ 30 mmHg · pO₂ 52 mmHg · HCO₃ 16 mEq/L · BE −8',
        lactato: 'Lactato 4,6 mmol/L.',
        trop: 'Troponina I ultrassensível: 210 ng/L (VR < 34).',
        ddimero: 'D-dímero acima de 10.000 ng/mL.',
        rx: 'Sem consolidações, sem derrame e sem pneumotórax.',
        angiotc: 'Trombos nas duas artérias pulmonares principais, estendendo-se aos ramos lobares. VD muito dilatado (VD/VE 1,5), septo retificado e refluxo de contraste para a veia cava inferior. Aorta normal.'
      },
      dx: 'Tromboembolismo pulmonar maciço (alto risco, com choque)',
      ddx: ['Choque cardiogênico por IAM', 'Tamponamento cardíaco', 'Pneumotórax hipertensivo', 'Choque séptico', 'Dissecção aguda de aorta'],
      req: ['o2', ['alteplase', 'tenecteplase'], ['heparina', 'enoxaparina'], 'noradrenalina'], bom: ['mov'],
      ruim: {
        furosemida: [-12, 'diurético num VD em falência e com hipotensão precipita a parada.'],
        nitrato: [-12, 'nitrato derruba a pré-carga do VD e a PA.'],
        nitroglicerina: [-12, 'nitrato derruba a pré-carga do VD e a PA.']
      },
      essEx: ['pocus'], uteis: ['ecg', 'gaso', 'lactato', 'trop', 'rx', 'doppler', 'ddimero', 'hemo', 'bioq', 'coag', 'hgt'],
      destino: { transf: 20, obs: -20, alta: -40 },
      pos: { sv: { pa: '104x64', fc: 108, sat: 92, fr: 24 }, ef: { geral: 'Após a trombólise: menos dispneica, perfusão melhor.' } },
      perola: 'TEP com hipotensão (PAS < 90 por mais de 15 min ou necessidade de vasopressor) é TEP de alto risco: trombólise sistêmica imediata (alteplase 100 mg em 2 h; tenecteplase em bolus é alternativa), heparina não fracionada e noradrenalina. Sem angiotomografia à mão, o POCUS com VD dilatado num paciente em choque autoriza a trombólise. Cuidado com volume em excesso e com a intubação, que podem levar o VD ao colapso. Se houver contraindicação à trombólise: embolectomia cirúrgica ou por cateter.'
    },
    {
      id: 'disseccao', via: 'samu', cor: 'vermelho', sexo: 'M', idade: [50, 70], resumo: 'hipertenso com dor no peito “rasgando” para as costas',
      ritmo: 'aesp', quem: 'Equipe do SAMU',
      fala: 'Paciente hipertenso, dor súbita muito forte no peito que vai pras costas; diz que parece que tá rasgando. A pressão tá bem mais alta no braço direito.',
      hda: 'Dor torácica súbita, máxima desde o início, há 1 h, “rasgando”, irradiada para as costas entre as escápulas. Sudorese. Hipertenso mal controlado. Sem desmaio.',
      ant: 'Hipertensão mal controlada, tabagista.', uso: 'Anlodipino (irregular).', alergia: 'Nega.',
      sv: { pa: '196x112', fc: 104, fr: 22, sat: 96, t: 36.4 },
      ef: {
        geral: 'Agitado pela dor, sudoreico, pálido.',
        cv: 'PA de 196x112 no braço direito e de 150x90 no esquerdo (diferença de 46 mmHg). Pulso radial esquerdo mais fraco. Sopro diastólico no foco aórtico (insuficiência aórtica). Sem turgência jugular.',
        neuro: 'Glasgow 15, sem déficits focais.'
      },
      ex: {
        ecg: 'Ritmo sinusal, FC 102 bpm, sobrecarga ventricular esquerda. Sem supradesnivelamento de ST.',
        rx: 'Alargamento do mediastino superior, com o contorno do botão aórtico irregular e apagado. Sem pneumotórax.',
        pocus: 'Raiz da aorta dilatada (46 mm) com uma linha móvel (flap) dentro da luz. Ao Doppler colorido, jato de insuficiência aórtica. Pequeno derrame pericárdico, sem colapso de câmaras. VE hipertrófico, com boa contração.',
        angiotc: 'Flap da íntima na aorta ascendente, dilatada (46 mm), separando a luz verdadeira da falsa; a dissecção segue pelo arco até a aorta descendente (tipo A de Stanford, DeBakey I). Pequeno derrame pericárdico. Artérias pulmonares sem falhas de enchimento.',
        trop: 'Troponina I ultrassensível: 22 ng/L (VR < 34).',
        bioq: 'Ureia 42 mg/dL · Creatinina 1,2 mg/dL · Na 140 · K 4,0',
        ddimero: 'D-dímero 4.800 ng/mL (VR < 500).'
      },
      dx: 'Dissecção aguda de aorta (tipo A de Stanford)',
      ddx: ['IAM com supra de ST', 'Tromboembolismo pulmonar', 'Pericardite aguda', 'Ruptura de esôfago', 'Pneumotórax espontâneo'],
      req: ['metoprolol', ['morfina', 'fentanil'], 'nitroprussiato'], bom: ['mov'],
      ruim: {
        aas: [-15, 'antiagregante numa dissecção de aorta aumenta o sangramento.'],
        clopidogrel: [-15, 'antiagregante numa dissecção de aorta aumenta o sangramento.'],
        enoxaparina: [-15, 'anticoagular uma dissecção de aorta pode ser fatal.'],
        heparina: [-15, 'anticoagular uma dissecção de aorta pode ser fatal.'],
        tenecteplase: [-25, 'trombólise numa dissecção de aorta é catastrófica.'],
        alteplase: [-25, 'trombólise numa dissecção de aorta é catastrófica.'],
        nifedipino: [-6, 'vasodilatador sem betabloqueio antes causa taquicardia reflexa e aumenta a força sobre a parede da aorta.']
      },
      essEx: ['ecg', ['rx', 'pocus', 'angiotc']], uteis: ['trop', 'hemo', 'bioq', 'coag', 'ddimero', 'gaso', 'hgt'],
      destino: { transf: 20, obs: -20, alta: -40 },
      pos: { sv: { pa: '118x72', fc: 64 }, ef: { geral: 'Após betabloqueador, vasodilatador e analgesia: dor menor, mais calmo.' } },
      perola: 'Dor torácica súbita, máxima desde o início, “rasgando” para as costas, com diferença de PA entre os braços, pulso fraco de um lado ou sopro de insuficiência aórtica: dissecção de aorta. Mediastino alargado e flap no POCUS reforçam; o diagnóstico é pela angiotomografia. Tratamento inicial: opioide para a dor, betabloqueador EV primeiro (FC < 60) e depois vasodilatador (nitroprussiato) até PAS de 100 a 120 mmHg. Nada de antiagregante, anticoagulante ou trombolítico. Tipo A (aorta ascendente) é cirurgia de emergência: transfira já.'
    },
    {
      id: 'triciclico', via: 'samu', cor: 'vermelho', sexo: 'F', idade: [25, 45], resumo: 'mulher sonolenta depois de tomar duas cartelas de antidepressivo',
      ritmo: 'fv', quem: 'Equipe do SAMU',
      fala: 'O marido achou ela sonolenta com duas cartelas vazias de amitriptilina do lado. Faz umas duas horas. No caminho ficou mais sonolenta e o coração tá acelerado.',
      hda: 'Ingeriu cerca de 40 comprimidos de amitriptilina 25 mg (1 g) há cerca de 2 h, com intenção suicida, depois de uma briga. Sonolência progressiva. Sem convulsão até agora. Sem outros remédios, segundo o marido.',
      ant: 'Depressão; uma tentativa de suicídio anterior.', uso: 'Amitriptilina 25 mg à noite.', alergia: 'Nega.',
      sv: { pa: '86x50', fc: 134, fr: 14, sat: 94, t: 37.9, hgt: 118 },
      ef: {
        geral: 'Sonolenta, pele quente e seca, rosto avermelhado.',
        cv: 'Taquicárdica, pulsos finos.',
        abd: 'Ruídos hidroaéreos diminuídos, bexiga palpável (retenção).',
        neuro: 'Glasgow 11 (abre os olhos ao chamado, palavras confusas, localiza a dor). Pupilas dilatadas, pouco fotorreagentes. Abalos musculares (mioclonias) esporádicos.'
      },
      ex: {
        ecg: 'Taquicardia sinusal, FC 132 bpm, QRS alargado (136 ms), onda R terminal em aVR de 4 mm, QTc de 520 ms.',
        gaso: 'pH 7,30 · pCO₂ 44 mmHg · HCO₃ 20 mEq/L · BE −5',
        bioq: 'Ureia 30 mg/dL · Creatinina 0,9 mg/dL · Na 138 · K 3,8'
      },
      dx: 'Intoxicação grave por antidepressivo tricíclico (amitriptilina)',
      ddx: ['Intoxicação por anticolinérgico', 'Intoxicação por benzodiazepínico', 'Intoxicação por opioide', 'Hipoglicemia', 'Encefalite'],
      req: ['bicarbonato', ['sf', 'ringer']], bom: ['mov', 'o2', 'noradrenalina'],
      ruim: {
        flumazenil: [-15, 'flumazenil na intoxicação por tricíclico pode desencadear convulsões que não cedem.'],
        fenitoina: [-8, 'fenitoína não trata a convulsão tóxica e pode piorar a arritmia (também bloqueia o sódio).'],
        amiodarona: [-10, 'amiodarona prolonga o QT e piora a cardiotoxicidade do tricíclico.'],
        haloperidol: [-8, 'antipsicótico prolonga o QT e reduz o limiar para convulsões.'],
        carvao: [-4, 'com o nível de consciência caindo, carvão sem via aérea protegida arrisca aspiração; só depois de intubar.']
      },
      essEx: ['ecg'], uteis: ['gaso', 'bioq', 'hgt', 'hemo', 'hepat'],
      destino: { transf: 20, obs: -20, alta: -40 },
      pos: { sv: { pa: '104x62', fc: 112 }, ef: { cv: 'Após o bicarbonato: QRS estreitou para 104 ms, pulsos mais cheios.' } },
      perola: 'Tricíclico em overdose bloqueia canais de sódio (QRS largo, R em aVR), tem efeito anticolinérgico (pupilas dilatadas, pele seca e quente, retenção urinária, intestino parado) e causa hipotensão, convulsões e arritmias, com piora rápida. QRS acima de 100 ms: bicarbonato de sódio 8,4% 1 a 2 mEq/kg EV em bolus, repetindo até estreitar (alvo de pH 7,45 a 7,55). Volume e noradrenalina para a hipotensão, benzodiazepínico para convulsões. Não use flumazenil, antiarrítmicos IA/IC ou amiodarona. Toda tentativa de suicídio pede avaliação psiquiátrica depois de estabilizar.'
    },
    {
      id: 'opioide', via: 'samu', cor: 'vermelho', sexo: 'M', idade: [60, 80], resumo: 'idoso com câncer, sonolento e respirando muito devagar',
      ritmo: 'aesp', quem: 'Esposa',
      fala: 'Ele tem câncer e toma morfina pra dor. Hoje tava com muita dor e acho que tomou a mais. Não acorda direito e tá respirando devagar.',
      hda: 'Câncer de próstata com metástases nos ossos, em uso de morfina de ação rápida. Dor intensa hoje; a esposa acha que ele tomou várias doses extras nas últimas 4 h. Sonolência progressiva e respiração lenta. Sem trauma.',
      ant: 'Câncer de próstata metastático. Insuficiência renal leve.', uso: 'Morfina 10 mg de 4/4 h e quando precisa; dipirona.', alergia: 'Nega.',
      sv: { pa: '104x62', fc: 58, fr: 6, sat: 82, t: 36.1, hgt: 112 },
      ef: {
        geral: 'Torporoso, lábios cianóticos.',
        resp: 'Respiração lenta e superficial, murmúrio vesicular presente bilateralmente.',
        neuro: 'Glasgow 8 (abre os olhos à dor, sons incompreensíveis, localiza). Pupilas puntiformes e simétricas. Sem déficits focais aparentes.'
      },
      ex: {
        gaso: 'pH 7,22 · pCO₂ 68 mmHg · pO₂ 50 mmHg · HCO₃ 27 mEq/L',
        bioq: 'Ureia 72 mg/dL · Creatinina 1,8 mg/dL · Na 137 · K 4,8',
        ecg: 'Bradicardia sinusal, FC 58 bpm, sem outras alterações.'
      },
      dx: 'Intoxicação por opioide (morfina) com depressão respiratória',
      ddx: ['Hipoglicemia', 'AVC de tronco cerebral', 'Hipercalcemia da malignidade', 'Intoxicação por benzodiazepínico', 'Sepse com encefalopatia'],
      req: ['naloxona', 'o2'], bom: ['mov'],
      ruim: {
        flumazenil: [-6, 'não há benzodiazepínico envolvido: o antídoto é a naloxona.'],
        glicose: [-6, 'glicemia normal: glicose hipertônica sem indicação.'],
        bicarbonato: [-6, 'acidose respiratória se corrige ventilando, não com bicarbonato.']
      },
      essEx: ['hgt'], uteis: ['gaso', 'bioq', 'ecg', 'hemo', 'hepat'],
      destino: { obs: 20, transf: 8, alta: -30 },
      pos: { sv: { fr: 14, sat: 95, fc: 76 }, ef: { neuro: 'Após a naloxona: desperta, Glasgow 15, queixa dor nas costas.' } },
      perola: 'Rebaixamento, pupilas puntiformes e respiração lenta: opioide. Ventile com bolsa-valva-máscara e O₂ e dê naloxona titulada (0,04 a 0,4 mg EV, repetindo a cada 2 a 3 min) até a FR passar de 12, não até acordar por completo: no usuário crônico e no paciente com dor de câncer, a dose alta precipita abstinência e dor intensa. A naloxona dura menos que a maioria dos opioides: observe e, se preciso, mantenha infusão. Na insuficiência renal a morfina se acumula; ajuste a analgesia antes da alta.'
    },
    {
      id: 'queimado', via: 'samu', cor: 'vermelho', sexo: 'M', idade: [25, 50], resumo: 'vítima de incêndio em casa, com queimaduras extensas e ficando rouca',
      ritmo: 'aesp', quem: 'Equipe do SAMU',
      fala: 'Incêndio em casa: ficou preso num cômodo fechado com fumaça por uns dez minutos. Queimadura no tronco e nos braços, e tá ficando rouco.',
      hda: 'Incêndio na casa há 50 min, preso em ambiente fechado com fumaça. Queimaduras na face, no tórax anterior e nos dois braços. Rouquidão que piora, tosse com escarro escuro. Pesa cerca de 80 kg.',
      ant: 'Hígido.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '132x84', fc: 124, fr: 28, sat: 94, t: 36.2 },
      ef: {
        geral: 'Agitado, com dor intensa, voz rouca.',
        cp: 'Queimadura de face, pelos do nariz chamuscados, fuligem no nariz e na orofaringe, lábios inchados. Estridor inspiratório leve.',
        resp: 'Taquipneico, roncos difusos. Escarro com fuligem (carbonáceo).',
        neuro: 'Glasgow 15, agitado.',
        pele: 'Queimaduras de 2º grau (superficial e profundo) e áreas de 3º grau no tórax anterior, no abdome superior e nos dois braços, somando cerca de 30% da superfície corporal. Sem lesões circulares em volta dos membros.'
      },
      ex: {
        gaso: 'pH 7,33 · pCO₂ 38 mmHg · pO₂ 88 mmHg · HCO₃ 19 mEq/L · Carboxi-hemoglobina 18%',
        lactato: 'Lactato 3,4 mmol/L.',
        rx: 'Sem alterações agudas (a lesão por inalação costuma aparecer no raio-X depois de 24 a 48 h).',
        hemo: 'Hb 16,8 g/dL · Ht 50% (hemoconcentração) · Leucócitos 15.200/mm³ · Plaquetas 250.000/mm³',
        bioq: 'Ureia 34 mg/dL · Creatinina 1,0 mg/dL · Na 138 · K 4,6 · CPK 620 U/L'
      },
      dx: 'Grande queimado com lesão inalatória (30% da superfície corporal)',
      ddx: ['Intoxicação por monóxido de carbono isolada', 'Intoxicação por cianeto', 'Trauma associado (queda, explosão)', 'Queimadura de 2º grau localizada', 'Broncoespasmo pela fumaça'],
      req: ['o2', 'iot', ['ringer', 'sf'], ['morfina', 'fentanil']], bom: ['mov', 'etomidato', 'cetamina', 'rocuronio', 'succinilcolina'],
      ruim: {
        corticoide: [-6, 'corticoide não protege a via aérea e aumenta a infecção no queimado.'],
        ceftriaxona: [-6, 'antibiótico profilático não está indicado no grande queimado.'],
        furosemida: [-10, 'o queimado perde volume muito rápido: diurético piora o choque.']
      },
      essEx: ['gaso'], uteis: ['lactato', 'rx', 'hemo', 'bioq', 'eas', 'ecg', 'hgt', 'coag'],
      destino: { transf: 20, obs: -20, alta: -40 },
      pos: { sv: { sat: 99, fr: 16, fc: 108 }, ef: { resp: 'Intubado, ventilando com O₂ a 100%, sem estridor.' } },
      perola: 'No queimado, a via aérea vem primeiro: rouquidão, estridor, fuligem na boca, pelos do nariz queimados, escarro com fuligem e queimadura de face indicam lesão inalatória, e o inchaço piora em horas. Intube cedo, com tubo calibroso. O₂ a 100% trata o monóxido de carbono (a SpO₂ engana). Reposição pela fórmula de Parkland: 2 a 4 mL × peso × % de superfície queimada (2º e 3º graus) de Ringer lactato em 24 h, metade nas primeiras 8 h, ajustada pela diurese (0,5 mL/kg/h). Analgesia com opioide, evite hipotermia, cubra com campos limpos e transfira para um centro de queimados.'
    },
    {
      id: 'hemotorax', via: 'samu', cor: 'vermelho', sexo: 'M', idade: [20, 45], resumo: 'motociclista com trauma no tórax, falta de ar e pressão caindo',
      ritmo: 'aesp', quem: 'Equipe do SAMU',
      fala: 'Caiu de moto e bateu o lado esquerdo do peito no meio-fio. Tá com falta de ar, a saturação caindo e a pressão baixando.',
      hda: 'Queda de moto há 40 min, com trauma no tórax à esquerda. Dor intensa no hemitórax esquerdo, pior ao respirar, e falta de ar progressiva. Sem trauma de crânio, consciente o tempo todo.',
      ant: 'Hígido.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '92x58', fc: 124, fr: 30, sat: 89, t: 36.1 },
      ef: {
        geral: 'Ansioso, pálido, sudoreico, com colar cervical.',
        cv: 'Taquicárdico, pulsos finos, sem turgência jugular.',
        resp: 'Expansibilidade reduzida à esquerda, macicez à percussão da base esquerda, murmúrio vesicular muito diminuído na metade inferior do hemitórax esquerdo. Crepitação de costelas à esquerda. Traqueia centrada.',
        abd: 'Flácido, sem dor.'
      },
      ex: {
        rx: 'Radiografia no leito (AP): hemitórax esquerdo difusamente mais velado que o direito, pelo sangue espalhado no dorso com o paciente deitado (hemotórax). Fraturas desviadas do 5º ao 8º arcos costais à esquerda. Sem pneumotórax visível, mediastino centrado.',
        pocus: 'Grande coleção de líquido na base esquerda, acima do diafragma (hemotórax). FAST abdominal negativo. Pericárdio sem derrame. Deslizamento pleural presente à direita.',
        hemo: 'Hb 10,6 g/dL · Ht 32% · Leucócitos 13.800/mm³ · Plaquetas 220.000/mm³',
        lactato: 'Lactato 3,6 mmol/L.',
        gaso: 'pH 7,31 · pCO₂ 36 mmHg · pO₂ 58 mmHg · HCO₃ 18 mEq/L'
      },
      dx: 'Hemotórax traumático à esquerda',
      ddx: ['Pneumotórax hipertensivo', 'Contusão pulmonar', 'Tamponamento cardíaco', 'Lesão de aorta torácica', 'Ruptura do diafragma'],
      req: ['o2', 'drenagem', ['ringer', 'sf']], bom: ['mov', 'tranexamico', 'morfina'],
      ruim: {
        descompressao: [-6, 'não há pneumotórax hipertensivo (traqueia centrada, sem hipertimpanismo): a punção não drena sangue.'],
        enoxaparina: [-15, 'anticoagular quem está sangrando.'],
        noradrenalina: [-8, 'choque hemorrágico se trata com volume e controle do sangramento, não com vasopressor.']
      },
      essEx: [['rx', 'pocus']], uteis: ['hemo', 'lactato', 'gaso', 'coag', 'ecg', 'hgt', 'tc_abd'],
      destino: { transf: 20, obs: -20, alta: -40 },
      pos: { sv: { sat: 95, fr: 22, pa: '108x66', fc: 108 }, ef: { resp: 'Após a drenagem: saíram 900 mL de sangue; murmúrio vesicular melhor à esquerda.' } },
      perola: 'Trauma de tórax com macicez e murmúrio abolido na base é hemotórax: dreno torácico (28 a 32 Fr no adulto, pelo ATLS) no 5º espaço intercostal, entre as linhas axilares anterior e média. Saída inicial de 1.500 mL ou mais, mais de 200 mL/h por 2 a 4 h ou instabilidade persistente indicam toracotomia. Diferencie do pneumotórax hipertensivo (hipertimpanismo, desvio da traqueia, turgência jugular), que se trata primeiro com punção. Reposição criteriosa (hipotensão permissiva) e ácido tranexâmico em até 3 h.'
    },
    {
      id: 'avch', via: 'samu', cor: 'vermelho', sexo: 'M', idade: [65, 82], resumo: 'idoso hipertenso com fraqueza súbita do lado direito e vômitos',
      ritmo: 'aesp', quem: 'Filha',
      fala: 'Meu pai tava vendo TV, reclamou de dor de cabeça, vomitou e o lado direito do corpo ficou mole. Ele não toma o remédio da pressão direito.',
      hda: 'Há 1 h, dor de cabeça súbita, vômitos e fraqueza progressiva no braço e na perna direitos, com fala arrastada. Hipertenso há 20 anos, toma os remédios de forma irregular. Não usa anticoagulante. Sem trauma.',
      ant: 'Hipertensão há 20 anos, doença coronariana.', uso: 'Losartana e anlodipino (irregular).', alergia: 'Nega.',
      sv: { pa: '214x118', fc: 66, fr: 18, sat: 95, t: 36.8, hgt: 148 },
      ef: {
        geral: 'Sonolento, vomitou uma vez na sala.',
        cv: 'Ritmo regular.',
        neuro: 'Glasgow 13 (abre os olhos ao chamado, confuso, obedece). Hemiparesia direita (força grau 2 no braço e 3 na perna), sensibilidade diminuída à direita, disartria. Pupilas isocóricas. NIHSS estimado: 14.'
      },
      ex: {
        tc_cranio: 'Hematoma intraparenquimatoso agudo no tálamo e nos núcleos da base à esquerda, de cerca de 3 cm, que se estende para o III ventrículo e os ventrículos laterais. Desvio da linha média de 2 mm.',
        ecg: 'Ritmo sinusal, FC 64 bpm, sobrecarga ventricular esquerda.',
        coag: 'TAP 96% · INR 1,0 · TTPa 30 s',
        bioq: 'Ureia 46 mg/dL · Creatinina 1,3 mg/dL · Na 138 · K 4,1'
      },
      dx: 'AVC hemorrágico (hemorragia intraparenquimatosa hipertensiva)',
      ddx: ['AVC isquêmico', 'Hipoglicemia', 'Tumor cerebral com sangramento', 'Encefalopatia hipertensiva', 'Hematoma subdural'],
      req: ['mov', ['nitroprussiato', 'metoprolol']], bom: ['ondansetrona', 'metoclopramida', 'dipirona'],
      ruim: {
        aas: [-12, 'antiagregante numa hemorragia cerebral.'],
        clopidogrel: [-12, 'antiagregante numa hemorragia cerebral.'],
        enoxaparina: [-15, 'anticoagular uma hemorragia cerebral.'],
        heparina: [-15, 'anticoagular uma hemorragia cerebral.'],
        tenecteplase: [-25, 'trombólise numa hemorragia cerebral é fatal.'],
        alteplase: [-25, 'trombólise numa hemorragia cerebral é fatal.'],
        nifedipino: [-8, 'nifedipino sublingual derruba a PA de forma imprevisível: use droga EV titulável.'],
        nitroglicerina: [-4, 'nitroglicerina aumenta a pressão intracraniana; prefira outra droga titulável.'],
        glicose: [-6, 'glicemia normal: glicose sem indicação.']
      },
      essEx: ['hgt', 'tc_cranio'], uteis: ['ecg', 'coag', 'hemo', 'bioq', 'gaso'],
      destino: { transf: 20, obs: -20, alta: -40 },
      pos: { sv: { pa: '158x92' } },
      perola: 'Pela clínica, AVC hemorrágico e isquêmico se confundem (dor de cabeça, vômitos e rebaixamento sugerem sangramento): a TC sem contraste decide. Na hemorragia intraparenquimatosa: cabeceira a 30°, glicemia, reverter anticoagulação se houver, baixar a PAS para cerca de 140 mmHg (entre 130 e 150) com droga EV titulável nas primeiras horas, sem quedas bruscas, tratar convulsão e febre, e neurocirurgia (o sangue nos ventrículos pode causar hidrocefalia e pedir derivação). Nada de antiagregante, anticoagulante ou trombolítico.'
    },
    {
      id: 'tv', via: 'samu', cor: 'vermelho', sexo: 'M', idade: [55, 75], resumo: 'cardiopata com coração disparado, tontura e pressão baixa',
      ritmo: 'fv', quem: 'Equipe do SAMU', img: { pocus: 'eap' },
      fala: 'Paciente que infartou há dois anos, começou com o coração disparado e tontura há meia hora. Pressão baixa e o monitor mostrando taquicardia de QRS largo.',
      hda: 'IAM anterior há 2 anos, com coração fraco desde então. Palpitações súbitas há 30 min, tontura, mal-estar e dor torácica leve. Sem desmaio.',
      ant: 'IAM prévio, insuficiência cardíaca (fração de ejeção de 30%), hipertensão.', uso: 'Carvedilol, enalapril, espironolactona e AAS.', alergia: 'Nega.',
      sv: { pa: '78x46', fc: 182, fr: 24, sat: 93, t: 36.4 },
      ef: {
        geral: 'Pálido, sudoreico, sonolento, responde devagar.',
        cv: 'Taquicardia regular a 180 bpm, pulsos finos, enchimento capilar de 4 s.',
        resp: 'Estertores nas bases.',
        neuro: 'Glasgow 14.'
      },
      ex: {
        ecg: 'Taquicardia de QRS largo (160 ms), regular e monomórfica, FC 180 bpm, com dissociação atrioventricular e batimentos de fusão: taquicardia ventricular.',
        bioq: 'Ureia 52 mg/dL · Creatinina 1,3 mg/dL · Na 136 · K 3,4 · Mg 1,6',
        trop: 'Troponina I ultrassensível: 48 ng/L (VR < 34).',
        pocus: 'Linhas B nas bases. VE dilatado, com hipocinesia difusa. Veia cava inferior pletórica. Sem derrame pericárdico.'
      },
      dx: 'Taquicardia ventricular monomórfica instável',
      ddx: ['Taquicardia supraventricular com aberrância', 'Fibrilação atrial pré-excitada', 'Flutter atrial com bloqueio de ramo', 'Hipercalemia', 'Taquicardia sinusal com bloqueio de ramo'],
      req: ['cardioversao'], bom: ['amiodarona', 'magnesio', 'potassio', 'mov', 'midazolam', 'etomidato'],
      ruim: {
        adenosina: [-6, 'com instabilidade, não se perde tempo com adenosina: cardioversão elétrica.'],
        metoprolol: [-10, 'betabloqueador EV num paciente em choque piora a hipotensão.']
      },
      essEx: ['ecg'], uteis: ['bioq', 'trop', 'pocus', 'gaso', 'hemo', 'rx', 'hgt'],
      destino: { transf: 20, obs: -20, alta: -40 },
      pos: { sv: { pa: '108x68', fc: 92, sat: 95 }, ef: { cv: 'Após a cardioversão: ritmo sinusal, FC 92 bpm, pulsos mais cheios.' } },
      perola: 'Taquicardia de QRS largo é ventricular até prova em contrário, ainda mais em quem já infartou. Instável (hipotensão, rebaixamento, dor isquêmica, congestão): cardioversão elétrica sincronizada imediata (com sedação, se houver tempo), começando com 100 J no bifásico. Estável: amiodarona 150 mg EV em 10 min (ou procainamida). Corrija o potássio (> 4) e o magnésio (> 2). Sem pulso, é parada: desfibrile. Depois, investigue isquemia e avalie cardiodesfibrilador implantável.'
    },
    {
      id: 'ehh', via: 'samu', cor: 'vermelho', sexo: 'F', idade: [70, 88], resumo: 'idosa muito sonolenta e desidratada, com glicemia “HI” no aparelho',
      ritmo: 'aesp', quem: 'Cuidadora', bonus: { atb60: true }, semImg: ['pocus'],
      fala: 'Ela é diabética, tá há uns cinco dias bebendo muita água e urinando muito, e hoje não acordava direito. O aparelho de glicose só marca HI.',
      hda: 'Diabetes tipo 2, toma metformina de forma irregular. Infecção urinária há 1 semana, sem tratamento. Urina muito, muita sede e fraqueza há 5 dias; hoje sonolenta e confusa. Bebeu pouco líquido nos últimos 2 dias.',
      ant: 'Diabetes tipo 2 e hipertensão. Mora com uma cuidadora.', uso: 'Metformina (irregular), losartana e hidroclorotiazida.', alergia: 'Nega.',
      sv: { pa: '96x58', fc: 116, fr: 22, sat: 96, t: 37.8, hgt: 'HI (acima de 600)' },
      ef: {
        geral: 'Grave, sonolenta, desidratada ++++/4+, mucosas muito secas, turgor diminuído.',
        resp: 'Respiração normal, sem padrão de Kussmaul, sem hálito cetônico.',
        abd: 'Dor leve no hipogástrio.',
        neuro: 'Glasgow 12, sem déficits focais, sem rigidez de nuca.'
      },
      ex: {
        bioq: 'Glicose 986 mg/dL · Na 148 mEq/L (corrigido: 162) · K 4,1 mEq/L · Ureia 112 mg/dL · Creatinina 2,2 mg/dL · Osmolalidade efetiva calculada: 351 mOsm/kg',
        gaso: 'pH 7,33 · pCO₂ 36 mmHg · HCO₃ 20 mEq/L · BE −4',
        eas: 'Glicosúria ++++ · Cetonúria em traços · mais de 50 leucócitos/campo · Nitrito positivo',
        hemo: 'Hb 15,8 g/dL · Leucócitos 16.400/mm³ com 8% de bastões · Plaquetas 280.000/mm³',
        lactato: 'Lactato 2,6 mmol/L.',
        pocus: 'Veia cava inferior fina e colapsável. Coração hiperdinâmico. Pulmões com linhas A.'
      },
      dx: 'Estado hiperglicêmico hiperosmolar (com infecção urinária)',
      ddx: ['Cetoacidose diabética', 'AVC', 'Sepse com encefalopatia', 'Hipernatremia por desidratação', 'Meningite'],
      req: [['sf', 'ringer'], 'insulina', 'ceftriaxona'], bom: ['mov', 'potassio'],
      ruim: {
        glicose: [-15, 'glicose hipertônica com a glicemia perto de 1.000.'],
        bicarbonato: [-8, 'não há acidose grave: bicarbonato sem indicação.'],
        furosemida: [-10, 'diurético numa paciente gravemente desidratada.'],
        sg5: [-6, 'soro glicosado no início, com glicemia perto de 1.000, só atrapalha.']
      },
      antes: { insulina: { ex: 'bioq', pronto: true, pts: -8, msg: 'insulina antes de conhecer o potássio (e de hidratar) pode causar hipocalemia grave e colapso circulatório.' } },
      essEx: ['bioq'], uteis: ['hgt', 'gaso', 'eas', 'hemo', 'lactato', 'hemoc', 'ecg', 'rx', 'pocus'],
      destino: { transf: 20, obs: -10, alta: -40 },
      pos: { sv: { pa: '112x68', fc: 98, hgt: 380 }, ef: { geral: 'Após volume e insulina: mais desperta, mucosas menos secas.' } },
      perola: 'Estado hiperglicêmico hiperosmolar (consenso internacional de 2024): glicemia de 600 mg/dL ou mais, osmolalidade efetiva acima de 300 mOsm/kg (aqui, 351), sem cetose importante (beta-hidroxibutirato abaixo de 3,0 mmol/L, cetonúria abaixo de 2+) e sem acidose (pH ≥ 7,3), em idoso com desidratação grave e alteração da consciência, quase sempre com um gatilho (infecção, AVC, infarto, diuréticos). O primeiro e mais importante tratamento é volume: SF 0,9% ou cristaloide balanceado, 500 a 1.000 mL/h nas primeiras 2 a 4 h (com cautela em cardiopatas, renais e idosos frágeis), depois conforme a hidratação e o sódio. Dose o potássio antes da insulina: com K abaixo de 3,5, reponha e adie a insulina. Sem cetose importante, a insulina é em dose fixa baixa, 0,05 U/kg/h. Corrija devagar: glicemia caindo no máximo 90 a 120 mg/dL por hora, sódio no máximo 10 mEq/L em 24 h e osmolalidade 3 a 8 mOsm/kg por hora (risco de edema cerebral). Trate o gatilho, previna trombose e interne.'
    }
  );

  D.CASOS.push(...C);
})();
