/* Plantão na UPA — causas reversíveis da parada cardiorrespiratória (5 H e 5 T):
   o tratamento de cada uma, os botões da reanimação e a causa provável de cada caso
   que pode parar (vermelhos e laranjas). Usado por rcp.js; não depende do motor 3D.
   Expõe window.UPA_CAUSAS = { causas, acoes, casos, deCaso(id) }.
   Base: AHA 2025 (Parte 9, suporte avançado; Parte 10, circunstâncias especiais),
   ERC 2025 e ATLS 10ª ed. (ver js/referencias.js, caso pcr). */
window.UPA_CAUSAS = (() => {
  'use strict';

  // g: grupo (H ou T) · n: nome · trat: como se corrige (vai para o feedback e a lista de estudos)
  const causas = {
    hipoxia: { g: 'H', n: 'Hipóxia', trat: 'via aérea avançada (intubação ou dispositivo supraglótico) com O₂ a 100% e capnografia' },
    hipovolemia: { g: 'H', n: 'Hipovolemia', trat: 'volume rápido: cristaloide em bolus e, na hemorragia, sangue, ácido tranexâmico e controle do sangramento' },
    acidose: { g: 'H', n: 'H⁺ (acidose)', trat: 'ventilação adequada e, na acidose metabólica grave que já existia antes da parada, bicarbonato de sódio' },
    potassio: { g: 'H', n: 'Hipo/hipercalemia', trat: 'hipercalemia: gluconato de cálcio, insulina com glicose e bicarbonato; hipocalemia: cloreto de potássio e sulfato de magnésio EV' },
    hipotermia: { g: 'H', n: 'Hipotermia', trat: 'aquecimento ativo (soro aquecido, manta térmica) e reanimação prolongada' },
    tensao: { g: 'T', n: 'Tensão no tórax (pneumotórax hipertensivo)', trat: 'descompressão imediata (agulha ou toracostomia digital) e drenagem torácica' },
    tamponamento: { g: 'T', n: 'Tamponamento cardíaco', trat: 'pericardiocentese guiada por ultrassom (no trauma, toracotomia de reanimação)' },
    toxinas: { g: 'T', n: 'Toxinas', trat: 'antídoto específico: naloxona (opioide), bicarbonato (tricíclico, cocaína), atropina (organofosforado e carbamato), glicose (insulina), hidroxocobalamina (cianeto)' },
    tep: { g: 'T', n: 'Trombose pulmonar (TEP)', trat: 'trombolítico (alteplase) e reanimação por 60 a 90 min depois da dose' },
    coronaria: { g: 'T', n: 'Trombose coronária (IAM)', trat: 'tratar a FV/TV (choque, adrenalina, amiodarona) e, com o retorno da circulação, ECG e reperfusão (angioplastia pela regulação)' }
  };

  // Botões de correção. c: causa que o botão trata · b: rótulo · log: o que a equipe faz.
  // dano: quando a ação vira erro se a causa não estiver presente (as outras são só "sem indicação").
  const acoes = [
    { id: 'via', c: 'hipoxia', b: 'IOT + O₂ 100%', log: 'Via aérea avançada (intubação) com O₂ a 100% e capnografia; uma ventilação a cada 6 s, sem pausar as compressões.' },
    { id: 'volume', c: 'hipovolemia', b: 'Volume / sangue', log: 'Cristaloide aquecido em bolus por dois acessos calibrosos; sangue O negativo e ácido tranexâmico se for hemorragia.' },
    { id: 'bicarbonato', c: 'acidose', b: 'Bicarbonato 1 mEq/kg', log: 'Bicarbonato de sódio 8,4% 1 mEq/kg EV.', dano: 'Bicarbonato de rotina na PCR não é recomendado: reserve para hipercalemia, intoxicação por tricíclico ou acidose metabólica grave anterior à parada.' },
    { id: 'hiperK', c: 'potassio', b: 'Cálcio + insulina/glicose', log: 'Gluconato de cálcio 10% 30 mL EV, insulina regular 10 UI com glicose 50% 50 mL e bicarbonato de sódio.', dano: 'Cálcio e insulina sem hipercalemia: o potássio não estava alto.' },
    { id: 'hipoK', c: 'potassio', b: 'KCl + magnésio', log: 'Cloreto de potássio 10 mEq EV em 2 min e sulfato de magnésio 2 g EV.', dano: 'Potássio EV rápido sem hipocalemia: risco de hipercalemia e de nova arritmia.' },
    { id: 'aquecer', c: 'hipotermia', b: 'Aquecimento ativo', log: 'Aquecimento ativo: soro a 42 °C, manta térmica e ar aquecido.' },
    { id: 'descomp', c: 'tensao', b: 'Descompressão + dreno', log: 'Descompressão no 4º–5º espaço intercostal, linha axilar média, e drenagem torácica.', dano: 'Descompressão torácica sem pneumotórax: havia deslizamento pleural dos dois lados, e a punção pode criar um pneumotórax.' },
    { id: 'pericardio', c: 'tamponamento', b: 'Pericardiocentese', log: 'Pericardiocentese subxifoide guiada por ultrassom.', dano: 'Pericardiocentese sem derrame pericárdico: risco de lacerar o coração ou uma coronária.' },
    { id: 'naloxona', c: 'toxinas', b: 'Naloxona (opioide)', log: 'Naloxona 2 mg EV.' },
    { id: 'bicarbTox', c: 'toxinas', b: 'Bicarbonato (tricíclico)', log: 'Bicarbonato de sódio 8,4% 1–2 mEq/kg EV em bolus, repetido até o QRS estreitar.', dano: 'Bicarbonato "de tricíclico" sem intoxicação por bloqueador de canal de sódio: na PCR, bicarbonato não é rotina.' },
    { id: 'atropina', c: 'toxinas', b: 'Atropina (organofosforado)', log: 'Atropina 2 mg EV, dobrando a dose a cada 5 min até secar as secreções.', dano: 'Atropina saiu do algoritmo da AESP e da assistolia: sem síndrome colinérgica, não ajuda.' },
    { id: 'glicose', c: 'toxinas', b: 'Glicose 50% (insulina)', log: 'Glicose 50% 50 mL EV.' },
    { id: 'hidroxo', c: 'toxinas', b: 'Hidroxocobalamina (cianeto)', log: 'Hidroxocobalamina 5 g EV em 15 min.' },
    { id: 'trombolise', c: 'tep', b: 'Trombolítico (TEP)', log: 'Alteplase 50 mg EV em bolus; manter a reanimação por 60 a 90 min antes de desistir.', dano: 'Trombolítico sem suspeita de TEP: não é rotina na PCR e aumenta o sangramento.' },
    { id: 'coronaria', c: 'coronaria', b: 'Reperfusão após o RCE', log: 'Suspeita de trombose coronária: tratar a FV e, com o retorno da circulação, ECG e reperfusão (acionar a regulação para angioplastia).' }
  ];

  // Causa de cada caso. c: causas (a primeira é a principal; vazio = sem causa reversível evidente)
  // t: ações que corrigem · d: decisiva (sem corrigir, o retorno da circulação é improvável)
  // por: o porquê neste paciente · pocus/hb/k/glic: achados próprios · neutro: ações que aqui não são erro
  // sangra: trombolítico contraindicado · gestante: lembrete da parada na gestação
  const casos = {
    colica: { c: [], por: 'cólica nefrética não explica uma parada: sem causa reversível evidente' },
    torcao: { c: [], por: 'torção testicular não explica uma parada: sem causa reversível evidente' },
    caudaequina: { c: [], por: 'síndrome da cauda equina não explica uma parada: sem causa reversível evidente' },
    tsv: { c: [], por: 'TSV por reentrada nodal quase nunca para: sem causa reversível evidente' },
    bavt: { c: [], por: 'BAV total degenerativo, com potássio normal e troponina negativa: sem causa reversível evidente' },
    dengue: { c: ['hipovolemia'], t: ['volume'], d: true, por: 'dengue grave com extravasamento plasmático e choque', hb: '17,2 g/dL (hemoconcentração)', pocus: 'Coração pequeno e hiperdinâmico, veia cava fina e colabada; derrame pleural dos dois lados e líquido livre no abdome (extravasamento plasmático).' },
    asma: { c: ['hipoxia'], t: ['via'], d: true, por: 'crise de asma grave com hipoxemia e fadiga respiratória' },
    dpoc: { c: ['hipoxia', 'acidose'], t: ['via'], d: true, por: 'DPOC exacerbado com hipoxemia e acidose respiratória (pCO₂ 62 antes da parada)' },
    eap: { c: ['hipoxia'], t: ['via'], d: true, por: 'edema agudo de pulmão com hipoxemia grave', pocus: 'Linhas B difusas nos dois pulmões (congestão); atividade cardíaca fraca, sem derrame pericárdico, ventrículo direito normal, veia cava dilatada.' },
    pacidoso: { c: ['hipoxia', 'hipovolemia'], t: ['via', 'volume'], d: true, por: 'pneumonia grave com hipoxemia e sepse', pocus: 'Consolidação com broncograma aéreo no pulmão direito; atividade cardíaca fraca, sem derrame pericárdico, ventrículo direito normal, veia cava pouco cheia.' },
    convulsao: { c: ['hipoxia', 'acidose'], t: ['via'], d: true, por: 'estado de mal epiléptico com hipóxia e acidose' },
    avc: { c: ['hipoxia'], t: ['via'], d: false, por: 'AVC extenso com rebaixamento e hipoventilação' },
    avch: { c: ['hipoxia'], t: ['via'], d: false, sangra: true, por: 'hemorragia intraparenquimatosa extensa com herniação e apneia' },
    hsa: { c: ['hipoxia'], t: ['via'], d: false, sangra: true, por: 'hemorragia subaracnoide grave com rebaixamento e apneia' },
    tce: { c: ['hipoxia'], t: ['via'], d: true, sangra: true, neutro: ['descomp'], por: 'TCE grave com herniação, apneia e hipóxia' },
    agitacao: { c: ['hipoxia', 'acidose'], t: ['via'], d: false, por: 'agitação extrema com acidose metabólica e hipoventilação depois da contenção e da sedação' },
    preeclampsia: { c: ['hipoxia'], t: ['via'], d: false, gestante: true, por: 'gestante de 34 semanas que evoluiu com convulsão eclâmptica e hipóxia' },
    eclampsia: { c: ['hipoxia'], t: ['via'], d: false, gestante: true, por: 'eclâmpsia: convulsão com hipóxia' },
    opioide: { c: ['hipoxia', 'toxinas'], t: ['via', 'naloxona'], d: true, por: 'depressão respiratória por morfina acumulada na insuficiência renal: parada por hipóxia' },
    intox: { c: ['toxinas', 'hipoxia'], t: ['atropina', 'via'], d: true, por: 'síndrome colinérgica por chumbinho: broncorreia, broncoespasmo e bradicardia' },
    triciclico: { c: ['toxinas', 'acidose'], t: ['bicarbTox', 'bicarbonato'], d: true, por: 'intoxicação por amitriptilina: bloqueio dos canais de sódio com QRS largo' },
    cocaina: { c: ['coronaria', 'toxinas'], t: ['coronaria', 'bicarbTox'], d: false, por: 'cocaína: isquemia coronária e bloqueio dos canais de sódio (QRS largo responde a bicarbonato)' },
    hipoglicemia: { c: ['toxinas'], t: ['glicose'], d: true, glic: 24, por: 'hipoglicemia grave por excesso de insulina' },
    queimado: { c: ['hipoxia', 'hipovolemia', 'toxinas'], t: ['via', 'volume', 'hidroxo'], d: true, neutro: ['descomp'], por: 'lesão inalatória (carboxi-hemoglobina de 18% e risco de cianeto) e choque do grande queimado' },
    anafilaxia: { c: ['hipovolemia', 'hipoxia'], t: ['volume', 'via'], d: true, por: 'choque anafilático: vasodilatação maciça e edema da via aérea' },
    sepse: { c: ['hipovolemia', 'acidose', 'hipoxia'], t: ['volume', 'via'], d: true, neutro: ['bicarbonato'], por: 'choque séptico de foco pulmonar: hipovolemia relativa, acidose lática e hipoxemia' },
    meningite: { c: ['hipovolemia', 'acidose'], t: ['volume'], d: true, neutro: ['bicarbonato'], por: 'meningococcemia com choque séptico' },
    hernia: { c: ['hipovolemia'], t: ['volume'], d: false, por: 'hérnia estrangulada com sepse abdominal e desidratação' },
    ehh: { c: ['hipovolemia'], t: ['volume'], d: true, por: 'estado hiperosmolar com desidratação grave (déficit de 8 a 10 L)' },
    cad: { c: ['acidose', 'hipovolemia'], t: ['bicarbonato', 'volume'], d: true, neutro: ['hiperK'], por: 'cetoacidose com pH 7,08 e desidratação grave' },
    hipercalemia: { c: ['potassio', 'acidose'], t: ['hiperK', 'bicarbonato'], d: true, k: 7.9, por: 'paciente dialítico com potássio de 7,6, acidose metabólica e ECG de hipercalemia' },
    tv: { c: ['potassio', 'coronaria'], t: ['hipoK', 'coronaria'], d: false, por: 'TV instável com hipocalemia (K 3,4) e hipomagnesemia (Mg 1,6) num cardiopata' },
    trauma: { c: ['hipovolemia'], t: ['volume'], d: true, sangra: true, neutro: ['descomp'], hb: '6,1 g/dL', por: 'trauma abdominal com hemorragia por lesão de baço', pocus: 'FAST positivo: líquido livre no espaço de Morison e no esplenorrenal; coração pequeno e hiperdinâmico, veia cava colabada. Sem derrame pericárdico; deslizamento pleural presente dos dois lados.' },
    hemotorax: { c: ['hipovolemia', 'tensao'], t: ['volume', 'descomp'], d: true, sangra: true, hb: '6,4 g/dL', por: 'hemotórax maciço: perda de sangue e compressão do pulmão e do mediastino', pocus: 'Derrame pleural volumoso à esquerda (hemotórax); coração pequeno e hiperdinâmico, veia cava colabada. Sem derrame pericárdico.' },
    ectopica: { c: ['hipovolemia'], t: ['volume'], d: true, sangra: true, hb: '5,8 g/dL', por: 'gravidez ectópica rota com hemoperitônio', pocus: 'Líquido livre abundante na pelve e no espaço de Morison; coração pequeno e hiperdinâmico, veia cava colabada.' },
    abortamento: { c: ['hipovolemia'], t: ['volume'], d: true, sangra: true, hb: '6,0 g/dL', por: 'abortamento incompleto com hemorragia volumosa' },
    hda: { c: ['hipovolemia'], t: ['volume'], d: true, sangra: true, hb: '5,9 g/dL', por: 'hemorragia digestiva alta com choque hemorrágico' },
    cobra: { c: ['hipovolemia'], t: ['volume'], d: false, sangra: true, por: 'acidente botrópico com sangramento e choque (o soro antibotrópico é o tratamento específico do veneno)' },
    pnxhiper: { c: ['tensao'], t: ['descomp'], d: true, por: 'pneumotórax hipertensivo traumático à esquerda' },
    pneumotorax: { c: ['tensao'], t: ['descomp'], d: true, por: 'pneumotórax volumoso à direita que evoluiu para hipertensivo', pocus: 'Sem deslizamento pleural no hemitórax direito (padrão em código de barras no modo M); deslizamento presente à esquerda. Atividade cardíaca fraca, veia cava dilatada.' },
    disseccao: { c: ['tamponamento', 'hipovolemia'], t: ['pericardio', 'volume'], d: true, sangra: true, por: 'dissecção tipo A rota para o pericárdio: a pericardiocentese é só ponte para a cirurgia', pocus: 'Derrame pericárdico volumoso com colapso diastólico do ventrículo direito; raiz da aorta dilatada com flap intimal; veia cava dilatada.' },
    tep: { c: ['tep'], t: ['trombolise'], d: true, por: 'TEP que evoluiu para parada (TEP maciço)' },
    tepmacico: { c: ['tep'], t: ['trombolise'], d: true, por: 'TEP maciço com choque' },
    iam: { c: ['coronaria'], t: ['coronaria'], d: false, por: 'IAM com supra de ST anterior que evoluiu para FV' },
    pcr: { c: ['coronaria'], t: ['coronaria'], d: false, por: 'FV por provável IAM (dor torácica antes do colapso)' },
    iaminf: { c: ['coronaria', 'hipovolemia'], t: ['coronaria', 'volume'], d: false, por: 'IAM inferior com infarto de ventrículo direito, que depende de pré-carga', pocus: 'Ventrículo direito dilatado e sem contração, parede inferior do VE acinética; sem derrame pericárdico; veia cava pouco cheia.' },
    scasst: { c: ['coronaria'], t: ['coronaria'], d: false, por: 'síndrome coronariana aguda que evoluiu para parada' }
  };

  const POCUS = {
    nada: 'Atividade cardíaca fraca e lenta, sem derrame pericárdico, ventrículo direito de tamanho normal; deslizamento pleural presente dos dois lados e veia cava sem colapso.',
    fv: 'Tremor cardíaco desorganizado, sem contração efetiva (fibrilação); sem derrame pericárdico, ventrículo direito normal, deslizamento pleural presente dos dois lados.',
    hipovolemia: 'Coração pequeno, com contração rápida e câmaras quase colabando; veia cava fina e colabada. Sem derrame pericárdico, deslizamento pleural presente.',
    tensao: 'Sem deslizamento pleural no hemitórax esquerdo (padrão em código de barras no modo M); deslizamento presente à direita. Atividade cardíaca fraca, veia cava dilatada.',
    tamponamento: 'Derrame pericárdico volumoso, com colapso diastólico do ventrículo direito; veia cava dilatada, sem variação.',
    tep: 'Ventrículo direito muito dilatado, maior que o esquerdo, com septo retificado e VE pequeno. Sem derrame pericárdico; deslizamento pleural presente.'
  };

  const deCaso = id => {
    const k = casos[id] || { c: [], por: 'sem causa reversível evidente' };
    return { c: k.c, t: k.t || [], d: !!k.d, por: k.por, neutro: k.neutro || [], sangra: !!k.sangra, gestante: !!k.gestante, hb: k.hb, k: k.k, glic: k.glic, pocus: k.pocus };
  };

  return { causas, acoes, casos, POCUS, deCaso };
})();
