/* Plantão na UPA — dados clínicos.
   Casos fictícios, escritos para fins educativos. Condutas seguem protocolos
   usuais no Brasil (Manchester, MS/dengue, SBC, GINA, Surviving Sepsis, AHA),
   simplificados para o jogo. Não substituem protocolos institucionais. */
window.UPA_DADOS = (() => {
  'use strict';

  const CORES = {
    vermelho: { n: 'Vermelho', s: 'Emergência', meta: 0, hex: '#e02424', decai: 1.5, piso: 0, ordem: 0 },
    laranja: { n: 'Laranja', s: 'Muito urgente', meta: 10, hex: '#f47b20', decai: 0.55, piso: 0, ordem: 1 },
    amarelo: { n: 'Amarelo', s: 'Urgente', meta: 60, hex: '#f2c200', decai: 0.18, piso: 20, ordem: 2 },
    verde: { n: 'Verde', s: 'Pouco urgente', meta: 120, hex: '#2e9e44', decai: 0.05, piso: 55, ordem: 3 },
    azul: { n: 'Azul', s: 'Não urgente', meta: 240, hex: '#1f6fd1', decai: 0.02, piso: 70, ordem: 4 }
  };

  const DESTINOS = {
    alta: 'Alta com orientações e receita',
    obs: 'Manter em observação na UPA',
    transf: 'Internação: pedir vaga à regulação'
  };

  // c: grupo na ficha. Exames de imagem saem com laudo; TC é feita no hospital de referência.
  const EXAMES = [
    { id: 'hgt', k: 'dextro glicemia', n: 'Glicemia capilar (HGT)', t: 1, c: 'Beira-leito' },
    { id: 'ecg', k: 'eletro eletrocardiograma', n: 'Eletrocardiograma', t: 6, c: 'Beira-leito' },
    { id: 'pocus', k: 'ultrassom usg eco ecografia fast beira leito', n: 'Ultrassom à beira-leito (POCUS e FAST)', t: 5, c: 'Beira-leito', d: 'coração, pulmões, veia cava e líquido livre' },
    { id: 'pl', k: 'dengue laco', n: 'Prova do laço', t: 6, c: 'Beira-leito' },
    { id: 'hemo', k: 'hemograma sangue', n: 'Hemograma', t: 40, c: 'Laboratório' },
    { id: 'bioq', k: 'funcao renal creatinina potassio sodio eletrolitos', n: 'Ureia, creatinina e eletrólitos', t: 40, c: 'Laboratório' },
    { id: 'trop', k: 'troponina enzimas cardiacas', n: 'Troponina', t: 50, c: 'Laboratório' },
    { id: 'gaso', k: 'gasometria', n: 'Gasometria arterial', t: 10, c: 'Laboratório' },
    { id: 'lactato', k: 'lactato', n: 'Lactato', t: 15, c: 'Laboratório' },
    { id: 'eas', k: 'urina tipo 1 eas sumario', n: 'Urina tipo 1 (EAS)', t: 35, c: 'Laboratório' },
    { id: 'bhcg', k: 'gravidez beta hcg', n: 'Beta-hCG', t: 30, c: 'Laboratório' },
    { id: 'hemoc', k: 'cultura', n: 'Hemoculturas (2 pares)', t: 5, c: 'Laboratório' },
    { id: 'lipase', k: 'amilase pancreas', n: 'Amilase e lipase', t: 40, c: 'Laboratório' },
    { id: 'hepat', k: 'tgo tgp bilirrubina figado hepatograma', n: 'Função hepática (TGO, TGP, bilirrubinas)', t: 40, c: 'Laboratório' },
    { id: 'coag', k: 'tap inr ttpa coagulacao', n: 'Coagulograma (TAP/INR e TTPa)', t: 40, c: 'Laboratório' },
    { id: 'ddimero', k: 'd-dimero dimero', n: 'D-dímero', t: 40, c: 'Laboratório' },
    { id: 'rx', k: 'raio x radiografia torax', n: 'Raio-X de tórax', t: 25, c: 'Imagem' },
    { id: 'rx_ext', k: 'raio x radiografia osso fratura punho tornozelo', n: 'Raio-X de membro (ossos e articulações)', t: 20, c: 'Imagem' },
    { id: 'rx_abd', k: 'raio x radiografia abdome agudo', n: 'Raio-X de abdome (rotina de abdome agudo)', t: 25, c: 'Imagem' },
    { id: 'usg_abd', k: 'ultrassom usg ultrassonografia eco abdome', n: 'Ultrassom de abdome total', t: 40, c: 'Imagem' },
    { id: 'usg_pelv', k: 'ultrassom usg transvaginal pelve obstetrico', n: 'Ultrassom pélvico e transvaginal', t: 35, c: 'Imagem' },
    { id: 'doppler', k: 'ultrassom usg doppler venoso trombose', n: 'Doppler venoso de membros inferiores', t: 40, c: 'Imagem' },
    { id: 'tc_cranio', k: 'tomografia tc cabeca cerebro', n: 'Tomografia de crânio', t: 50, c: 'Imagem', d: 'no hospital de referência' },
    { id: 'tc_abd', k: 'tomografia tc abdome', n: 'Tomografia de abdome', t: 55, c: 'Imagem', d: 'no hospital de referência' },
    { id: 'angiotc', k: 'tomografia tc angiotomografia angio torax aorta disseccao embolia pulmonar tep', n: 'Angiotomografia de tórax (aorta e artérias pulmonares)', t: 60, c: 'Imagem', d: 'no hospital de referência' }
  ];

  const NORMAL_EX = {
    rx: 'Campos pulmonares limpos, seios costofrênicos livres, área cardíaca normal.',
    angiotc: 'Aorta torácica de calibre normal, sem flap, hematoma intramural ou úlcera. Artérias pulmonares sem falhas de enchimento. Parênquima pulmonar e pleura sem alterações.',
    hemo: 'Hb 13,6 g/dL · Ht 40% · Leucócitos 7.400/mm³ sem desvio · Plaquetas 236.000/mm³',
    bioq: 'Ureia 28 mg/dL · Creatinina 0,8 mg/dL · Na 139 mEq/L · K 4,1 mEq/L',
    trop: 'Troponina I ultrassensível: 6 ng/L (VR < 34). Negativa.',
    gaso: 'pH 7,40 · pCO₂ 40 mmHg · pO₂ 92 mmHg · HCO₃ 24 mEq/L · BE 0',
    lactato: 'Lactato 1,1 mmol/L (normal).',
    eas: 'Densidade 1.020 · pH 6,0 · sem leucocitúria, hematúria, nitrito ou glicosúria.',
    pl: 'Prova do laço negativa.',
    bhcg: 'Beta-hCG negativo.',
    hemoc: 'Coletadas. Resultado em 48–72 h.',
    pocus: 'Coração com contratilidade preservada, sem derrame pericárdico. Deslizamento pleural presente e linhas A bilaterais. Veia cava inferior com variação respiratória normal. FAST negativo (sem líquido livre).',
    lipase: 'Amilase 64 U/L · Lipase 40 U/L (normais).',
    hepat: 'TGO 24 U/L · TGP 22 U/L · Bilirrubina total 0,6 mg/dL · FA 82 U/L · GGT 30 U/L',
    coag: 'TAP 100% · INR 1,0 · TTPa 30 s (relação 1,0)',
    ddimero: 'D-dímero 280 ng/mL (VR < 500). Negativo.',
    rx_ext: 'Sem fraturas ou luxações. Partes moles sem corpo estranho radiopaco.',
    rx_abd: 'Distribuição habitual de gases, sem níveis hidroaéreos, sem pneumoperitônio.',
    usg_abd: 'Fígado, vias biliares, vesícula, pâncreas, baço e rins sem alterações. Sem líquido livre.',
    usg_pelv: p => (p.sexo === 'F' ? 'Útero e ovários de aspecto normal. Sem massas anexiais e sem líquido livre.' : 'Bexiga e próstata sem alterações. Sem líquido livre na pelve.'),
    doppler: 'Veias do sistema profundo pérvias e compressíveis, com fluxo normal. Sem trombos.',
    tc_cranio: 'Sem sangramentos, sem efeito de massa e sem sinais de isquemia aguda.',
    tc_abd: 'Sem alterações agudas.'
  };

  const SISTEMAS = [
    ['geral', 'Estado geral'],
    ['cp', 'Cabeça e pescoço'],
    ['cv', 'Cardiovascular'],
    ['resp', 'Respiratório'],
    ['abd', 'Abdome'],
    ['neuro', 'Neurológico'],
    ['pele', 'Pele e extremidades']
  ];

  const g = s => (s === 'F' ? 'a' : 'o');
  const NORMAL_EF = {
    geral: s => `Bom estado geral, lúcid${g(s)} e orientad${g(s)}, corad${g(s)}, hidratad${g(s)}, acianótic${g(s)}, afebril.`,
    cp: () => 'Oroscopia e otoscopia sem alterações. Sem linfonodomegalias. Pescoço livre, sem rigidez de nuca.',
    cv: () => 'Ritmo cardíaco regular em 2 tempos, bulhas normofonéticas, sem sopros. Pulsos periféricos simétricos. Enchimento capilar < 2 s.',
    resp: () => 'Murmúrio vesicular presente bilateralmente, sem ruídos adventícios. Sem esforço respiratório.',
    abd: () => 'Plano, flácido, ruídos hidroaéreos presentes, indolor à palpação, sem massas ou visceromegalias. Descompressão brusca negativa.',
    neuro: () => 'Glasgow 15, pupilas isocóricas e fotorreagentes, sem déficits focais, sem sinais meníngeos.',
    pele: () => 'Pele íntegra, sem petéquias ou lesões. Extremidades aquecidas e bem perfundidas, sem edema.'
  };

  const MEDS = [
    { id: 'mov', k: 'monitor acesso venoso veia', t: 1, n: 'Monitorização + acesso venoso', d: 'monitor multiparamétrico, acesso venoso calibroso', c: 'Suporte' },
    { id: 'o2', k: 'oxigenio cateter mascara', t: 0.5, n: 'Oxigênio suplementar', d: 'cateter nasal ou máscara', c: 'Suporte' },
    { id: 'vni', k: 'cpap bipap ventilacao', n: 'Ventilação não invasiva', d: 'CPAP ou BiPAP', c: 'Suporte' },
    { id: 'sf', k: 'soro fisiologico sf 0,9 salina volume hidratacao cristaloide', n: 'Soro fisiológico 0,9% EV', d: 'expansão volêmica ou hidratação venosa', c: 'Suporte' },
    { id: 'ringer', k: 'soro ringer lactato rl cristaloide volume hidratacao', n: 'Ringer lactato EV', d: 'cristaloide balanceado para expansão volêmica', c: 'Suporte' },
    { id: 'sg5', k: 'soro glicosado sg 5% glicose manutencao', n: 'Soro glicosado 5% EV', d: 'hidratação de manutenção com glicose', c: 'Suporte' },
    { id: 'sro', k: 'sro soro oral reidratacao', n: 'Soro de reidratação oral', d: 'terapia de reidratação oral', c: 'Suporte' },
    { id: 'jejum', k: 'dieta zero npo', t: 0.5, n: 'Dieta zero', d: 'jejum para possível cirurgia', c: 'Suporte' },
    { id: 'tranexamico', k: 'transamin acido tranexamico', n: 'Ácido tranexâmico 1 g EV', d: 'antifibrinolítico, em até 3 h do trauma', c: 'Suporte' },
    { id: 'dipirona', k: 'novalgina metamizol', n: 'Dipirona 1 g EV', d: 'analgésico e antitérmico', c: 'Analgesia e sintomáticos' },
    { id: 'paracetamol', k: 'tylenol acetaminofeno', n: 'Paracetamol 750 mg VO', d: 'analgésico e antitérmico', c: 'Analgesia e sintomáticos' },
    { id: 'cetoprofeno', k: 'profenid aine anti-inflamatorio', n: 'Cetoprofeno 100 mg EV', d: 'anti-inflamatório não esteroidal', c: 'Analgesia e sintomáticos' },
    { id: 'morfina', k: 'dimorf opioide', n: 'Morfina 2–4 mg EV', d: 'opioide, titular conforme dor', c: 'Analgesia e sintomáticos' },
    { id: 'tramadol', k: 'tramal opioide fraco', n: 'Tramadol 100 mg EV', d: 'opioide fraco, diluído e lento', c: 'Analgesia e sintomáticos' },
    { id: 'ibuprofeno', k: 'alivium advil aine anti-inflamatorio', n: 'Ibuprofeno 600 mg VO', d: 'anti-inflamatório não esteroidal', c: 'Analgesia e sintomáticos' },
    { id: 'diclofenaco', k: 'voltaren cataflan aine anti-inflamatorio', n: 'Diclofenaco 75 mg IM', d: 'anti-inflamatório não esteroidal', c: 'Analgesia e sintomáticos' },
    { id: 'dexametasona', k: 'decadron corticoide', n: 'Dexametasona 10 mg EV', d: 'corticoide de longa ação', c: 'Analgesia e sintomáticos' },
    { id: 'escopolamina', k: 'buscopan hioscina', n: 'Escopolamina 20 mg EV', d: 'antiespasmódico', c: 'Analgesia e sintomáticos' },
    { id: 'ondansetrona', k: 'zofran vonau enjoo vomito', n: 'Ondansetrona 8 mg EV', d: 'antiemético', c: 'Analgesia e sintomáticos' },
    { id: 'metoclopramida', k: 'plasil enjoo vomito antiemetico', n: 'Metoclopramida 10 mg EV', d: 'antiemético e procinético', c: 'Analgesia e sintomáticos' },
    { id: 'bromoprida', k: 'digesan enjoo vomito antiemetico', n: 'Bromoprida 10 mg EV', d: 'antiemético e procinético', c: 'Analgesia e sintomáticos' },
    { id: 'dimenidrinato', k: 'dramin b6 enjoo vomito tontura labirintite', n: 'Dimenidrinato 30 mg EV', d: 'antiemético e antivertiginoso', c: 'Analgesia e sintomáticos' },
    { id: 'omeprazol', k: 'losec ibp protetor gastrico', n: 'Omeprazol EV', d: 'inibidor de bomba de prótons: 40 mg; na hemorragia digestiva alta, 80 mg em bolus', c: 'Analgesia e sintomáticos' },
    { id: 'lidocaina', k: 'xylocaina anestesico anestesia bloqueio', n: 'Lidocaína 2% sem vasoconstritor', d: 'infiltração ou bloqueio anestésico local', c: 'Analgesia e sintomáticos' },
    { id: 'aas', k: 'aspirina acido acetilsalicilico', n: 'AAS 300 mg mastigado', d: 'antiagregante plaquetário', c: 'Cardiovascular' },
    { id: 'clopidogrel', k: 'plavix', n: 'Clopidogrel 300 mg VO', d: 'antiagregante, dose de ataque', c: 'Cardiovascular' },
    { id: 'enoxaparina', k: 'clexane heparina anticoagulante', n: 'Enoxaparina 1 mg/kg SC', d: 'anticoagulante', c: 'Cardiovascular' },
    { id: 'nitrato', k: 'isordil isossorbida', n: 'Dinitrato de isossorbida 5 mg SL', d: 'nitrato, vasodilatador', c: 'Cardiovascular' },
    { id: 'furosemida', k: 'lasix diuretico', n: 'Furosemida 40 mg EV', d: 'diurético de alça', c: 'Cardiovascular' },
    { id: 'antihip', k: 'captopril capoten', n: 'Captopril 25 mg VO', d: 'anti-hipertensivo oral', c: 'Cardiovascular' },
    { id: 'nifedipino', k: 'adalat', n: 'Nifedipino 10 mg sublingual', d: 'bloqueador de canal de cálcio', c: 'Cardiovascular' },
    { id: 'noradrenalina', k: 'nora vasopressor droga vasoativa', n: 'Noradrenalina em bomba de infusão', d: 'vasopressor', c: 'Cardiovascular' },
    { id: 'hidralazina', k: 'apresolina', n: 'Hidralazina 5 mg EV', d: 'vasodilatador, crise hipertensiva na gestação', c: 'Cardiovascular' },
    { id: 'adenosina', k: 'adenocard', n: 'Adenosina 6 mg EV em bolus rápido', d: 'antiarrítmico, seguida de flush de soro', c: 'Cardiovascular' },
    { id: 'atropina', k: 'atropina', n: 'Atropina 1 mg EV', d: 'anticolinérgico; repetir conforme a resposta', c: 'Cardiovascular' },
    { id: 'amiodarona', k: 'ancoron antiarritmico', n: 'Amiodarona 150 mg EV em 10 min', d: 'antiarrítmico; depois 1 mg/min em bomba', c: 'Cardiovascular' },
    { id: 'metoprolol', k: 'seloken betabloqueador', n: 'Metoprolol 5 mg EV', d: 'betabloqueador; repetir a cada 5 min se preciso', c: 'Cardiovascular' },
    { id: 'heparina', k: 'heparina nao fracionada hnf anticoagulante', n: 'Heparina não fracionada 5.000 UI EV', d: 'anticoagulante; depois infusão contínua', c: 'Cardiovascular' },
    { id: 'tenecteplase', k: 'tnk metalyse trombolitico fibrinolitico trombolise', n: 'Tenecteplase EV em bolus', d: 'fibrinolítico; dose pelo peso', c: 'Cardiovascular' },
    { id: 'nitroglicerina', k: 'tridil nitrato venoso', n: 'Nitroglicerina EV em bomba', d: 'vasodilatador venoso e coronariano', c: 'Cardiovascular' },
    { id: 'salbutamol', k: 'aerolin berotec bombinha nebulizacao', n: 'Salbutamol inalatório', d: 'β2-agonista: spray com espaçador ou nebulização', c: 'Respiratório e alergia' },
    { id: 'ipratropio', k: 'atrovent', n: 'Brometo de ipratrópio inalatório', d: 'anticolinérgico', c: 'Respiratório e alergia' },
    { id: 'corticoide', k: 'hidrocortisona prednisona metilprednisolona solu-cortef', n: 'Corticoide sistêmico', d: 'hidrocortisona EV ou prednisona VO', c: 'Respiratório e alergia' },
    { id: 'magnesio', k: 'sulfato de magnesio mgso4', n: 'Sulfato de magnésio EV', d: 'asma grave: 2 g; pré-eclâmpsia: ataque de 4–6 g', c: 'Respiratório e alergia' },
    { id: 'adrenalina', k: 'epinefrina', n: 'Adrenalina 0,5 mg IM', d: 'no vasto lateral da coxa', c: 'Respiratório e alergia' },
    { id: 'antihist', k: 'fenergan prometazina', n: 'Prometazina 50 mg IM', d: 'anti-histamínico H1', c: 'Respiratório e alergia' },
    { id: 'loratadina', k: 'claritin anti-histaminico alergia', n: 'Loratadina 10 mg VO', d: 'anti-histamínico não sedante, receita para 7 dias', c: 'Respiratório e alergia' },
    { id: 'dexclorfeniramina', k: 'polaramine anti-histaminico alergia coceira', n: 'Dexclorfeniramina 2 mg VO', d: 'anti-histamínico H1', c: 'Respiratório e alergia' },
    { id: 'prednisona', k: 'meticorten corticoide oral', n: 'Prednisona 40 mg VO', d: 'corticoide oral, receita para 5 dias', c: 'Respiratório e alergia' },
    { id: 'ceftriaxona', k: 'rocefin', n: 'Ceftriaxona 1–2 g EV', d: 'cefalosporina de 3ª geração', c: 'Anti-infecciosos' },
    { id: 'amoxicilina', k: 'amoxil', n: 'Amoxicilina 500 mg 8/8 h VO', d: 'receita por 5 a 10 dias, conforme o quadro (10 na faringite estreptocócica)', c: 'Anti-infecciosos' },
    { id: 'azitromicina', k: 'zitromax azi macrolideo', n: 'Azitromicina 500 mg 1x/dia (VO ou EV)', d: 'macrolídeo; receita para 3 a 5 dias', c: 'Anti-infecciosos' },
    { id: 'claritromicina', k: 'klaricid macrolideo', n: 'Claritromicina 500 mg 12/12 h VO', d: 'macrolídeo, receita para 7 dias', c: 'Anti-infecciosos' },
    { id: 'levofloxacino', k: 'levaquin quinolona respiratoria', n: 'Levofloxacino 750 mg VO 1x/dia', d: 'quinolona respiratória, receita para 5 dias', c: 'Anti-infecciosos' },
    { id: 'oseltamivir', k: 'tamiflu antiviral influenza gripe', n: 'Oseltamivir 75 mg 12/12 h VO', d: 'antiviral, receita para 5 dias', c: 'Anti-infecciosos' },
    { id: 'smx', k: 'bactrim sulfametoxazol trimetoprima', n: 'Sulfametoxazol + trimetoprima 800/160 mg 12/12 h VO', d: 'receita para 3 a 7 dias', c: 'Anti-infecciosos' },
    { id: 'clindamicina', k: 'dalacin', n: 'Clindamicina 600 mg EV', d: 'gram-positivos e anaeróbios', c: 'Anti-infecciosos' },
    { id: 'cefazolina', k: 'kefazol profilaxia cirurgica', n: 'Cefazolina 2 g EV', d: 'cefalosporina de 1ª geração', c: 'Anti-infecciosos' },
    { id: 'doxiciclina', k: 'vibramicina leptospirose', n: 'Doxiciclina 100 mg 12/12 h VO', d: 'receita para 7 dias', c: 'Anti-infecciosos' },
    { id: 'ciprofloxacino', k: 'cipro quinolona', n: 'Ciprofloxacino 500 mg 12/12 h VO', d: 'receita para 7 dias', c: 'Anti-infecciosos' },
    { id: 'amoxclav', k: 'clavulin clavulanato', n: 'Amoxicilina + clavulanato 875/125 mg 12/12 h VO', d: 'receita para 5 a 7 dias', c: 'Anti-infecciosos' },
    { id: 'cefalexina', k: 'keflex', n: 'Cefalexina 500 mg 6/6 h VO', d: 'receita para 7 dias', c: 'Anti-infecciosos' },
    { id: 'benzetacil', k: 'penicilina benzatina', n: 'Penicilina G benzatina 1.200.000 UI IM', d: 'dose única', c: 'Anti-infecciosos' },
    { id: 'fosfomicina', k: 'monuril', n: 'Fosfomicina 3 g VO', d: 'dose única', c: 'Anti-infecciosos' },
    { id: 'nitrofurantoina', k: 'macrodantina', n: 'Nitrofurantoína 100 mg 6/6 h VO', d: 'receita para 5 dias', c: 'Anti-infecciosos' },
    { id: 'metronidazol', k: 'flagyl', n: 'Metronidazol 500 mg EV', d: 'cobertura de anaeróbios', c: 'Anti-infecciosos' },
    { id: 'dt', k: 'antitetanica tetano vacina', n: 'Vacina dT', d: 'profilaxia antitetânica', c: 'Anti-infecciosos' },
    { id: 'insulina', k: 'insulina regular', n: 'Insulina regular EV', d: 'CAD: 0,1 U/kg/h em bomba; hipercalemia: 10 U com glicose', c: 'Metabólico' },
    { id: 'glicose', k: 'glicose hipertonica g50 dextrose', n: 'Glicose 50% 40–60 mL EV', d: 'em bolus', c: 'Metabólico' },
    { id: 'potassio', k: 'kcl potassio', n: 'Cloreto de potássio EV', d: 'reposição de potássio', c: 'Metabólico' },
    { id: 'bicarbonato', k: 'bic', n: 'Bicarbonato de sódio 8,4% EV', d: 'alcalinizante', c: 'Metabólico' },
    { id: 'calcio', k: 'gluconato de calcio', n: 'Gluconato de cálcio 10% EV', d: 'estabiliza a membrana do miocárdio: 10 a 30 mL em 5–10 min, repetir se o ECG não melhorar', c: 'Metabólico' },
    { id: 'tiamina', k: 'vitamina b1 etilista wernicke', n: 'Tiamina 100 mg EV', d: 'antes da glicose no etilista', c: 'Metabólico' },
    { id: 'carvao', k: 'carvao ativado intoxicacao descontaminacao', n: 'Carvão ativado 1 g/kg VO ou SNG', d: 'descontaminação gastrointestinal em até 1 h', c: 'Metabólico' },
    { id: 'diazepam', k: 'valium benzodiazepinico', n: 'Diazepam 10 mg EV', d: 'benzodiazepínico', c: 'Neurológico' },
    { id: 'fenitoina', k: 'hidantal', n: 'Fenitoína 20 mg/kg EV', d: 'anticonvulsivante, dose de ataque', c: 'Neurológico' },
    { id: 'haloperidol', k: 'haldol antipsicotico agitacao', n: 'Haloperidol 5 mg IM', d: 'antipsicótico, agitação psicomotora', c: 'Neurológico' },
    { id: 'naloxona', k: 'narcan antidoto opioide', n: 'Naloxona 0,4 mg EV', d: 'antídoto de opioide', c: 'Neurológico' },
    { id: 'flumazenil', k: 'lanexat antidoto benzodiazepinico', n: 'Flumazenil 0,2 mg EV', d: 'antídoto de benzodiazepínico', c: 'Neurológico' },
    { id: 'etomidato', k: 'hypnomidate inducao sequencia rapida iot', n: 'Etomidato 0,3 mg/kg EV', d: 'hipnótico de indução, estável na hemodinâmica', c: 'Via aérea e sedação' },
    { id: 'cetamina', k: 'ketamina ketalar inducao sequencia rapida iot', n: 'Cetamina 1,5 mg/kg EV', d: 'indução dissociativa; mantém a pressão e broncodilata', c: 'Via aérea e sedação' },
    { id: 'propofol', k: 'diprivan inducao sedacao', n: 'Propofol 1,5–2 mg/kg EV', d: 'hipnótico; causa hipotensão', c: 'Via aérea e sedação' },
    { id: 'midazolam', k: 'dormonid benzodiazepinico sedacao convulsao', n: 'Midazolam 5–10 mg EV ou IM', d: 'benzodiazepínico: sedação ou crise convulsiva', c: 'Via aérea e sedação' },
    { id: 'fentanil', k: 'fentanila fentanest opioide sedacao analgesia', n: 'Fentanil 1–3 mcg/kg EV', d: 'opioide potente, analgesia e sedação', c: 'Via aérea e sedação' },
    { id: 'succinilcolina', k: 'suxametonio quelicin bloqueador neuromuscular despolarizante', n: 'Succinilcolina 1,5 mg/kg EV', d: 'bloqueador neuromuscular de ação rápida e curta', c: 'Via aérea e sedação' },
    { id: 'rocuronio', k: 'esmeron bloqueador neuromuscular', n: 'Rocurônio 1,2 mg/kg EV', d: 'bloqueador neuromuscular não despolarizante', c: 'Via aérea e sedação' },
    { id: 'iot', k: 'intubacao orotraqueal entubar via aerea definitiva sequencia rapida tubo', t: 6, quem: 'med', n: 'Intubação orotraqueal (sequência rápida)', d: 'via aérea definitiva com ventilação mecânica', c: 'Via aérea e sedação' },
    { id: 'sutura', k: 'ponto suturar fio corte laceracao', t: 8, quem: 'med', n: 'Limpeza e sutura', d: 'SF, lidocaína 2% e fio de náilon', c: 'Procedimentos' },
    { id: 'tala', k: 'gesso imobilizacao ortese', t: 4, n: 'Imobilização com tala gessada', d: 'tala ou órtese, com elevação do membro', c: 'Procedimentos' },
    { id: 'sng', k: 'sonda nasogastrica', t: 3, n: 'Sonda nasogástrica aberta', d: 'descompressão gástrica', c: 'Procedimentos' },
    { id: 'drenagem', k: 'dreno toracico drenar torax selo dagua toracostomia hemotorax pneumotorax', t: 10, quem: 'med', n: 'Drenagem torácica em selo d’água', d: 'dreno no 5º espaço intercostal, entre as linhas axilares anterior e média', c: 'Procedimentos' },
    { id: 'descompressao', k: 'puncao de alivio agulha descompressao toracocentese pneumotorax hipertensivo jelco', t: 1, quem: 'med', n: 'Punção de alívio (descompressão por agulha)', d: 'cateter 14G no 4º–5º espaço intercostal, linha axilar média', c: 'Procedimentos' },
    { id: 'vagal', k: 'valsalva', t: 1, quem: 'med', n: 'Manobra vagal modificada', d: 'Valsalva com elevação das pernas', c: 'Procedimentos' },
    { id: 'marcapasso', k: 'marca-passo transcutaneo mp', t: 4, quem: 'med', n: 'Marca-passo transcutâneo', d: 'pás no tórax, com analgesia e sedação', c: 'Procedimentos' },
    { id: 'cardioversao', k: 'cardioversao eletrica sincronizada choque cve', t: 3, quem: 'med', n: 'Cardioversão elétrica sincronizada', d: 'sob sedação, carga conforme o ritmo', c: 'Procedimentos' }
  ];

  const NOMES = {
    M: ['João', 'José', 'Antônio', 'Francisco', 'Carlos', 'Paulo', 'Pedro', 'Lucas', 'Luiz', 'Marcos', 'Gabriel', 'Rafael', 'Daniel', 'Marcelo', 'Bruno', 'Eduardo', 'Felipe', 'Raimundo', 'Rodrigo', 'Manoel', 'Sebastião', 'Edson', 'Valdir', 'Cícero', 'Wellington', 'Jefferson', 'Thiago', 'Matheus', 'Davi', 'Severino'],
    F: ['Maria', 'Ana', 'Francisca', 'Antônia', 'Adriana', 'Juliana', 'Márcia', 'Fernanda', 'Patrícia', 'Aline', 'Sandra', 'Camila', 'Amanda', 'Bruna', 'Jéssica', 'Letícia', 'Júlia', 'Luciana', 'Vanessa', 'Raimunda', 'Tereza', 'Cleide', 'Rosângela', 'Josefa', 'Sebastiana', 'Kátia', 'Daiane', 'Larissa', 'Beatriz', 'Gabriela'],
    S: ['Silva', 'Santos', 'Oliveira', 'Souza', 'Lima', 'Pereira', 'Ferreira', 'Costa', 'Rodrigues', 'Almeida', 'Nascimento', 'Carvalho', 'Araújo', 'Ribeiro', 'Gomes', 'Barbosa', 'Rocha', 'Dias', 'Moreira', 'Cardoso']
  };

  // Sinais vitais e exame após RCE (parada revertida), para quem parou na unidade.
  const POS_PCR = {
    sv: { pa: '96x58', fc: 112, fr: 18, sat: 93 },
    ef: {
      geral: 'Pós-RCE: grave, sonolento e pouco responsivo, pálido, sudoreico.',
      neuro: 'Pós-RCE: Glasgow 7, pupilas isocóricas e fotorreagentes.'
    }
  };

  const CASOS = [
    // ---------------- AZUL / VERDE ----------------
    {
      id: 'ivas', via: 'porta', cor: 'azul', sexo: 'F', idade: [20, 40], facil: true,
      fala: 'Doutor, tô com o nariz escorrendo e a garganta arranhando desde anteontem. Preciso de um atestado pro trabalho.',
      hda: 'Coriza hialina, espirros, dor de garganta leve e tosse seca há 2 dias. Teve febre não aferida no primeiro dia, que cedeu. Sem falta de ar. Filho em casa com quadro parecido.',
      ant: 'Hígida, sem comorbidades.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '118x76', fc: 84, fr: 16, sat: 99, t: 37.2 },
      ef: {
        geral: 'Bom estado geral, corada, hidratada, afebril, sem sinais de esforço respiratório.',
        cp: 'Hiperemia discreta de orofaringe, sem exsudato e sem petéquias em palato. Rinorreia hialina. Otoscopia normal. Sem linfonodomegalia cervical dolorosa.'
      },
      ex: {},
      dx: 'Resfriado comum (IVAS viral)',
      ddx: ['Faringoamigdalite estreptocócica', 'Sinusite bacteriana aguda', 'Pneumonia adquirida na comunidade', 'Influenza com sinais de gravidade', 'Mononucleose infecciosa'],
      req: [], bom: ['dipirona', 'paracetamol'],
      ruim: {
        amoxicilina: [-10, 'antibiótico em quadro viral não acelera a cura e aumenta a resistência bacteriana.'],
        ceftriaxona: [-12, 'antibiótico parenteral sem indicação em IVAS viral.'],
        ciprofloxacino: [-10, 'antibiótico sem indicação em IVAS viral.'],
        corticoide: [-6, 'corticoide não tem indicação no resfriado comum.']
      },
      essEx: [], uteis: [],
      destino: { alta: 20, obs: -5, transf: -15 },
      perola: 'O resfriado é autolimitado (7 a 10 dias): sintomáticos, hidratação, lavagem nasal com soro e orientação de sinais de alarme (falta de ar, febre por mais de 3 dias, piora depois de melhorar). Tosse e coriza falam contra estreptococo (Centor/McIsaac). Atestado é direito do paciente quando há incapacidade para o trabalho.'
    },
    {
      id: 'ferimento', via: 'porta', cor: 'verde', sexo: 'M', idade: [18, 45], facil: true,
      fala: 'Cortei a mão abrindo um coco com o facão. Enrolei num pano, mas ainda sangra um pouco.',
      hda: 'Ferimento em mão esquerda há 1 h, por facão de cozinha. Sangramento controlado com compressão. Nega perda de força ou formigamento nos dedos. Tomou as vacinas da infância e as do quartel; o último reforço antitetânico foi há mais de dez anos.',
      ant: 'Hígido.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '126x80', fc: 88, fr: 16, sat: 99, t: 36.5 },
      ef: {
        pele: 'Ferimento linear de 3 cm na eminência tenar esquerda, bordas regulares, pouco sangrante, sem corpo estranho e sem exposição de tendão. Flexão e extensão de todos os dedos preservadas contra resistência; sensibilidade e perfusão distais normais.'
      },
      ex: {},
      dx: 'Ferimento cortante (inciso) na mão, sem lesão de estruturas nobres',
      ddx: ['Lesão de tendão flexor', 'Lesão de nervo digital', 'Fratura de metacarpo', 'Corpo estranho retido', 'Celulite de mão'],
      req: ['sutura', 'dt'], bom: ['dipirona', 'paracetamol'],
      ruim: {
        amoxicilina: [-5, 'ferimento limpo, recente e bem lavado não precisa de antibiótico profilático.'],
        ceftriaxona: [-8, 'antibiótico parenteral sem indicação em ferimento limpo.'],
        sat: [-3, 'ferimento limpo e superficial, com vacinação completa no passado: basta o reforço com dT. Soro ou imunoglobulina só em ferimento de alto risco com vacinação incerta ou incompleta.']
      },
      essEx: [], uteis: [],
      destino: { alta: 20, obs: -5, transf: -10 },
      perola: 'Antes de suturar, examine tendões, força, sensibilidade e perfusão distal: lesão de tendão ou nervo muda a conduta. Lave com bastante soro, suture e oriente a retirada dos pontos (mão: 10 a 14 dias). Antitetânica em ferimento limpo e superficial: esquema incerto ou última dose há 10 anos ou mais pede vacina dT. Em ferimento de alto risco (profundo, sujo, puntiforme, mordedura, queimadura), o reforço vale a partir de 5 anos da última dose, e vacinação incerta ou incompleta pede também soro ou imunoglobulina antitetânica.'
    },
    {
      id: 'gea', via: 'porta', cor: 'verde', sexo: 'F', idade: [18, 40], facil: true,
      fala: 'Desde ontem não paro de ir ao banheiro. Já foram umas oito vezes e vomitei três.',
      hda: 'Diarreia líquida sem sangue ou muco há 24 h (8 episódios), 3 vômitos, cólica abdominal difusa e febre baixa. Comeu maionese numa festa anteontem; outros convidados tiveram o mesmo. Aceita líquidos em pequenos goles.',
      ant: 'Hígida.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '110x70', fc: 98, fr: 18, sat: 99, t: 37.8 },
      ef: {
        geral: 'Regular estado geral, mucosas secas, desidratada +/4+, com sede, lúcida.',
        abd: 'Plano, ruídos hidroaéreos aumentados, flácido, dor leve e difusa à palpação, sem defesa. Descompressão brusca negativa.',
        pele: 'Turgor discretamente diminuído. Enchimento capilar de 2 s.'
      },
      ex: {
        bioq: 'Ureia 38 mg/dL · Creatinina 0,9 mg/dL · Na 137 mEq/L · K 3,5 mEq/L',
        hemo: 'Hb 13,9 g/dL · Ht 42% · Leucócitos 9.800/mm³ · Plaquetas 255.000/mm³'
      },
      dx: 'Gastroenterite aguda infecciosa com desidratação leve',
      ddx: ['Apendicite aguda', 'Colecistite aguda', 'Pancreatite aguda', 'Doença inflamatória intestinal', 'Infecção urinária'],
      req: [['sro', 'sf']], bom: ['ondansetrona', 'dipirona'],
      ruim: {
        ciprofloxacino: [-6, 'diarreia aquosa sem sangue e sem toxemia não pede antibiótico.'],
        ceftriaxona: [-8, 'antibiótico parenteral sem indicação na diarreia aquosa.']
      },
      essEx: [], uteis: ['bioq', 'hemo'],
      destino: { alta: 20, obs: 12, transf: -10 },
      perola: 'Reidratar é o tratamento: TRO em pequenos volumes frequentes quando tolera a via oral; venosa se desidratação grave, vômitos incoercíveis ou alteração do estado mental. A ondansetrona melhora a tolerância à TRO. Antibiótico só em disenteria com febre alta ou toxemia, imunossupressão ou situações específicas. Diarreia aguda sem gravidade dispensa exames.'
    },
    {
      id: 'lombalgia', via: 'porta', cor: 'verde', sexo: 'M', idade: [30, 52], facil: true,
      fala: 'Peguei um saco de cimento ontem e travou minhas costas. Dói até pra andar.',
      hda: 'Dor lombar baixa há 1 dia, após esforço, sem irradiação abaixo do joelho. Piora ao se mexer e melhora em repouso. Sem febre, perda de peso, trauma importante, alteração urinária ou fraqueza nas pernas.',
      ant: 'Hígido. Trabalha como pedreiro.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '130x82', fc: 86, fr: 16, sat: 98, t: 36.4 },
      ef: {
        geral: 'Bom estado geral, marcha antálgica. Contratura dolorosa da musculatura paravertebral lombar.',
        neuro: 'Força, sensibilidade e reflexos preservados nos membros inferiores. Lasègue negativo. Sem anestesia em sela.',
        abd: 'Sem alterações. Punho-percussão lombar (Giordano) negativa.'
      },
      ex: {},
      dx: 'Lombalgia mecânica aguda, sem sinais de alarme',
      ddx: ['Hérnia de disco com radiculopatia', 'Síndrome da cauda equina', 'Pielonefrite aguda', 'Cólica nefrética', 'Metástase vertebral'],
      req: [['dipirona', 'paracetamol', 'cetoprofeno', 'ibuprofeno', 'diclofenaco']], bom: ['cetoprofeno', 'ibuprofeno'],
      ruim: {
        morfina: [-5, 'opioide não é primeira linha na lombalgia mecânica aguda.'],
        corticoide: [-4, 'corticoide sistêmico não traz benefício na lombalgia sem radiculopatia.'],
        diazepam: [-3, 'benzodiazepínico não é recomendado para lombalgia.']
      },
      essEx: [], uteis: [],
      destino: { alta: 20, obs: -4, transf: -15 },
      perola: 'Sem sinais de alarme (primeiro episódio após os 50 anos, febre, perda de peso, câncer prévio, trauma importante, déficit neurológico, anestesia em sela, retenção urinária), a lombalgia aguda não precisa de exame de imagem. AINE (ou analgésico simples) por poucos dias, calor local, manter-se ativo e evitar repouso absoluto; o paracetamol isolado tem pouco efeito na lombalgia aguda. A maioria melhora em 2 a 6 semanas.'
    },
    {
      id: 'enxaqueca', via: 'porta', cor: 'verde', sexo: 'F', idade: [20, 40], facil: true,
      fala: 'É aquela minha enxaqueca de sempre, latejando do lado esquerdo. A luz incomoda e tô enjoada.',
      hda: 'Cefaleia pulsátil à esquerda há 8 h, intensidade 8/10, com náuseas, fotofobia e fonofobia, piorando com esforço. Igual às crises habituais (duas por mês desde a adolescência). Sem febre, sem déficits, não é "a pior dor da vida".',
      ant: 'Enxaqueca sem aura.', uso: 'Analgésico comum nas crises.', alergia: 'Nega.',
      sv: { pa: '122x78', fc: 84, fr: 16, sat: 99, t: 36.6 },
      ef: {
        geral: 'Bom estado geral, incomodada com a luz, lúcida e orientada.',
        neuro: 'Glasgow 15, sem déficits focais, sem rigidez de nuca. Fundoscopia sem papiledema.'
      },
      ex: {},
      dx: 'Crise de enxaqueca sem aura',
      ddx: ['Hemorragia subaracnóidea', 'Meningite', 'Cefaleia tensional', 'Cefaleia em salvas', 'Trombose venosa cerebral'],
      req: [['dipirona', 'cetoprofeno', 'paracetamol', 'ibuprofeno', 'diclofenaco', 'metoclopramida']], bom: ['metoclopramida', 'dexametasona', 'cetoprofeno', 'ondansetrona'],
      ruim: {
        morfina: [-8, 'opioide não é indicado na enxaqueca: piora a náusea e favorece cefaleia por uso excessivo de medicação.'],
        tramadol: [-5, 'opioide não é indicado na enxaqueca: piora a náusea e favorece cefaleia por uso excessivo de medicação.']
      },
      essEx: [], uteis: [],
      destino: { alta: 20, obs: 4, transf: -15 },
      perola: 'Cefaleia igual às habituais e sem sinais de alarme (início súbito, "pior dor da vida", febre com rigidez de nuca, déficit focal, início após os 50 anos, piora progressiva, imunossupressão) dispensa imagem. Na crise: dipirona ou AINE com metoclopramida EV (o antiemético antidopaminérgico também trata a dor); dexametasona EV reduz a volta da dor nas 72 h seguintes. Evite opioides. Encaminhe à UBS para profilaxia se as crises são frequentes.'
    },
    // ---------------- AMARELO ----------------
    {
      id: 'pac', via: 'porta', cor: 'amarelo', sexo: 'M', idade: [25, 55],
      fala: 'Faz quatro dias que tô com tosse com catarro amarelo, febre e uma dor do lado direito quando respiro fundo.',
      hda: 'Tosse produtiva com expectoração amarelo-esverdeada há 4 dias, febre de até 38,8 °C e dor torácica à direita que piora com a respiração. Sem falta de ar em repouso. Aceita a dieta.',
      ant: 'Hígido. Nega tabagismo.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '124x78', fc: 96, fr: 20, sat: 95, t: 38.4 },
      ef: {
        geral: 'Bom estado geral, lúcido, febril, hidratado.',
        resp: 'Expansibilidade reduzida à direita, frêmito toracovocal aumentado e estertores crepitantes em base direita. Sem tiragem.'
      },
      ex: {
        rx: 'Consolidação (doença do espaço aéreo) no lobo inferior direito, por trás da cúpula diafragmática direita, com broncograma aéreo. Sem derrame pleural.',
        hemo: 'Hb 14,2 g/dL · Leucócitos 15.600/mm³ com 8% de bastões · Plaquetas 268.000/mm³',
        bioq: 'Ureia 32 mg/dL · Creatinina 0,9 mg/dL · Na 138 mEq/L · K 4,0 mEq/L',
        pocus: 'Consolidação subpleural com broncograma aéreo dinâmico na base direita. Sem derrame pleural. Coração sem alterações.'
      },
      dx: 'Pneumonia adquirida na comunidade (CURB-65 = 0)',
      ddx: ['Bronquite aguda', 'Tuberculose pulmonar', 'Tromboembolismo pulmonar', 'Insuficiência cardíaca descompensada', 'Derrame pleural neoplásico'],
      req: [['amoxicilina', 'azitromicina', 'claritromicina', 'amoxclav', 'doxiciclina']], bom: ['dipirona', 'paracetamol'],
      ruim: {
        corticoide: [-4, 'corticoide não traz benefício na pneumonia leve.'],
        levofloxacino: [-3, 'quinolona respiratória fica reservada para quem tem comorbidade ou alergia; no adulto hígido, amoxicilina ou macrolídeo.'],
        ciprofloxacino: [-5, 'ciprofloxacino tem cobertura ruim para pneumococo.'],
        ceftriaxona: [-4, 'antibiótico parenteral sem necessidade: com CURB-65 = 0 e tolerando a via oral, o tratamento é oral e em casa.']
      },
      essEx: ['rx'], uteis: ['hemo', 'bioq', 'pocus'],
      destino: { alta: 20, obs: 8, transf: -5 },
      perola: 'CURB-65 (Confusão, Ureia > 50 mg/dL, FR ≥ 30, PAS < 90 ou PAD ≤ 60, idade ≥ 65): 0–1 permite tratamento ambulatorial; 2, considerar internação; 3 ou mais, internar. Adulto hígido: amoxicilina, macrolídeo ou doxiciclina por 5 a 7 dias, com reavaliação em 48–72 h. O raio-X confirma o diagnóstico.'
    },
    {
      id: 'pielo', via: 'porta', cor: 'amarelo', sexo: 'F', idade: [18, 40],
      fala: 'Tô com ardência pra fazer xixi, febre com calafrio e dor nas costas do lado direito.',
      hda: 'Ardência e urgência para urinar há 4 dias; há 2 dias, febre de 39 °C com calafrios e dor lombar direita. Náuseas, sem vômitos, aceitando líquidos. Última menstruação há 2 semanas.',
      ant: 'Hígida. Duas cistites no último ano.', uso: 'Anticoncepcional oral.', alergia: 'Nega.',
      sv: { pa: '116x74', fc: 104, fr: 18, sat: 98, t: 38.9 },
      ef: {
        geral: 'Regular estado geral, febril, hidratada, lúcida.',
        abd: 'Dor leve em hipogástrio. Punho-percussão lombar (Giordano) positiva à direita. Sem irritação peritoneal.'
      },
      ex: {
        eas: 'Leucócitos > 100/campo · Nitrito positivo · Bactérias +++ · Hemácias 10/campo',
        hemo: 'Hb 12,9 g/dL · Leucócitos 16.200/mm³ com 6% de bastões · Plaquetas 230.000/mm³',
        bioq: 'Ureia 30 mg/dL · Creatinina 0,8 mg/dL · Na 138 · K 3,9',
        lactato: 'Lactato 1,4 mmol/L.',
        usg_abd: 'Rins de dimensões normais, sem hidronefrose e sem cálculos. Bexiga sem alterações.'
      },
      dx: 'Pielonefrite aguda não complicada',
      ddx: ['Cistite aguda', 'Cólica nefrética', 'Doença inflamatória pélvica', 'Apendicite aguda', 'Gravidez ectópica'],
      req: [['ceftriaxona', 'ciprofloxacino', 'levofloxacino']], bom: ['dipirona', 'ondansetrona', 'sf'],
      ruim: {
        amoxicilina: [-6, 'amoxicilina tem alta resistência entre os uropatógenos e não serve para pielonefrite empírica.']
      },
      essEx: ['eas'], uteis: ['hemo', 'bhcg', 'bioq', 'lactato', 'hemoc', 'usg_abd'],
      destino: { alta: 20, obs: 14, transf: 0 },
      perola: 'Pielonefrite sem sepse, sem obstrução e tolerando a via oral pode ser tratada em casa: dose inicial de ceftriaxona EV e depois antibiótico oral (por exemplo, ciprofloxacino por 7 dias, conforme o perfil local), com urocultura antes do antibiótico e retorno em 48–72 h. Em mulher em idade fértil, descarte gestação.'
    },
    {
      id: 'hipertensao', via: 'porta', cor: 'amarelo', sexo: 'F', idade: [50, 72],
      fala: 'Minha pressão tá 19 por 11 e tô com uma dor de cabeça na nuca. Esqueci de tomar o remédio ontem e hoje.',
      hda: 'Cefaleia occipital leve há 3 h. Ficou 2 dias sem a losartana. Nega dor no peito, falta de ar, alteração visual, fraqueza ou dificuldade para falar. Muito ansiosa com o número da pressão.',
      ant: 'Hipertensa há 10 anos.', uso: 'Losartana 50 mg de 12/12 h.', alergia: 'Nega.',
      sv: { pa: '188x108 (após 15 min de repouso: 176x102)', fc: 82, fr: 16, sat: 98, t: 36.4 },
      ef: {
        geral: 'Bom estado geral, ansiosa, lúcida e orientada.',
        cv: 'Ritmo regular, B4 presente, sem sopros. Pulsos simétricos.',
        neuro: 'Glasgow 15, sem déficits focais, sem rigidez de nuca. Fundoscopia sem papiledema ou hemorragias.'
      },
      ex: {
        ecg: 'Ritmo sinusal, FC 80 bpm. Sobrecarga ventricular esquerda. Sem alterações isquêmicas agudas.',
        eas: 'Sem proteinúria e sem hematúria.',
        bioq: 'Ureia 34 mg/dL · Creatinina 0,9 mg/dL · Na 140 · K 4,3'
      },
      dx: 'Hipertensão não controlada, sem lesão aguda de órgão-alvo',
      ddx: ['Emergência hipertensiva', 'Encefalopatia hipertensiva', 'AVC hemorrágico', 'Hemorragia subaracnóidea', 'Dissecção aguda de aorta'],
      req: [], bom: ['antihip', 'dipirona'],
      ruim: {
        nifedipino: [-15, 'nifedipino sublingual derruba a PA de forma abrupta e imprevisível, com risco de isquemia cerebral e miocárdica. É proscrito.'],
        furosemida: [-6, 'diurético EV não tem papel na PA elevada sem congestão.']
      },
      essEx: [], uteis: ['ecg', 'eas', 'bioq', 'hgt'],
      destino: { alta: 20, obs: 8, transf: -12 },
      perola: 'O que define emergência hipertensiva é a lesão aguda de órgão-alvo (AVC, síndrome coronariana, edema agudo de pulmão, dissecção de aorta, encefalopatia, eclâmpsia), e não o número da PA. Sem lesão aguda: repouso, tratar dor e ansiedade, reintroduzir ou ajustar o anti-hipertensivo oral e baixar a PA aos poucos em 24–48 h, com retorno à UBS.'
    },
    {
      id: 'apendicite', via: 'porta', cor: 'amarelo', sexo: 'M', idade: [15, 35],
      fala: 'A dor começou no meio da barriga ontem e agora foi pro lado direito, embaixo. Perdi a fome.',
      hda: 'Dor periumbilical há 20 h que migrou para a fossa ilíaca direita; piora ao andar e ao tossir. Sem apetite, com náuseas e febre baixa. Evacuou normalmente ontem.',
      ant: 'Hígido.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '122x76', fc: 100, fr: 18, sat: 98, t: 37.9 },
      ef: {
        geral: 'Regular estado geral, anda curvado, lúcido.',
        abd: 'Dor à palpação em fossa ilíaca direita com defesa localizada. Blumberg positivo, Rovsing positivo, sinal do psoas positivo.'
      },
      ex: {
        hemo: 'Hb 14,6 g/dL · Leucócitos 14.800/mm³ com 7% de bastões · Plaquetas 250.000/mm³',
        eas: 'Leucócitos 6/campo · Nitrito negativo · Sem hematúria.',
        usg_abd: 'Apêndice cecal não compressível, de fundo cego, com 8 mm de diâmetro e aspecto em alvo no corte transversal, com gordura periapendicular ecogênica (inflamada). Sem líquido livre.',
        tc_abd: 'Apêndice espessado na fossa ilíaca direita, com sinal da ponta de flecha no ceco, densificação da gordura periapendicular e provável apendicolito. Sem abscesso e sem pneumoperitônio.'
      },
      dx: 'Apendicite aguda',
      ddx: ['Gastroenterite aguda', 'Cólica nefrética direita', 'Adenite mesentérica', 'Diverticulite', 'Doença de Crohn'],
      req: ['jejum', ['dipirona', 'morfina', 'cetoprofeno']], bom: ['sf', 'ondansetrona', 'mov', 'ceftriaxona', 'metronidazol'],
      ruim: {
        amoxicilina: [-6, 'antibiótico oral com alta atrasa o tratamento cirúrgico.']
      },
      essEx: [], uteis: ['hemo', 'eas', 'bioq', 'usg_abd', 'tc_abd'],
      destino: { transf: 20, obs: 0, alta: -30 },
      perola: 'Escore de Alvarado: migração da dor, anorexia, náuseas ou vômitos, dor em FID, descompressão dolorosa, febre, leucocitose e desvio à esquerda. Analgesia adequada, inclusive com opioide, não mascara o diagnóstico. Conduta: dieta zero, hidratação, analgesia, antibiótico assim que o diagnóstico estiver firmado (por exemplo, ceftriaxona + metronidazol) e avaliação do cirurgião, que na UPA é feita via regulação.'
    },
    {
      id: 'ansiedade', via: 'porta', cor: 'amarelo', sexo: 'F', idade: [20, 35],
      fala: 'Meu coração disparou do nada, minhas mãos tão formigando e eu achei que ia morrer!',
      hda: 'Há 30 min, episódio súbito de palpitação, falta de ar, sudorese, tremor, formigamento nas mãos e ao redor da boca e medo intenso de morrer. Pico em 10 min, já melhorando. Episódios parecidos no último mês, investigados sem alterações. Nega dor no peito, drogas ou estimulantes.',
      ant: 'Hígida. Passando por um divórcio.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '132x84', fc: 108, fr: 24, sat: 99, t: 36.5 },
      ef: {
        geral: 'Ansiosa, chorosa, hiperventilando, corada, sem sinais de gravidade.'
      },
      ex: {
        ecg: 'Taquicardia sinusal, FC 104 bpm. Sem pré-excitação, QT normal, sem alterações isquêmicas.'
      },
      dx: 'Ataque de pânico',
      ddx: ['Síndrome coronariana aguda', 'Taquicardia supraventricular paroxística', 'Hipertireoidismo', 'Tromboembolismo pulmonar', 'Hipoglicemia'],
      req: [], bom: [],
      ruim: {
        morfina: [-6, 'opioide não tem indicação na crise de ansiedade.'],
        aas: [-4, 'sem suspeita de síndrome coronariana, AAS não está indicado.']
      },
      essEx: ['ecg'], uteis: ['hgt'],
      destino: { alta: 20, obs: 6, transf: -15 },
      perola: 'Ataque de pânico é diagnóstico de exclusão: diante de sintomas cardiorrespiratórios, ECG e exame clínico afastam causas orgânicas. Acolha, oriente respiração lenta e explique o que aconteceu. Benzodiazepínico pode ser usado pontualmente, mas o tratamento é ambulatorial (ISRS e psicoterapia): encaminhe à UBS ou ao CAPS.'
    },
    // ---------------- LARANJA ----------------
    {
      id: 'colica', via: 'porta', cor: 'laranja', sexo: 'M', idade: [25, 50],
      fala: 'Ai, doutor! Uma dor nas costas que desce pra virilha, não consigo ficar parado!',
      hda: 'Dor lombar esquerda súbita há 2 h, em cólica, 10/10, irradiada para flanco e região inguinal esquerda, com náuseas e um vômito. Não acha posição. Nega febre e ardência ao urinar.',
      ant: 'Episódio parecido há 3 anos: "eliminou uma pedrinha". Bebe pouca água.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '146x90', fc: 102, fr: 20, sat: 98, t: 36.7 },
      ef: {
        geral: 'Agitado, sudoreico, sem posição de alívio.',
        abd: 'Flácido, sem sinais de irritação peritoneal, sem massa pulsátil. Punho-percussão lombar (Giordano) positiva à esquerda.'
      },
      ex: {
        eas: 'Hemácias 45/campo · Leucócitos 4/campo · Nitrito negativo · Sem bactérias.',
        bioq: 'Ureia 30 mg/dL · Creatinina 1,0 mg/dL · Na 140 · K 4,2',
        usg_abd: 'Hidronefrose leve à esquerda. Cálculo de 6 mm na junção ureterovesical esquerda, com sombra acústica posterior. Rim direito normal.',
        tc_abd: 'TC sem contraste: cálculo de 6 mm no ureter distal esquerdo, com hidronefrose leve a montante.'
      },
      dx: 'Cólica nefrética (urolitíase)',
      ddx: ['Pielonefrite aguda', 'Aneurisma de aorta abdominal', 'Apendicite aguda', 'Lombalgia mecânica', 'Torção testicular'],
      req: [['cetoprofeno', 'diclofenaco', 'dipirona', 'morfina']], bom: ['cetoprofeno', 'diclofenaco', 'ondansetrona'],
      ruim: {
        ceftriaxona: [-6, 'sem febre ou sinais de infecção urinária, antibiótico não está indicado.']
      },
      essEx: ['eas'], uteis: ['bioq', 'hemo', 'usg_abd', 'tc_abd'],
      destino: { alta: 20, obs: 12, transf: -5 },
      perola: 'AINE é a analgesia de primeira linha na cólica renal (com função renal normal), podendo associar dipirona; opioide fica para dor refratária. Cálculos distais de 5 a 10 mm podem receber terapia expulsiva com tansulosina. Encaminhe com urgência se houver febre (rim obstruído e infectado), rim único ou anúria, insuficiência renal ou dor refratária.'
    },
    {
      id: 'dengue', via: 'porta', cor: 'laranja', sexo: 'F', idade: [18, 45],
      fala: 'Tô com febre há cinco dias e hoje a barriga começou a doer muito. Vomitei várias vezes e fico tonta quando levanto.',
      hda: 'Febre alta, dor no corpo, dor atrás dos olhos e nas articulações há 5 dias. A febre passou ontem, mas hoje surgiu dor abdominal intensa e contínua, vômitos persistentes (5 episódios) e tontura ao ficar de pé. Vários casos de dengue na rua onde mora.',
      ant: 'Hígida.', uso: 'Tomou dipirona em casa.', alergia: 'Nega.',
      sv: { pa: '100x70 (deitada) · 84x60 (em pé)', fc: 112, fr: 20, sat: 98, t: 36.9 },
      ef: {
        geral: 'Regular estado geral, prostrada, desidratada ++/4+.',
        cv: 'Taquicárdica, bulhas normofonéticas, pulsos cheios. Enchimento capilar de 2 s.',
        resp: 'Murmúrio vesicular diminuído em base direita.',
        abd: 'Doloroso à palpação difusa, sem defesa. Fígado palpável a 3 cm do rebordo costal direito, doloroso.',
        pele: 'Petéquias em membros inferiores. Extremidades aquecidas.'
      },
      ex: {
        hemo: 'Hb 15,8 g/dL · Ht 49% (Ht prévio: 38%) · Leucócitos 2.900/mm³ · Plaquetas 38.000/mm³',
        pl: 'Prova do laço positiva (28 petéquias em 2,5 cm²).',
        rx: 'Pequeno derrame pleural à direita.',
        bioq: 'Ureia 40 mg/dL · Creatinina 0,9 mg/dL · Na 136 · K 3,6',
        usg_abd: 'Espessamento difuso da parede da vesícula biliar, pequena quantidade de líquido livre na pelve e derrame pleural à direita.',
        pocus: 'Veia cava inferior fina, com colapso inspiratório maior que 50%. Pequeno derrame pleural à direita e líquido livre na pelve.'
      },
      dx: 'Dengue com sinais de alarme (grupo C)',
      ddx: ['Dengue sem sinais de alarme (grupo B)', 'Chikungunya', 'Leptospirose', 'Apendicite aguda', 'Gastroenterite aguda'],
      req: [['sf', 'ringer']], bom: ['ondansetrona', 'dipirona', 'paracetamol', 'mov'],
      ruim: {
        aas: [-15, 'AAS é contraindicado na dengue: aumenta o risco de sangramento.'],
        cetoprofeno: [-15, 'AINEs são contraindicados na dengue (sangramento e lesão renal).'],
        enoxaparina: [-15, 'anticoagulante com plaquetopenia e risco de sangramento.'],
        corticoide: [-5, 'corticoide não traz benefício na dengue.']
      },
      essEx: ['hemo'], uteis: ['rx', 'bioq', 'pl', 'bhcg', 'usg_abd', 'pocus'],
      destino: { transf: 20, obs: 12, alta: -25 },
      pos: { sv: { pa: '108x72', fc: 96 }, ef: { geral: 'Após hidratação: mais disposta, diurese presente, vômitos cessaram.' } },
      perola: 'Os sinais de alarme costumam surgir quando a febre cede: dor abdominal intensa e contínua, vômitos persistentes, acúmulo de líquidos, hipotensão postural, hepatomegalia > 2 cm, sangramento de mucosa, letargia e hematócrito subindo. Grupo C: hidratação venosa imediata (SF 10 mL/kg na 1ª hora), reavaliação clínica e do hematócrito, e internação. Sinais de choque (extremidades frias, pulso fino, enchimento capilar > 2 s, PA convergente, hipotensão) já são grupo D: 20 mL/kg em 20 min, repetidos até 3 vezes. Nunca AAS ou AINE.'
    },
    {
      id: 'asma', via: 'porta', cor: 'laranja', sexo: 'M', idade: [16, 35],
      fala: 'Não... consigo... respirar. A bombinha... não fez efeito.',
      hda: 'Asmático desde a infância. Piora da falta de ar há 6 h, depois de uma faxina com muita poeira; usou salbutamol spray várias vezes sem melhora. Fala só frases curtas. Já foi internado por asma há 2 anos. Nega febre.',
      ant: 'Asma.', uso: 'Abandonou a budesonida/formoterol há meses; usa só salbutamol de resgate.', alergia: 'Nega.',
      sv: { pa: '132x80', fc: 124, fr: 30, sat: 89, t: 36.6 },
      ef: {
        geral: 'Dispneico, sentado inclinado para a frente, fala entrecortada, ansioso.',
        resp: 'Tiragem intercostal e de fúrcula, sibilos expiratórios difusos, expiração prolongada, murmúrio vesicular globalmente reduzido.',
        cv: 'Taquicárdico, ritmo regular.'
      },
      ex: {
        gaso: 'pH 7,45 · pCO₂ 33 mmHg · pO₂ 57 mmHg · HCO₃ 23 mEq/L · SatO₂ 89%',
        rx: 'Hiperinsuflação pulmonar. Sem consolidações e sem pneumotórax.'
      },
      dx: 'Crise de asma grave',
      ddx: ['DPOC exacerbado', 'Pneumonia adquirida na comunidade', 'Pneumotórax espontâneo', 'Edema agudo de pulmão', 'Anafilaxia'],
      req: ['o2', 'salbutamol', 'corticoide'], bom: ['ipratropio', 'magnesio', 'mov'],
      ruim: {
        diazepam: [-15, 'sedativo na crise asmática pode precipitar parada respiratória.'],
        morfina: [-12, 'opioide deprime o drive respiratório na crise asmática.'],
        amoxicilina: [-4, 'sem sinais de infecção bacteriana, antibiótico é desnecessário.']
      },
      essEx: [], uteis: ['gaso', 'rx'],
      destino: { obs: 20, transf: 14, alta: -20 },
      pos: { sv: { fc: 104, fr: 22, sat: 95 }, ef: { resp: 'Após tratamento: sibilos esparsos, sem tiragem, fala frases completas.' } },
      perola: 'Frases curtas, FR > 30, FC > 120, SpO₂ < 90–92% e musculatura acessória caracterizam crise grave (tórax silencioso, confusão ou bradicardia indicam risco de vida). Trate com O₂ (alvo de SpO₂ 93–95%), salbutamol repetido a cada 20 min na 1ª hora mais ipratrópio, corticoide sistêmico precoce e sulfato de magnésio EV se a resposta for ruim. Reavalie em 1 h; sem melhora, interne.'
    },
    {
      id: 'cad', via: 'porta', cor: 'laranja', sexo: 'F', idade: [16, 28],
      fala: 'Tô com muita sede, fazendo xixi toda hora, vomitando e com dor na barriga. Tô muito cansada.',
      hda: 'Diabética tipo 1 há 8 anos, sem insulina há 3 dias (acabou e não conseguiu renovar a receita). Muita sede, urina demais, vômitos, dor abdominal difusa e fraqueza. A mãe acha que ela está "respirando fundo".',
      ant: 'Diabetes tipo 1.', uso: 'Insulina NPH e regular (sem usar há 3 dias).', alergia: 'Nega.',
      sv: { pa: '100x62', fc: 118, fr: 28, sat: 98, t: 36.8, hgt: 'HI (acima de 500)' },
      ef: {
        geral: 'Sonolenta mas responsiva, desidratada +++/4+, hálito cetônico.',
        resp: 'Respiração rápida e profunda (Kussmaul), murmúrio vesicular sem ruídos adventícios.',
        abd: 'Dor difusa leve à palpação, sem irritação peritoneal.'
      },
      ex: {
        gaso: 'pH 7,08 · pCO₂ 18 mmHg · HCO₃ 6 mEq/L · BE −22',
        bioq: 'Glicose 586 mg/dL · Na 131 · K 5,6 · Cl 97 mEq/L · Ureia 58 · Creatinina 1,4 · Ânion gap 28',
        eas: 'Glicosúria ++++ · Cetonúria +++',
        hemo: 'Hb 15,2 g/dL · Leucócitos 16.000/mm³ (estresse) · Plaquetas 310.000/mm³'
      },
      dx: 'Cetoacidose diabética',
      ddx: ['Estado hiperglicêmico hiperosmolar', 'Gastroenterite aguda', 'Apendicite aguda', 'Pancreatite aguda', 'Intoxicação por salicilatos'],
      req: [['sf', 'ringer'], 'insulina'], bom: ['mov', 'ondansetrona'],
      ruim: {
        bicarbonato: [-10, 'bicarbonato só é considerado com pH abaixo de 7,0; aqui o pH é 7,08.'],
        potassio: [-8, 'com K de 5,6 não se repõe potássio de início: a reposição começa quando o K cai abaixo de 5,0 e há diurese.'],
        glicose: [-15, 'glicose hipertônica numa paciente com glicemia acima de 500.']
      },
      antes: { insulina: { ex: 'bioq', pronto: true, pts: -8, msg: 'insulina iniciada antes de conhecer o potássio: se K < 3,5, a insulina derruba ainda mais o potássio e pode causar arritmia fatal.' } },
      essEx: ['gaso', 'bioq'], uteis: ['hgt', 'eas', 'hemo', 'bhcg', 'ecg'],
      destino: { transf: 20, obs: 0, alta: -30 },
      pos: { sv: { fc: 102, fr: 22, hgt: 312 }, ef: { geral: 'Após volume e insulina: mais desperta, mucosas menos secas.' } },
      perola: 'CAD (consenso de 2024) = glicemia ≥ 200 mg/dL ou diabetes conhecido + cetose (β-hidroxibutirato ≥ 3,0 mmol/L ou cetonúria ≥ 2+) + acidose metabólica (pH < 7,3 ou HCO₃ < 18). Ordem: 1) cristaloide (SF 0,9% ou Ringer lactato) 500 a 1.000 mL/h nas primeiras 2–4 h; 2) dosar o potássio antes da insulina (se < 3,5, repor e adiar a insulina; repor também quando ficar abaixo de 5,0); 3) insulina regular 0,1 U/kg/h; 4) glicose no soro quando a glicemia cair abaixo de 250 mg/dL, mantendo a insulina até a cetose resolver; 5) bicarbonato só se pH < 7,0. Procure o fator desencadeante e interne; pH < 7,0 ou rebaixamento pedem UTI.'
    },
    {
      id: 'hipoglicemia', via: 'porta', cor: 'laranja', sexo: 'M', idade: [62, 80],
      quem: 'Filha',
      fala: 'Meu pai tá confuso, suando frio, falando coisa sem sentido. Ele usa insulina e quase não jantou.',
      hda: 'Diabético tipo 2 em uso de insulina NPH. Aplicou a dose habitual da noite, mas comeu pouco. Há 1 h ficou confuso, suado e trêmulo.',
      ant: 'Diabetes tipo 2, hipertensão.', uso: 'Insulina NPH 30 UI à noite, metformina, losartana.', alergia: 'Nega.',
      sv: { pa: '142x82', fc: 106, fr: 18, sat: 97, t: 36.0, hgt: 38 },
      ef: {
        geral: 'Sonolento e confuso, sudorese profusa, pálido.',
        neuro: 'Glasgow 13 (O3 V4 M6), pupilas isocóricas, sem déficit motor focal.',
        pele: 'Fria e úmida.'
      },
      ex: {},
      dx: 'Hipoglicemia grave por insulina',
      ddx: ['AVC agudo', 'Intoxicação exógena', 'Sepse com encefalopatia', 'Estado pós-ictal', 'Estado hiperglicêmico hiperosmolar'],
      req: ['glicose'], bom: ['mov'],
      ruim: {
        insulina: [-25, 'insulina em paciente hipoglicêmico é um erro grave.'],
        diazepam: [-8, 'sedativo em rebaixamento de consciência sem diagnóstico.']
      },
      essEx: ['hgt'], uteis: ['bioq', 'ecg'],
      destino: { obs: 20, transf: 5, alta: -12 },
      pos: { sv: { hgt: 132, fc: 88 }, ef: { geral: 'Após a glicose: lúcido, orientado, pedindo comida.', neuro: 'Glasgow 15, sem déficits.' } },
      perola: 'Toda alteração de consciência pede glicemia capilar imediata. Hipoglicemia grave: glicose 50% 40–60 mL EV (ou glucagon 1 mg IM sem acesso venoso), depois aporte de glicose e alimentação. Hipoglicemia por insulina NPH ou sulfonilureia tende a voltar: observe por horas e revise a prescrição antes da alta. Em etilistas ou desnutridos, tiamina junto com a glicose.'
    },
    // ---------------- VERMELHO pela porta ----------------
    {
      id: 'anafilaxia', via: 'porta', cor: 'vermelho', sexo: 'M', idade: [20, 50],
      fala: 'Comi um pastel de camarão e a boca começou a inchar... a garganta tá fechando!',
      hda: 'Há 20 min, depois de comer camarão: coceira intensa, placas vermelhas pelo corpo, inchaço de lábios e pálpebras, rouquidão, sensação de garganta fechando e tontura.',
      ant: 'Rinite. Já teve coceira com frutos do mar.', uso: 'Nenhum.', alergia: 'Frutos do mar (suspeita).',
      sv: { pa: '82x48', fc: 128, fr: 28, sat: 91, t: 36.6 },
      ef: {
        geral: 'Ansioso, voz rouca, pálido.',
        resp: 'Estridor inspiratório leve, sibilos difusos.',
        cv: 'Taquicárdico, pulsos finos.',
        pele: 'Urticária generalizada, angioedema de lábios e pálpebras.'
      },
      ex: {},
      dx: 'Anafilaxia com choque',
      ddx: ['Angioedema por IECA', 'Crise de asma', 'Urticária aguda isolada', 'Choque séptico', 'Ataque de pânico'],
      req: ['adrenalina', 'o2', ['sf', 'ringer']], bom: ['antihist', 'corticoide', 'salbutamol', 'mov'],
      ruim: {},
      essEx: [], uteis: ['hgt', 'ecg'],
      destino: { obs: 20, transf: 12, alta: -25 },
      pos: { sv: { pa: '112x70', fc: 102, fr: 20, sat: 96 }, ef: { resp: 'Após adrenalina: sem estridor, sibilos esparsos.', pele: 'Urticária regredindo, angioedema menor.' } },
      perola: 'Adrenalina IM é a primeira e mais importante medicação: 0,5 mg (0,01 mg/kg) no vasto lateral da coxa, repetida a cada 5–15 min se preciso. Junto: O₂, decúbito com pernas elevadas e cristaloide em bolus se houver hipotensão. Anti-histamínico e corticoide são adjuvantes e não substituem a adrenalina. Observe de 6 a 24 h pelo risco de reação bifásica.'
    },
    // ---------------- SAMU ----------------
    {
      id: 'iam', via: 'samu', cor: 'vermelho', sexo: 'M', idade: [50, 70], resumo: 'homem com dor torácica há 1 h 20 min, sudoreico',
      ritmo: 'fv', bonus: { ecg10: true },
      fala: 'Tá apertando muito o peito... parece que tem um peso aqui. Desce pro braço.',
      hda: 'Dor precordial em aperto há 1 h 20 min, iniciada em repouso, irradiada para o braço esquerdo e a mandíbula, com sudorese fria e náuseas. Não alivia com repouso.',
      ant: 'Hipertenso, diabético, tabagista (40 maços-ano).', uso: 'Losartana e metformina. Nega uso de sildenafila.', alergia: 'Nega.',
      sv: { pa: '156x94', fc: 102, fr: 22, sat: 95, t: 36.3, hgt: 196 },
      ef: {
        geral: 'Regular estado geral, sudoreico, pálido, ansioso.',
        cv: 'Ritmo regular, bulhas normofonéticas, sem sopros. Pulsos simétricos nos 4 membros.',
        resp: 'Murmúrio vesicular presente, sem estertores.',
        pele: 'Fria e úmida.'
      },
      ex: {
        ecg: 'Ritmo sinusal, FC 100 bpm. Supradesnivelamento do segmento ST de 3–4 mm em V1–V4, com infradesnivelamento recíproco em DII, DIII e aVF.',
        trop: 'Troponina I ultrassensível: 2.840 ng/L (VR < 34).',
        rx: 'Área cardíaca normal, sem congestão, mediastino de aspecto habitual.',
        bioq: 'Ureia 40 mg/dL · Creatinina 1,0 mg/dL · Na 139 · K 4,4',
        pocus: 'Hipocinesia das paredes anterior e septal do VE, sem derrame pericárdico. Linhas A bilaterais.'
      },
      dx: 'IAM com supradesnivelamento do ST (parede anterior)',
      ddx: ['IAM sem supra ou angina instável', 'Dissecção aguda de aorta', 'Tromboembolismo pulmonar', 'Pericardite aguda', 'Espasmo esofágico'],
      req: ['mov', 'aas', 'clopidogrel'], bom: ['enoxaparina', 'heparina', 'nitrato', 'morfina', 'tenecteplase'],
      ruim: {
        cetoprofeno: [-10, 'AINE no infarto aumenta eventos cardiovasculares e sangramento.'],
        nifedipino: [-12, 'nifedipino de ação rápida aumenta a mortalidade na síndrome coronariana.'],
        o2: [-2, 'O₂ de rotina com SpO₂ ≥ 90% não traz benefício no infarto.']
      },
      essEx: ['ecg'], uteis: ['trop', 'rx', 'hemo', 'bioq', 'hgt', 'pocus', 'coag'],
      destino: { transf: 20, obs: -15, alta: -40 },
      pos: { sv: { fc: 92, pa: '138x86' }, ef: { geral: 'Após medicações: dor menor (4/10), ainda sudoreico.' } },
      perola: 'Dor torácica pede ECG em até 10 min. IAM com supra de ST precisa de reperfusão o quanto antes: angioplastia primária (porta-balão ≤ 90 min, ou ≤ 120 min contando a transferência) ou fibrinólise (porta-agulha ≤ 30 min) quando a hemodinâmica não estiver disponível a tempo. Na UPA, acione a regulação já. Dupla antiagregação (AAS + clopidogrel) e anticoagulação. O₂ só se SpO₂ < 90%. Não espere a troponina.'
    },
    {
      id: 'avc', via: 'samu', cor: 'vermelho', sexo: 'M', idade: [62, 82], resumo: 'idoso com fraqueza súbita e fala enrolada há 40 min',
      ritmo: 'aesp', quem: 'Esposa',
      fala: 'Ele tava jantando e de repente a boca entortou e o braço direito ficou mole. Não consegue falar direito. Foi há uns 40 minutos.',
      hda: 'Déficit neurológico súbito há 40 min, com horário bem definido: boca torta, fraqueza no braço e na perna direitos e dificuldade para falar. Sem trauma e sem convulsão.',
      ant: 'Hipertenso, fibrilação atrial.', uso: 'Parou a varfarina por conta própria há 6 meses. Losartana.', alergia: 'Nega.',
      sv: { pa: '178x98', fc: 96, fr: 18, sat: 96, t: 36.5, hgt: 132 },
      ef: {
        geral: 'Regular estado geral, acordado, tenta falar sem conseguir.',
        neuro: 'Afasia de expressão, paralisia facial central à direita (poupa a testa), hemiparesia direita (força grau 2 no braço e 3 na perna). NIHSS estimado: 12.',
        cv: 'Ritmo irregularmente irregular, sem sopros.'
      },
      ex: {
        ecg: 'Fibrilação atrial com resposta ventricular de cerca de 95 bpm. Sem supra de ST.',
        tc_cranio: 'Sem sangramento intracraniano. Artéria cerebral média esquerda hiperdensa e perda da fita insular à esquerda (isquemia precoce), sem área extensa de isquemia estabelecida (ASPECTS 9).',
        coag: 'TAP 94% · INR 1,1 · TTPa 31 s (sem efeito da varfarina suspensa).'
      },
      dx: 'AVC agudo dentro da janela para trombólise',
      ddx: ['Hipoglicemia', 'Paralisia de Bell', 'Crise convulsiva com paralisia de Todd', 'Enxaqueca com aura', 'Encefalopatia hipertensiva'],
      req: ['mov'], bom: [],
      ruim: {
        aas: [-12, 'AAS antes da tomografia: pode ser um AVC hemorrágico.'],
        enoxaparina: [-15, 'anticoagular antes da tomografia é contraindicado.'],
        antihip: [-10, 'com PA de 178x98, não se baixa a pressão na fase aguda: só se passar de 220x120 (ou de 185x110 em quem vai trombolisar).'],
        nifedipino: [-15, 'queda abrupta da PA amplia a área isquêmica.'],
        glicose: [-8, 'com glicemia normal, glicose hipertônica piora o prognóstico do AVC.'],
        diazepam: [-6, 'sedação atrapalha a avaliação neurológica.']
      },
      antes: {
        alteplase: { ex: 'tc_cranio', pronto: true, pts: -20, msg: 'trombolítico antes da tomografia: sem excluir sangramento, a trombólise pode ser fatal.' },
        tenecteplase: { ex: 'tc_cranio', pronto: true, pts: -20, msg: 'trombolítico antes da tomografia: sem excluir sangramento, a trombólise pode ser fatal.' }
      },
      essEx: ['hgt'], uteis: ['ecg', 'hemo', 'bioq', 'tc_cranio', 'coag'],
      destino: { transf: 20, obs: -20, alta: -40 },
      perola: 'Déficit neurológico súbito é AVC até prova em contrário, e o horário em que foi visto bem pela última vez define o tratamento. Cheque a glicemia capilar (hipoglicemia imita AVC). Trombólise EV até 4,5 h (tenecteplase 0,25 mg/kg em bolus, máximo de 25 mg, ou alteplase 0,9 mg/kg; a diretriz AHA/ASA de 2026 coloca as duas no mesmo nível); trombectomia em oclusão de grande vaso até 24 h em casos selecionados. Na UPA: ABC, glicemia, tratar PA só se > 220x120 (ou > 185x110 se candidato a trombólise), nada de antiagregante ou anticoagulante antes da TC e regulação imediata para um centro de AVC. Paralisia facial central poupa a testa; a de Bell, não.'
    },
    {
      id: 'convulsao', via: 'samu', cor: 'vermelho', sexo: 'M', idade: [22, 45], resumo: 'jovem epiléptico em crise convulsiva há 8 min',
      ritmo: 'aesp', quem: 'Equipe do SAMU', convulsiona: true,
      fala: 'Paciente epiléptico, convulsionando há uns oito minutos sem recuperar a consciência entre as crises.',
      hda: 'Epilepsia, usa fenitoína de forma irregular. Crise tônico-clônica generalizada iniciada há cerca de 8 min, sem recuperar a consciência. Sem trauma relatado.',
      ant: 'Epilepsia desde a adolescência. Etilista social.', uso: 'Fenitoína 100 mg de 8/8 h (irregular).', alergia: 'Nega.',
      sv: { pa: '152x90', fc: 132, fr: 24, sat: 90, t: 37.6, hgt: 104 },
      ef: {
        geral: 'Sialorreia, cianose perioral.',
        neuro: 'Crise tônico-clônica generalizada em curso. Não responsivo. Pupilas isocóricas. Mordedura de língua.',
        resp: 'Respiração irregular, roncos de transmissão.'
      },
      ex: {},
      dx: 'Estado de mal epiléptico',
      ddx: ['Hipoglicemia', 'Síncope convulsiva', 'Crise não epiléptica psicogênica', 'Meningoencefalite', 'Abstinência alcoólica'],
      req: ['o2', ['diazepam', 'midazolam']], bom: ['mov', 'fenitoina'],
      ruim: {
        morfina: [-8, 'opioide não tem papel na crise convulsiva e deprime a respiração.']
      },
      essEx: ['hgt'], uteis: ['bioq', 'hemo', 'gaso', 'ecg', 'tc_cranio'],
      destino: { transf: 20, obs: -5, alta: -30 },
      pos: { sv: { fc: 108, sat: 95 }, ef: { neuro: 'Após benzodiazepínico: crise cessou. Sonolento (pós-ictal), Glasgow 10, sem déficit focal evidente.' } },
      perola: 'Crise com mais de 5 min, ou crises sem recuperação entre elas, é estado de mal: trate já. ABC, O₂, decúbito lateral, glicemia capilar e benzodiazepínico (diazepam 10 mg EV ou midazolam 10 mg IM), que pode ser repetido uma vez. Se persistir, fenitoína 20 mg/kg EV ou outra droga de segunda linha. Refratário a duas drogas: intubação e UTI. Em etilistas, tiamina.'
    },
    {
      id: 'eap', via: 'samu', cor: 'vermelho', sexo: 'F', idade: [62, 85], resumo: 'idosa com falta de ar intensa e secreção rósea',
      ritmo: 'aesp',
      fala: 'Não consigo... respirar... piorou quando deitei.',
      hda: 'Falta de ar progressiva há 2 dias, com piora súbita há 2 h: não consegue deitar e tosse com secreção rósea espumosa. Tem insuficiência cardíaca e hipertensão, está sem furosemida há 1 semana e comeu feijoada salgada no almoço.',
      ant: 'Insuficiência cardíaca com fração de ejeção reduzida, hipertensão.', uso: 'Furosemida, enalapril e carvedilol, de forma irregular.', alergia: 'Nega.',
      sv: { pa: '212x118', fc: 118, fr: 34, sat: 82, t: 36.4 },
      ef: {
        geral: 'Sentada, angustiada, sudoreica, cianose de extremidades.',
        resp: 'Estertores crepitantes até os ápices, bilateralmente.',
        cv: 'Taquicárdica, B3 presente, turgência jugular a 45°.',
        pele: 'Edema de membros inferiores 2+/4+, extremidades frias.'
      },
      ex: {
        rx: 'Congestão pulmonar bilateral peri-hilar ("asa de borboleta"), cefalização da trama vascular, cardiomegalia.',
        ecg: 'Taquicardia sinusal, sobrecarga ventricular esquerda. Sem supra de ST.',
        trop: 'Troponina 40 ng/L (VR < 34), estável na segunda dosagem.',
        gaso: 'pH 7,30 · pCO₂ 46 mmHg · pO₂ 52 mmHg · HCO₃ 22 mEq/L',
        bioq: 'Ureia 62 mg/dL · Creatinina 1,3 mg/dL · Na 134 · K 4,6',
        pocus: 'Linhas B difusas e bilaterais. VE dilatado, com contratilidade globalmente reduzida. Veia cava inferior pletórica, sem variação respiratória.'
      },
      dx: 'Edema agudo de pulmão hipertensivo (IC descompensada)',
      ddx: ['Pneumonia grave', 'Crise de asma', 'DPOC exacerbado', 'Tromboembolismo pulmonar', 'Síndrome do desconforto respiratório agudo'],
      req: [['vni', 'o2'], ['nitrato', 'nitroglicerina'], 'furosemida'], bom: ['vni', 'mov'],
      ruim: {
        sf: [-15, 'volume num paciente congesto piora o edema pulmonar.'],
        nifedipino: [-10, 'nifedipino sublingual causa queda imprevisível da PA.'],
        morfina: [-4, 'morfina no edema agudo de pulmão se associa a pior desfecho; evite de rotina.']
      },
      essEx: ['ecg'], uteis: ['rx', 'trop', 'gaso', 'bioq', 'hemo', 'pocus'],
      destino: { transf: 20, obs: 0, alta: -35 },
      pos: { sv: { pa: '158x90', fc: 100, fr: 24, sat: 94 }, ef: { resp: 'Após tratamento: crepitações em bases, menos esforço respiratório.' } },
      perola: 'Edema agudo de pulmão hipertensivo: sente o paciente, dê O₂ e VNI (CPAP ou BiPAP reduzem intubação), vasodilatador em dose alta (nitrato SL ou EV, a principal droga quando a PA está alta) e diurético de alça EV. Nada de volume. ECG para procurar síndrome coronariana ou arritmia como gatilho. Interne.'
    },
    {
      id: 'sepse', via: 'samu', cor: 'vermelho', sexo: 'F', idade: [72, 90], resumo: 'idosa acamada, febril e sonolenta',
      ritmo: 'aesp', quem: 'Cuidadora', bonus: { atb60: true },
      fala: 'Ela tá muito sonolenta desde cedo, com febre, respirando rápido e quase não fez xixi hoje.',
      hda: 'Idosa acamada (sequela de AVC), com tosse há 3 dias e febre. Hoje está sonolenta, não aceitou a dieta e urinou pouco.',
      ant: 'Sequela de AVC, hipertensão, demência.', uso: 'AAS e anlodipino.', alergia: 'Nega.',
      sv: { pa: '84x50 (PAM 61)', fc: 122, fr: 30, sat: 88, t: 38.9, hgt: 142 },
      ef: {
        geral: 'Sonolenta (Glasgow 13), desidratada, gemente.',
        resp: 'Taquipneica, estertores crepitantes em base esquerda.',
        cv: 'Taquicárdica, pulsos finos. Enchimento capilar de 4 s.',
        pele: 'Extremidades frias, livedo nos joelhos.'
      },
      ex: {
        lactato: 'Lactato 4,6 mmol/L.',
        hemo: 'Hb 11,8 g/dL · Leucócitos 21.000/mm³ com 12% de bastões · Plaquetas 140.000/mm³',
        rx: 'Radiografia AP no leito: volumes pulmonares baixos e consolidação no lobo inferior esquerdo. Sem pneumotórax.',
        bioq: 'Ureia 88 mg/dL · Creatinina 1,9 mg/dL · Na 146 · K 4,0',
        gaso: 'pH 7,29 · pCO₂ 30 mmHg · pO₂ 55 mmHg · HCO₃ 15 mEq/L',
        hemoc: 'Coletadas antes do antibiótico. Resultado em 48–72 h.',
        pocus: 'VE hiperdinâmico. Veia cava inferior fina, com colapso maior que 50%. Consolidação com broncograma aéreo na base esquerda.'
      },
      dx: 'Choque séptico de foco pulmonar',
      ddx: ['Pneumonia sem disfunção orgânica', 'Insuficiência cardíaca descompensada', 'Novo AVC', 'Desidratação por baixa ingesta', 'Tromboembolismo pulmonar'],
      req: ['o2', ['sf', 'ringer'], 'ceftriaxona'], bom: ['mov', 'noradrenalina', 'azitromicina'],
      ruim: {
        furosemida: [-10, 'diurético no choque séptico agrava a hipoperfusão.'],
        nifedipino: [-12, 'anti-hipertensivo em paciente chocado.']
      },
      antes: { ceftriaxona: { ex: 'hemoc', pronto: false, pts: -3, msg: 'colete hemoculturas antes do antibiótico, sem atrasá-lo.' } },
      essEx: ['lactato', 'hemoc'], uteis: ['hemo', 'rx', 'bioq', 'gaso', 'eas', 'hgt', 'pocus', 'coag'],
      destino: { transf: 20, obs: -10, alta: -40 },
      pos: { sv: { pa: '102x60 (PAM 74)', fc: 104, sat: 94 }, ef: { cv: 'Após volume: enchimento capilar de 3 s, pulsos mais cheios.' } },
      perola: 'Pacote da 1ª hora: lactato, hemoculturas antes do antibiótico, antibiótico de amplo espectro em até 1 h (na pneumonia grave, betalactâmico como a ceftriaxona associado a um macrolídeo), cristaloide 30 mL/kg se hipotensão ou lactato ≥ 4 mmol/L e noradrenalina se a PAM seguir < 65 mmHg apesar do volume. O qSOFA (FR ≥ 22, alteração mental, PAS ≤ 100) é alerta, não diagnóstico. Choque séptico vai para UTI.'
    },
    {
      id: 'pcr', via: 'samu', cor: 'vermelho', sexo: 'M', idade: [48, 68], resumo: 'homem em parada cardiorrespiratória, RCP em curso',
      ritmo: 'fv', chegaEmPCR: true, quem: 'Equipe do SAMU',
      fala: 'Colapsou na frente da família há seis minutos! Massagem em curso, o monitor mostra FV!',
      hda: 'Dor no peito há 1 h, colapsou subitamente em casa. A família começou a RCP orientada pelo SAMU por telefone. A equipe chegou em 5 min e encontrou ritmo chocável.',
      ant: 'Hipertenso, tabagista, dislipidêmico.', uso: 'Losartana e sinvastatina.', alergia: 'Nega.',
      sv: { pa: '96x58', fc: 112, fr: 16, sat: 94, t: 36.0 },
      ef: {
        geral: 'Pós-RCE: grave, comatoso, pálido.',
        neuro: 'Glasgow 6, pupilas isocóricas e fotorreagentes.',
        cv: 'Taquicárdico, pulsos centrais presentes.',
        resp: 'Respiração espontânea irregular, murmúrio vesicular presente.'
      },
      ex: {
        ecg: 'Taquicardia sinusal. Supradesnivelamento do ST em DII, DIII e aVF (IAM inferior).',
        trop: 'Troponina I ultrassensível: 1.120 ng/L (VR < 34).',
        gaso: 'pH 7,18 · pCO₂ 48 mmHg · pO₂ 70 mmHg · HCO₃ 17 · lactato 6,2',
        bioq: 'Ureia 36 · Creatinina 1,1 · Na 140 · K 4,1',
        pocus: 'Após o RCE: acinesia da parede inferior do VE, sem derrame pericárdico, VD de tamanho normal, deslizamento pleural bilateral.'
      },
      dx: 'PCR em FV por provável IAM, pós-RCE',
      ddx: ['PCR por hipóxia', 'Tromboembolismo pulmonar maciço', 'Tamponamento cardíaco', 'Hipercalemia', 'Pneumotórax hipertensivo'],
      req: ['mov', 'o2'], bom: ['noradrenalina'],
      ruim: {
        glicose: [-6, 'hiperglicemia piora o prognóstico neurológico pós-parada.'],
        nifedipino: [-12, 'anti-hipertensivo num paciente instável pós-parada.']
      },
      essEx: ['ecg'], uteis: ['trop', 'gaso', 'bioq', 'hgt', 'hemo', 'rx', 'pocus'],
      destino: { transf: 20, obs: -20, alta: -40 },
      perola: 'FV ou TV sem pulso: choque o mais rápido possível, RCP de alta qualidade (100 a 120 por minuto, 5 a 6 cm, retorno total do tórax, mínimas interrupções), adrenalina 1 mg a cada 3–5 min a partir do 2º choque e amiodarona 300 mg após o 3º (segunda dose de 150 mg). Depois do RCE: ECG de 12 derivações (supra leva à hemodinâmica), SpO₂ de 92 a 98%, PAS ≥ 90 ou PAM ≥ 65, controle de temperatura e UTI.'
    },
    // ---------------- NOVOS: AZUL / VERDE ----------------
    {
      id: 'odontalgia', via: 'porta', cor: 'azul', sexo: 'M', idade: [20, 45], facil: true,
      fala: 'Doutor, esse dente tá me matando desde ontem. Dói mais de noite e quando bebo coisa gelada.',
      hda: 'Dor latejante no primeiro molar inferior direito há 2 dias, pior à noite e com frio ou calor, persistindo depois do estímulo. Sem febre, sem inchaço no rosto, sem dificuldade para engolir ou abrir a boca. Sabe que tem cárie nesse dente há meses.',
      ant: 'Hígido.', uso: 'Ibuprofeno em casa, com alívio parcial.', alergia: 'Nega.',
      sv: { pa: '128x80', fc: 82, fr: 16, sat: 99, t: 36.6 },
      ef: {
        cp: 'Cárie extensa no primeiro molar inferior direito, dor à percussão vertical. Sem edema facial, sem flutuação, sem trismo. Assoalho da boca livre. Sem linfonodomegalia.'
      },
      ex: {},
      dx: 'Pulpite aguda (dor de origem dentária), sem abscesso',
      ddx: ['Abscesso dentário com celulite facial', 'Angina de Ludwig', 'Sinusite maxilar', 'Neuralgia do trigêmeo', 'Disfunção temporomandibular'],
      req: [['dipirona', 'paracetamol', 'cetoprofeno', 'ibuprofeno', 'diclofenaco']], bom: ['cetoprofeno', 'ibuprofeno', 'dipirona'],
      ruim: {
        amoxicilina: [-6, 'pulpite sem abscesso, febre ou celulite não melhora com antibiótico: o tratamento é odontológico.'],
        amoxclav: [-6, 'antibiótico sem sinais de infecção disseminada não trata a dor de origem pulpar.'],
        morfina: [-5, 'opioide não é necessário para dor dentária que cede com analgesia simples.']
      },
      essEx: [], uteis: [],
      destino: { alta: 20, obs: -5, transf: -15 },
      perola: 'A dor da pulpite vem da polpa inflamada e só se resolve com tratamento odontológico (pulpotomia, canal ou extração). Na UPA: analgesia (AINE, com ou sem dipirona) e encaminhamento ao dentista da UBS ou ao Centro de Especialidades Odontológicas. Antibiótico só se houver abscesso com celulite, febre, trismo ou disseminação. Edema no assoalho da boca com dificuldade para engolir sugere angina de Ludwig: emergência de via aérea.'
    },
    {
      id: 'faringite', via: 'porta', cor: 'verde', sexo: 'F', idade: [18, 35], facil: true,
      fala: 'Minha garganta tá doendo muito pra engolir e tô com febre desde ontem.',
      hda: 'Dor de garganta intensa há 2 dias, febre de até 38,7 °C e dor para engolir. Sem tosse e sem coriza. Consegue engolir líquidos e a própria saliva. Voz normal.',
      ant: 'Hígida.', uso: 'Paracetamol.', alergia: 'Nega alergia a penicilina.',
      sv: { pa: '112x72', fc: 102, fr: 16, sat: 99, t: 38.6 },
      ef: {
        geral: 'Regular estado geral, febril, hidratada.',
        cp: 'Amígdalas hiperemiadas e aumentadas, com exsudato branco bilateral e petéquias em palato. Linfonodos cervicais anteriores aumentados e dolorosos. Úvula centrada, sem abaulamento periamigdaliano. Sem rigidez de nuca.'
      },
      ex: {},
      dx: 'Faringoamigdalite estreptocócica (Centor 4)',
      ddx: ['Resfriado comum (IVAS viral)', 'Mononucleose infecciosa', 'Abscesso periamigdaliano', 'Difteria', 'Gonorreia faríngea'],
      req: [['benzetacil', 'amoxicilina']], bom: ['dipirona', 'paracetamol'],
      ruim: {
        ceftriaxona: [-6, 'antibiótico de amplo espectro EV sem necessidade: penicilina resolve.'],
        ciprofloxacino: [-6, 'quinolona não é indicada na faringite estreptocócica.'],
        corticoide: [-3, 'corticoide não é rotina na faringite.']
      },
      essEx: [], uteis: [],
      destino: { alta: 20, obs: -5, transf: -15 },
      perola: 'Critérios de Centor: febre acima de 38 °C, ausência de tosse, linfonodo cervical anterior doloroso e exsudato amigdaliano (na versão de McIsaac, idade de 3 a 14 anos soma um ponto e acima de 45 subtrai). Pontuação alta sugere estreptococo: penicilina G benzatina IM em dose única ou amoxicilina por 10 dias, que aliviam os sintomas e previnem a febre reumática. Trismo, voz abafada e desvio da úvula sugerem abscesso periamigdaliano.'
    },
    {
      id: 'cistite', via: 'porta', cor: 'verde', sexo: 'F', idade: [20, 45], facil: true,
      fala: 'Tô com uma ardência horrível pra fazer xixi e vontade de ir ao banheiro toda hora.',
      hda: 'Ardência para urinar, urgência e aumento da frequência urinária há 2 dias, com dor leve no "pé da barriga". Sem febre, sem dor nas costas e sem corrimento. Usa DIU de cobre e a menstruação está em dia. Teve um episódio igual há 1 ano.',
      ant: 'Hígida.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '118x74', fc: 80, fr: 16, sat: 99, t: 36.8 },
      ef: {
        abd: 'Dor leve à palpação do hipogástrio. Punho-percussão lombar (Giordano) negativa bilateralmente.'
      },
      ex: {
        eas: 'Leucócitos 40/campo · Nitrito positivo · Bactérias ++ · Hemácias 8/campo'
      },
      dx: 'Cistite aguda não complicada',
      ddx: ['Pielonefrite aguda', 'Uretrite por IST', 'Vulvovaginite', 'Cólica nefrética', 'Bexiga hiperativa'],
      req: [['fosfomicina', 'nitrofurantoina']], bom: [],
      ruim: {
        ciprofloxacino: [-5, 'quinolona deve ser poupada na cistite simples (efeitos adversos e resistência).'],
        ceftriaxona: [-8, 'antibiótico parenteral sem indicação na cistite.'],
        amoxicilina: [-5, 'amoxicilina tem alta resistência entre os uropatógenos.']
      },
      essEx: [], uteis: ['eas'],
      destino: { alta: 20, obs: -5, transf: -15 },
      perola: 'Cistite em mulher não grávida, sem febre e sem dor lombar, dispensa exames: o diagnóstico é clínico. Primeira linha: fosfomicina 3 g em dose única ou nitrofurantoína por 5 dias. Quinolonas ficam para infecções mais graves. Febre, calafrios ou Giordano positivo sugerem pielonefrite. Em gestantes, homens e recorrências, peça urocultura.'
    },
    {
      id: 'entorse', via: 'porta', cor: 'verde', sexo: 'M', idade: [18, 40], facil: true,
      fala: 'Torci o pé descendo do ônibus. Ouvi um estalo e não consigo pisar direito.',
      hda: 'Entorse em inversão do tornozelo esquerdo há 2 h. Dor e inchaço na face lateral. Não consegue dar quatro passos apoiando o pé. Nega outros traumas.',
      ant: 'Hígido.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '120x78', fc: 88, fr: 16, sat: 99, t: 36.5 },
      ef: {
        pele: 'Edema e equimose na face lateral do tornozelo esquerdo. Dor à palpação da borda posterior do maléolo lateral. Base do 5º metatarso, navicular e maléolo medial indolores. Pulsos pediosos presentes, sensibilidade preservada.'
      },
      ex: {
        rx_ext: 'Tornozelo esquerdo (frente, perfil e mortise): sem fraturas. Maléolos medial, lateral e posterior íntegros. Encaixe (mortise) congruente, com espaço articular uniforme e sem alargamento da sindesmose.'
      },
      dx: 'Entorse de tornozelo, sem fratura',
      ddx: ['Fratura de maléolo lateral', 'Fratura da base do 5º metatarso', 'Lesão da sindesmose', 'Ruptura do tendão de Aquiles', 'Gota aguda'],
      req: [['dipirona', 'paracetamol', 'cetoprofeno', 'ibuprofeno', 'diclofenaco']], bom: ['tala', 'cetoprofeno', 'ibuprofeno'],
      ruim: {
        morfina: [-4, 'opioide não é necessário numa entorse que cede com analgesia simples.']
      },
      essEx: ['rx_ext'], uteis: [],
      destino: { alta: 20, obs: -5, transf: -12 },
      perola: 'Regras de Ottawa: faça RX do tornozelo se houver dor maleolar com dor à palpação da borda posterior ou da ponta de um dos maléolos, ou incapacidade de dar quatro passos (logo após o trauma e na sala de atendimento). Sem esses achados, o RX é dispensável. Entorse: analgesia, gelo, elevação, compressão e proteção (órtese ou tala por poucos dias), com volta precoce à carga conforme a dor.'
    },
    {
      id: 'urticaria', via: 'porta', cor: 'verde', sexo: 'M', idade: [18, 45], facil: true,
      fala: 'Apareceram umas placas vermelhas que coçam muito no corpo todo, depois que tomei um remédio pra dor.',
      hda: 'Há 3 h, placas avermelhadas, elevadas e migratórias que coçam muito, no tronco e nos braços, cerca de 1 h depois de tomar ibuprofeno para dor de dente. Nega falta de ar, rouquidão, inchaço de lábios ou língua, tontura, vômitos ou dor abdominal.',
      ant: 'Hígido.', uso: 'Ibuprofeno (um comprimido hoje).', alergia: 'Nenhuma conhecida até hoje.',
      sv: { pa: '124x80', fc: 86, fr: 16, sat: 99, t: 36.7 },
      ef: {
        geral: 'Bom estado geral, coçando-se, sem desconforto respiratório.',
        cp: 'Orofaringe sem edema, voz normal.',
        resp: 'Murmúrio vesicular presente, sem sibilos e sem estridor.',
        pele: 'Urticas eritematosas e edematosas de tamanhos variados em tronco e membros superiores. Sem angioedema de lábios, língua ou pálpebras.'
      },
      ex: {},
      dx: 'Urticária aguda (provável reação ao ibuprofeno), sem anafilaxia',
      ddx: ['Anafilaxia', 'Angioedema hereditário', 'Eritema multiforme', 'Síndrome de Stevens-Johnson', 'Picada de inseto'],
      req: [['loratadina', 'dexclorfeniramina', 'antihist']], bom: ['loratadina', 'corticoide'],
      ruim: {
        adrenalina: [-8, 'sem acometimento respiratório, cardiovascular ou gastrointestinal não é anafilaxia: adrenalina não está indicada.'],
        cetoprofeno: [-10, 'outro AINE pode repetir ou piorar a reação.']
      },
      essEx: [], uteis: [],
      destino: { alta: 20, obs: 6, transf: -15 },
      perola: 'Urticária só de pele, sem sinais de anafilaxia: anti-histamínico H1 de segunda geração (loratadina, cetirizina, fexofenadina), que seda menos que a prometazina. Corticoide oral por poucos dias ajuda nos casos extensos. Suspenda o gatilho provável (o AINE) e oriente sinais de alarme: falta de ar, rouquidão, inchaço de língua, tontura ou vômitos pedem retorno imediato.'
    },
    {
      id: 'escorpiao', via: 'porta', cor: 'verde', sexo: 'M', idade: [25, 55],
      fala: 'Um escorpião amarelo me picou no dedo quando fui calçar a bota. Tá doendo demais e formigando.',
      hda: 'Picada no indicador esquerdo há 40 min. Dor local intensa, em queimação, com formigamento que sobe para a mão. Trouxe o escorpião num pote: amarelo, com serrilha na cauda. Nega vômitos, sudorese, salivação ou falta de ar.',
      ant: 'Hígido.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '138x86', fc: 96, fr: 18, sat: 99, t: 36.6 },
      ef: {
        geral: 'Bom estado geral, com muita dor no dedo, sem sudorese e sem palidez.',
        cv: 'Ritmo regular, sem arritmias.',
        pele: 'Ponto de picada no indicador esquerdo, com eritema discreto, dor intensa à palpação e parestesia local. Sem edema importante.'
      },
      ex: {},
      dx: 'Escorpionismo leve (escorpião-amarelo)',
      ddx: ['Escorpionismo moderado', 'Acidente por aranha-marrom', 'Acidente por aranha-armadeira', 'Celulite de mão', 'Picada de abelha'],
      req: [['lidocaina', 'dipirona']], bom: ['lidocaina', 'dipirona'],
      ruim: {
        corticoide: [-3, 'corticoide não tem papel no escorpionismo.'],
        antihist: [-3, 'a reação não é alérgica: anti-histamínico não ajuda.']
      },
      essEx: [], uteis: [],
      destino: { obs: 20, alta: 10, transf: -15 },
      pos: { ef: { pele: 'Após o bloqueio anestésico: dor bem controlada, parestesia leve.' } },
      perola: 'No Brasil, o escorpião-amarelo (Tityus serrulatus) é o mais perigoso. Casos leves, só com dor e parestesia locais, são tratados com analgesia, de preferência infiltração ou bloqueio com lidocaína sem vasoconstritor, e compressa morna. Observe por 4 a 6 horas, sobretudo crianças: vômitos, sudorese, salivação, agitação, taquicardia ou hipertensão indicam envenenamento moderado ou grave, que pede soro antiescorpiônico e monitorização.'
    },
    {
      id: 'celulite', via: 'porta', cor: 'verde', sexo: 'F', idade: [40, 65], facil: true,
      fala: 'Minha perna tá vermelha, quente e doendo. Começou com uma feridinha entre os dedos do pé.',
      hda: 'Há 3 dias, vermelhidão, calor e dor na perna direita, que começou perto de uma frieira entre os dedos e foi subindo. Febre baixa ontem. Sem bolhas, sem áreas escuras e sem pus.',
      ant: 'Hipertensa.', uso: 'Losartana.', alergia: 'Nega.',
      sv: { pa: '132x82', fc: 90, fr: 16, sat: 98, t: 37.6 },
      ef: {
        geral: 'Bom estado geral, lúcida, sem toxemia.',
        pele: 'Eritema mal delimitado, quente, edemaciado e doloroso no terço inferior da perna direita, sem flutuação, bolhas, necrose ou crepitação. Intertrigo com fissura entre o 4º e o 5º dedos. Pulsos presentes.'
      },
      ex: {
        hemo: 'Hb 13,1 g/dL · Leucócitos 11.800/mm³ · Plaquetas 250.000/mm³'
      },
      dx: 'Celulite não purulenta de membro inferior (porta de entrada: intertrigo)',
      ddx: ['Trombose venosa profunda', 'Erisipela bolhosa', 'Fasciite necrosante', 'Dermatite de estase', 'Gota aguda'],
      req: [['cefalexina', 'amoxclav', 'amoxicilina']], bom: ['dipirona', 'paracetamol'],
      ruim: {
        ciprofloxacino: [-5, 'quinolona cobre mal o estreptococo, principal agente da celulite.'],
        ceftriaxona: [-3, 'sem toxemia, o tratamento oral é suficiente.'],
        corticoide: [-3, 'corticoide não é rotina na celulite.']
      },
      essEx: [], uteis: ['hemo', 'doppler'],
      destino: { alta: 20, obs: 6, transf: -8 },
      perola: 'Celulite não purulenta é estreptocócica na maioria das vezes: cefalexina (ou amoxicilina, com ou sem clavulanato) por 5 a 7 dias, elevação do membro, demarcação da borda do eritema e tratamento da porta de entrada (micose entre os dedos). Dor desproporcional, bolhas hemorrágicas, necrose, crepitação ou toxemia sugerem fasciite necrosante, uma emergência cirúrgica.'
    },
    // ---------------- NOVOS: AMARELO ----------------
    {
      id: 'fratura', via: 'porta', cor: 'amarelo', sexo: 'F', idade: [62, 82],
      fala: 'Escorreguei no banheiro e caí com a mão no chão. O punho ficou torto e dói muito.',
      hda: 'Queda da própria altura há 1 h, apoiando-se na mão direita estendida. Dor intensa e deformidade no punho direito. Nega batida na cabeça, desmaio antes da queda ou outras dores.',
      ant: 'Hipertensa, osteopenia.', uso: 'Losartana.', alergia: 'Nega.',
      sv: { pa: '148x86', fc: 92, fr: 16, sat: 97, t: 36.4 },
      ef: {
        geral: 'Lúcida e orientada, com dor, segurando o braço.',
        neuro: 'Glasgow 15, sem déficits focais.',
        pele: 'Deformidade em "dorso de garfo" no punho direito, com edema e dor à palpação do rádio distal. Pele íntegra. Pulso radial presente, enchimento capilar normal e sensibilidade preservada nos dedos.'
      },
      ex: {
        rx_ext: 'Punho direito: fratura transversa extra-articular do rádio distal, com impacção, angulação e desvio dorsais do fragmento distal (deformidade em dorso de garfo) e encurtamento do rádio: fratura de Colles. Estiloide ulnar íntegro.'
      },
      dx: 'Fratura de rádio distal (Colles) desviada, fechada',
      ddx: ['Entorse de punho', 'Fratura de escafoide', 'Luxação do semilunar', 'Fratura de Smith', 'Contusão de partes moles'],
      req: [['dipirona', 'morfina', 'paracetamol'], 'tala'], bom: ['morfina', 'dipirona'],
      ruim: {},
      essEx: ['rx_ext'], uteis: [],
      destino: { transf: 20, alta: 8, obs: -5 },
      perola: 'Queda sobre a mão estendida em idosa sugere fratura do rádio distal; o desvio dorsal caracteriza a fratura de Colles. Examine e registre pulso, perfusão e sensibilidade (nervo mediano) antes e depois da imobilização. Na UPA: analgesia, tala gessada provisória, elevação do membro e encaminhamento ao ortopedista (pela regulação quando há desvio que pode exigir redução ou cirurgia). Fratura por queda da própria altura após os 50 anos sugere osteoporose.'
    },
    {
      id: 'colecistite', via: 'porta', cor: 'amarelo', sexo: 'F', idade: [38, 60],
      fala: 'Comecei com uma dor forte do lado direito da barriga depois do almoço e agora tô com febre.',
      hda: 'Dor em hipocôndrio direito há 18 h, contínua, iniciada depois de uma feijoada, irradiada para a escápula direita, com náuseas e vômitos. Febre de 38,3 °C desde a manhã. Já teve cólicas parecidas que passavam em poucas horas. Nega olhos amarelos, urina escura ou fezes claras.',
      ant: 'Obesidade. Pedras na vesícula conhecidas, aguardando cirurgia eletiva.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '132x84', fc: 104, fr: 18, sat: 98, t: 38.2 },
      ef: {
        geral: 'Regular estado geral, febril, anictérica.',
        abd: 'Dor à palpação do hipocôndrio direito, com parada da inspiração profunda à palpação (sinal de Murphy positivo). Defesa localizada, sem peritonite difusa.'
      },
      ex: {
        usg_abd: 'Vesícula distendida, com parede espessada (6 mm) e edemaciada, cálculo de 2 cm impactado no infundíbulo, líquido perivesicular e Murphy ultrassonográfico positivo. Vias biliares sem dilatação.',
        hemo: 'Hb 13,8 g/dL · Leucócitos 15.400/mm³ com 5% de bastões · Plaquetas 280.000/mm³',
        hepat: 'TGO 38 U/L · TGP 42 U/L · Bilirrubina total 1,0 mg/dL · FA 110 U/L · GGT 70 U/L',
        tc_abd: 'Vesícula distendida, com parede espessada, densificação da gordura adjacente e cálculo no infundíbulo. Sem perfuração.'
      },
      dx: 'Colecistite aguda calculosa',
      ddx: ['Cólica biliar simples', 'Colangite aguda', 'Pancreatite aguda biliar', 'Hepatite aguda', 'Pielonefrite à direita'],
      req: ['jejum', ['dipirona', 'morfina', 'cetoprofeno', 'diclofenaco'], 'ceftriaxona'], bom: ['metronidazol', 'sf', 'ondansetrona'],
      ruim: {
        amoxicilina: [-5, 'antibiótico oral com alta não resolve colecistite: ela precisa de cirurgia.']
      },
      essEx: ['usg_abd'], uteis: ['hemo', 'hepat', 'lipase', 'bioq', 'tc_abd', 'eas', 'bhcg', 'pocus'],
      destino: { transf: 20, obs: -2, alta: -25 },
      perola: 'Dor em hipocôndrio direito por mais de 6 horas, febre e sinal de Murphy sugerem colecistite aguda. O ultrassom é o exame de escolha: parede espessada, cálculo impactado, líquido perivesicular e Murphy ultrassonográfico. Conduta: dieta zero, hidratação, analgesia (AINE, dipirona ou opioide), antibiótico e avaliação cirúrgica para colecistectomia precoce. Febre com icterícia e dor sugere colangite (tríade de Charcot), que é mais grave.'
    },
    {
      id: 'tvp', via: 'porta', cor: 'amarelo', sexo: 'M', idade: [45, 70],
      fala: 'Minha perna esquerda inchou e tá doendo na batata da perna. Voltei de uma viagem de ônibus faz três dias.',
      hda: 'Dor e inchaço progressivos na panturrilha esquerda há 3 dias, depois de uma viagem de 30 h de ônibus. Nega trauma. Nega falta de ar, dor no peito, tosse com sangue ou desmaio.',
      ant: 'Obesidade. Ex-tabagista.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '136x84', fc: 88, fr: 16, sat: 98, t: 37.1 },
      ef: {
        cv: 'Ritmo regular, sem sopros.',
        resp: 'Murmúrio vesicular presente, sem ruídos adventícios.',
        pele: 'Edema de toda a perna esquerda até a raiz da coxa (panturrilha 4 cm mais grossa que a direita), com cacifo, empastamento e dor à palpação do trajeto venoso profundo. Sem eritema quente localizado. Pulsos presentes.'
      },
      ex: {
        doppler: 'Trombose venosa profunda aguda nas veias femoral comum, femoral e poplítea esquerdas: veias distendidas e não compressíveis, com trombo hipoecoico e sem fluxo ao Doppler colorido.',
        ddimero: 'D-dímero 3.200 ng/mL (VR < 500).',
        hemo: 'Hb 14,4 g/dL · Leucócitos 8.200/mm³ · Plaquetas 230.000/mm³'
      },
      dx: 'Trombose venosa profunda proximal (femoropoplítea)',
      ddx: ['Celulite', 'Cisto de Baker roto', 'Ruptura muscular da panturrilha', 'Insuficiência venosa crônica', 'Linfedema'],
      req: ['enoxaparina'], bom: ['dipirona', 'paracetamol'],
      ruim: {
        cetoprofeno: [-4, 'AINE junto com anticoagulação aumenta o risco de sangramento.'],
        aas: [-4, 'AAS não trata trombose venosa profunda.'],
        cefalexina: [-4, 'não é celulite: antibiótico sem indicação.'],
        ceftriaxona: [-5, 'não há infecção: antibiótico sem indicação.']
      },
      essEx: ['doppler'], uteis: ['ddimero', 'hemo', 'bioq', 'coag', 'pocus'],
      destino: { alta: 20, transf: 16, obs: 8 },
      perola: 'Probabilidade clínica alta (Wells: edema de toda a perna, panturrilha mais de 3 cm mais grossa, edema com cacifo e dor no trajeto venoso profundo; viagem longa é fator de risco, mas não pontua no escore) vai direto para o Doppler; o D-dímero serve para excluir quando a probabilidade é baixa. TVP proximal: anticoagulação plena imediata (enoxaparina 1 mg/kg de 12/12 h, depois anticoagulante oral) por no mínimo 3 meses. Paciente estável, sem sinais de TEP, sem alto risco de sangramento e com acesso ao remédio e ao seguimento pode tratar em casa. Falta de ar ou dor torácica súbitas sugerem TEP.'
    },
    {
      id: 'pancreatite', via: 'porta', cor: 'amarelo', sexo: 'M', idade: [35, 55],
      fala: 'Tô com uma dor muito forte no estômago que vai pras costas, igual uma faixa. Não paro de vomitar.',
      hda: 'Dor epigástrica intensa há 10 h, contínua, irradiada para as costas em faixa, com vômitos repetidos, depois de um fim de semana bebendo muito. Melhora um pouco sentado e inclinado para a frente.',
      ant: 'Etilista (cerca de 10 latas de cerveja por dia).', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '134x86', fc: 108, fr: 20, sat: 96, t: 37.6 },
      ef: {
        geral: 'Regular estado geral, desidratado +/4+, anictérico.',
        abd: 'Distendido, doloroso em epigástrio e mesogástrio, com defesa voluntária e ruídos hidroaéreos diminuídos. Sem equimoses em flancos ou periumbilicais.'
      },
      ex: {
        lipase: 'Amilase 980 U/L · Lipase 2.640 U/L (mais de 3 vezes o limite superior).',
        hemo: 'Hb 15,6 g/dL · Ht 46% · Leucócitos 13.900/mm³ · Plaquetas 210.000/mm³',
        bioq: 'Ureia 36 mg/dL · Creatinina 1,0 mg/dL · Na 137 · K 3,8 · Cálcio 8,9 mg/dL',
        hepat: 'TGO 88 U/L · TGP 52 U/L · Bilirrubina total 1,1 mg/dL · FA 96 U/L · GGT 310 U/L',
        usg_abd: 'Pâncreas aumentado e hipoecoico, com pequena quantidade de líquido peripancreático. Vesícula sem cálculos, vias biliares sem dilatação. Esteatose hepática.',
        tc_abd: 'Pâncreas edemaciado, com densificação da gordura peripancreática e sem necrose (a TC precoce subestima a gravidade).'
      },
      dx: 'Pancreatite aguda alcoólica',
      ddx: ['Úlcera péptica perfurada', 'Colecistite aguda', 'IAM de parede inferior', 'Dissecção de aorta', 'Isquemia mesentérica'],
      req: [['ringer', 'sf'], ['morfina', 'dipirona']], bom: ['ringer', 'ondansetrona', 'mov'],
      ruim: {
        ceftriaxona: [-6, 'antibiótico profilático não é indicado na pancreatite aguda sem infecção.'],
        metronidazol: [-4, 'antibiótico profilático não é indicado na pancreatite aguda.']
      },
      essEx: ['lipase'], uteis: ['hemo', 'bioq', 'hepat', 'usg_abd', 'tc_abd', 'ecg', 'gaso', 'lactato', 'hgt', 'trop'],
      destino: { transf: 20, obs: 0, alta: -25 },
      pos: { sv: { fc: 94 }, ef: { abd: 'Após hidratação e analgesia: dor menor, abdome ainda doloroso em epigástrio.' } },
      perola: 'O diagnóstico pede 2 de 3 critérios: dor típica (epigástrica, em faixa), amilase ou lipase acima de 3 vezes o normal e imagem compatível. Com quadro típico e lipase alta, a TC inicial é dispensável; o ultrassom procura cálculo biliar, a outra grande causa. Tratamento: cristaloide sem exagero (de preferência Ringer lactato), analgesia adequada (inclusive opioide), antiemético e dieta oral assim que tolerar. Antibiótico profilático não é indicado. Interne.'
    },
    {
      id: 'obstrucao', via: 'porta', cor: 'amarelo', sexo: 'F', idade: [65, 85], quem: 'Filha',
      fala: 'Minha mãe tá com a barriga inchada, vomitando e não faz cocô nem solta gases há dois dias.',
      hda: 'Distensão abdominal progressiva há 2 dias, com cólicas e vômitos que hoje ficaram escuros e com cheiro de fezes. Não evacua nem elimina gases desde então. Operou o útero há 20 anos.',
      ant: 'Histerectomia há 20 anos. Hipertensa.', uso: 'Hidroclorotiazida.', alergia: 'Nega.',
      sv: { pa: '108x66', fc: 112, fr: 20, sat: 96, t: 37.4 },
      ef: {
        geral: 'Regular estado geral, desidratada ++/4+.',
        abd: 'Muito distendido e timpânico, cicatriz infraumbilical, ruídos hidroaéreos aumentados com timbre metálico, dor difusa sem peritonite. Sem hérnias palpáveis. Toque retal: ampola vazia.'
      },
      ex: {
        rx_abd: 'Distensão de alças de intestino delgado, com níveis hidroaéreos em alturas diferentes (em escada) na incidência em pé. Pouco gás no cólon e no reto. Sem pneumoperitônio.',
        hemo: 'Hb 15,0 g/dL · Ht 45% · Leucócitos 12.600/mm³ · Plaquetas 300.000/mm³',
        bioq: 'Ureia 74 mg/dL · Creatinina 1,4 mg/dL · Na 133 · K 3,1',
        lactato: 'Lactato 1,8 mmol/L.',
        tc_abd: 'Obstrução de delgado com ponto de transição no íleo, sugestiva de brida. Sem sinais de sofrimento de alça.'
      },
      dx: 'Obstrução intestinal por brida (abdome agudo obstrutivo)',
      ddx: ['Íleo paralítico por hipocalemia', 'Volvo de sigmoide', 'Neoplasia de cólon', 'Hérnia encarcerada', 'Gastroenterite aguda'],
      req: ['jejum', 'sng', ['sf', 'ringer']], bom: ['ondansetrona', 'dipirona', 'potassio'],
      ruim: {
        sro: [-8, 'via oral é contraindicada na obstrução intestinal.']
      },
      essEx: ['rx_abd'], uteis: ['hemo', 'bioq', 'lactato', 'tc_abd', 'gaso', 'ecg', 'usg_abd'],
      destino: { transf: 20, obs: -5, alta: -30 },
      pos: { ef: { abd: 'Após a sonda: drenou 900 mL de conteúdo esverdeado, abdome menos tenso.' } },
      perola: 'Cólica, distensão, vômitos (que se tornam fecaloides) e parada de fezes e gases sugerem obstrução intestinal; em quem já operou o abdome, a brida é a causa mais comum. Na rotina de abdome agudo: alças distendidas com níveis hidroaéreos em escada. Conduta: dieta zero, sonda nasogástrica aberta, hidratação, correção de eletrólitos (o potássio costuma estar baixo) e cirurgião. Febre, dor contínua, peritonite ou lactato alto sugerem sofrimento de alça.'
    },
    // ---------------- NOVOS: LARANJA / VERMELHO pela porta ----------------
    {
      id: 'ectopica', via: 'porta', cor: 'vermelho', sexo: 'F', idade: [22, 35],
      fala: 'Minha menstruação tá atrasada e hoje comecei com uma dor forte no pé da barriga, do lado direito, e um sangramento. Tô tonta.',
      hda: 'Atraso menstrual de 7 semanas. Há 4 h, dor súbita na fossa ilíaca direita, com pequeno sangramento vaginal escuro. Há 1 h, tontura ao levantar e dor no ombro direito. Não fez teste de gravidez.',
      ant: 'Doença inflamatória pélvica tratada há 3 anos.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '96x60', fc: 116, fr: 20, sat: 98, t: 36.6 },
      ef: {
        geral: 'Pálida ++/4+, sudoreica, ansiosa.',
        cv: 'Taquicárdica, pulsos finos.',
        abd: 'Dor na fossa ilíaca direita e no hipogástrio, com descompressão brusca dolorosa. Sem massas palpáveis.',
        pele: 'Extremidades frias, enchimento capilar de 3 s.'
      },
      ex: {
        bhcg: 'Beta-hCG positivo: 3.800 mUI/mL.',
        usg_pelv: 'Útero sem saco gestacional. Massa anexial direita, separada do ovário, com anel tubário e “anel de fogo” ao Doppler colorido. Líquido livre com debris no fundo de saco e na goteira parietocólica direita.',
        pocus: 'FAST positivo: líquido livre no espaço hepatorrenal (Morison) e na pelve. Útero sem saco gestacional visível.',
        hemo: 'Hb 9,1 g/dL · Ht 27% · Leucócitos 11.000/mm³ · Plaquetas 220.000/mm³'
      },
      dx: 'Gravidez ectópica rota com hemoperitônio',
      ddx: ['Abortamento incompleto', 'Cisto de corpo lúteo roto', 'Torção de ovário', 'Apendicite aguda', 'Doença inflamatória pélvica'],
      req: ['mov', ['sf', 'ringer'], 'jejum'], bom: ['o2', 'dipirona'],
      ruim: {
        cetoprofeno: [-4, 'AINE numa paciente com sangramento ativo.'],
        enoxaparina: [-15, 'anticoagular uma hemorragia ativa é um erro grave.']
      },
      essEx: ['bhcg', ['usg_pelv', 'pocus']], uteis: ['hemo', 'coag', 'eas', 'bioq'],
      destino: { transf: 20, obs: -15, alta: -40 },
      pos: { sv: { pa: '104x66', fc: 104 }, ef: { geral: 'Após volume: um pouco menos taquicárdica, ainda pálida.' } },
      perola: 'Mulher em idade fértil com dor abdominal ou sangramento: beta-hCG sempre. Beta-hCG positivo com útero vazio ao ultrassom é gravidez ectópica até prova em contrário, e o FAST à beira-leito mostra hemoperitônio em minutos. Com instabilidade: dois acessos calibrosos, cristaloide com cautela até chegar o sangue, dieta zero e cirurgia imediata; na UPA, acione a regulação na hora. Dor no ombro indica irritação do diafragma pelo sangue.'
    },
    {
      id: 'tep', via: 'porta', cor: 'laranja', sexo: 'F', idade: [25, 40],
      fala: 'Do nada me deu uma falta de ar e uma dor do lado do peito que piora quando eu respiro. Meu coração tá disparado.',
      hda: 'Falta de ar súbita há 3 h, com dor torácica à direita que piora ao respirar e palpitação. Há 1 semana, dor na panturrilha direita. Usa anticoncepcional oral combinado e fuma. Nega febre ou tosse com catarro.',
      ant: 'Tabagista.', uso: 'Anticoncepcional oral combinado.', alergia: 'Nega.',
      sv: { pa: '112x74', fc: 118, fr: 26, sat: 90, t: 37.2 },
      ef: {
        geral: 'Ansiosa, taquipneica, corada.',
        cv: 'Taquicárdica, segunda bulha hiperfonética no foco pulmonar.',
        resp: 'Murmúrio vesicular presente bilateralmente, sem ruídos adventícios.',
        pele: 'Panturrilha direita edemaciada e dolorosa à palpação.'
      },
      ex: {
        ecg: 'Taquicardia sinusal, FC 116 bpm. Padrão S1Q3T3 e inversão de onda T de V1 a V3.',
        pocus: 'VD dilatado (VD/VE > 1), com sinal de McConnell e septo retificado. Veia cava inferior pletórica. À compressão, veia poplítea direita não compressível, com trombo.',
        ddimero: 'D-dímero 4.600 ng/mL (VR < 500).',
        gaso: 'pH 7,48 · pCO₂ 29 mmHg · pO₂ 58 mmHg · HCO₃ 22 mEq/L',
        rx: 'Sem consolidações e sem derrame. Área cardíaca normal.',
        trop: 'Troponina I ultrassensível: 62 ng/L (VR < 34).',
        doppler: 'TVP aguda nas veias poplítea e tibiais posteriores direitas.',
        angiotc: 'Falhas de enchimento nas artérias lobares inferiores e em ramos segmentares dos dois pulmões, compatíveis com tromboembolismo pulmonar agudo. Relação VD/VE de 1,2. Sem infarto pulmonar. Aorta normal.',
        bhcg: 'Beta-hCG negativo.'
      },
      dx: 'Tromboembolismo pulmonar agudo (risco intermediário-alto)',
      ddx: ['Pneumotórax espontâneo', 'Pneumonia adquirida na comunidade', 'Ataque de pânico', 'Pericardite aguda', 'Síndrome coronariana aguda'],
      req: ['o2', 'enoxaparina'], bom: ['mov', 'dipirona'],
      ruim: {
        diazepam: [-6, 'tratar como ansiedade sem afastar TEP é um erro perigoso.'],
        furosemida: [-8, 'diurético reduz a pré-carga do VD sobrecarregado e pode precipitar choque.'],
        amoxicilina: [-4, 'não há infecção: antibiótico sem indicação.']
      },
      essEx: ['ecg'], uteis: ['pocus', 'ddimero', 'gaso', 'rx', 'trop', 'doppler', 'angiotc', 'bhcg', 'hemo', 'bioq', 'coag'],
      destino: { transf: 20, obs: -10, alta: -35 },
      pos: { sv: { sat: 95, fr: 20, fc: 104 } },
      perola: 'Falta de ar súbita, dor pleurítica, taquicardia e hipoxemia com fator de risco (estrogênio, tabagismo, imobilização, TVP) pedem TEP na cabeça. Probabilidade alta dispensa o D-dímero e vai para a angiotomografia; sem ela à mão, o POCUS com VD dilatado e a TVP à compressão sustentam o diagnóstico. Com PA normal: anticoagulação já (enoxaparina 1 mg/kg de 12/12 h) e internação. Aqui há VD dilatado e troponina alta: risco intermediário-alto, que pede monitorização em leito de cuidado intensivo pelo risco de piorar; a trombólise fica para quem evolui com hipotensão (TEP de alto risco, ou maciço).'
    },
    {
      id: 'pneumotorax', via: 'porta', cor: 'laranja', sexo: 'M', idade: [18, 30],
      fala: 'Senti uma pontada forte no peito do lado direito e agora tô com falta de ar.',
      hda: 'Dor torácica súbita à direita há 5 h, em repouso, com falta de ar progressiva. Nega trauma. Fuma desde os 15 anos.',
      ant: 'Tabagista.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '124x78', fc: 112, fr: 26, sat: 91, t: 36.6 },
      ef: {
        geral: 'Alto e magro, dispneico, fala frases completas.',
        cv: 'Taquicárdico, sem turgência jugular, PA normal.',
        resp: 'Expansibilidade reduzida à direita, murmúrio vesicular abolido e hipertimpanismo à percussão no hemitórax direito. Traqueia centrada.'
      },
      ex: {
        rx: 'Pneumotórax volumoso à direita: pulmão direito colapsado junto ao hilo, sem trama vascular no restante do hemitórax. Mediastino centrado.',
        pocus: 'Sem deslizamento pleural e sem linhas B no hemitórax direito, com ponto pulmonar na linha axilar média. Lado esquerdo normal.',
        gaso: 'pH 7,46 · pCO₂ 32 mmHg · pO₂ 62 mmHg · HCO₃ 23 mEq/L'
      },
      dx: 'Pneumotórax espontâneo primário de grande volume',
      ddx: ['Tromboembolismo pulmonar', 'Pneumotórax hipertensivo', 'Pneumonia com derrame pleural', 'Crise de asma', 'Pericardite aguda'],
      req: ['o2', 'drenagem'], bom: ['dipirona', 'morfina', 'mov'],
      ruim: {
        vni: [-12, 'pressão positiva num pneumotórax não drenado pode torná-lo hipertensivo.'],
        salbutamol: [-4, 'não há broncoespasmo.']
      },
      essEx: [['rx', 'pocus']], uteis: ['gaso', 'ecg'],
      destino: { transf: 20, obs: 4, alta: -25 },
      pos: { sv: { sat: 97, fr: 18, fc: 92 }, ef: { resp: 'Após a drenagem: murmúrio vesicular presente bilateralmente, dreno oscilando.' } },
      perola: 'Jovem longilíneo e tabagista com dor torácica e falta de ar súbitas: pneumotórax espontâneo primário. Murmúrio abolido e hipertimpanismo do mesmo lado; o POCUS (sem deslizamento pleural, com ponto pulmonar) confirma à beira-leito. Grande e sintomático: aspiração por agulha ou dreno torácico (de preferência de pequeno calibre); pequeno e com poucos sintomas pode ser só observado. Traqueia desviada, hipotensão e turgência jugular indicam pneumotórax hipertensivo: descompressão imediata, sem esperar o RX.'
    },
    {
      id: 'tsv', via: 'porta', cor: 'laranja', sexo: 'F', idade: [22, 40],
      fala: 'Meu coração disparou de repente e não para. Tô sentindo ele batendo no pescoço.',
      hda: 'Palpitação regular de início súbito há 40 min, quando se abaixou. Já teve episódios curtos que passavam sozinhos. Tontura leve, sem dor no peito, sem desmaio e sem falta de ar importante.',
      ant: 'Hígida.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '108x70', fc: 186, fr: 20, sat: 98, t: 36.6 },
      ef: {
        geral: 'Ansiosa, corada, bem perfundida.',
        cv: 'Taquicardia regular de 186 bpm, pulsos cheios, sem sopros. Pulsação visível no pescoço.'
      },
      ex: {
        ecg: 'Taquicardia regular de QRS estreito, FC 186 bpm, sem ondas P visíveis (pseudo-r′ em V1). Compatível com taquicardia por reentrada nodal.',
        bioq: 'Ureia 26 mg/dL · Creatinina 0,7 mg/dL · Na 140 · K 4,0 · Mg 2,0'
      },
      dx: 'Taquicardia supraventricular paroxística (reentrada nodal)',
      ddx: ['Fibrilação atrial de alta resposta', 'Flutter atrial', 'Taquicardia sinusal', 'Taquicardia ventricular', 'Ataque de pânico'],
      req: ['mov', ['vagal', 'adenosina']], bom: ['vagal', 'adenosina'],
      ruim: {
        diazepam: [-5, 'tratar como ansiedade sem reverter a arritmia.'],
        atropina: [-10, 'atropina acelera ainda mais o coração.'],
        cardioversao: [-8, 'paciente estável: a cardioversão elétrica fica para quem tem hipotensão, dor torácica, rebaixamento ou choque.']
      },
      essEx: ['ecg'], uteis: ['bioq', 'hgt', 'trop', 'pocus'],
      destino: { alta: 20, obs: 12, transf: -10 },
      pos: { sv: { fc: 82, pa: '116x74' }, ef: { cv: 'Após a reversão: ritmo regular, 82 bpm.' } },
      perola: 'Taquicardia regular de QRS estreito com paciente estável: ECG de 12 derivações e, monitorizado, manobra vagal modificada (Valsalva sentado por 15 s, depois deitar e elevar as pernas), que reverte cerca de 4 em cada 10 casos. Sem sucesso: adenosina 6 mg EV em bolus rápido com flush (12 mg se necessário), avisando do mal-estar passageiro. Instabilidade (hipotensão, choque, dor torácica, rebaixamento) pede cardioversão elétrica sincronizada. Revertida, alta com encaminhamento ao cardiologista.'
    },
    {
      id: 'bavt', via: 'porta', cor: 'laranja', sexo: 'M', idade: [70, 88],
      fala: 'Desmaiei duas vezes hoje, do nada. Tô fraco e tonto.',
      hda: 'Dois episódios de perda súbita da consciência hoje, de poucos segundos, sem aviso e sem convulsão. Tontura e cansaço aos mínimos esforços há 3 dias. Nega dor no peito.',
      ant: 'Hipertenso, diabético.', uso: 'Losartana, metformina e atenolol.', alergia: 'Nega.',
      sv: { pa: '98x56', fc: 34, fr: 18, sat: 95, t: 36.2, hgt: 148 },
      ef: {
        geral: 'Pálido, sonolento mas orientado, lento para responder.',
        cv: 'Bradicardia regular de 34 bpm. Ondas "a em canhão" no pulso jugular. Enchimento capilar de 3 s.',
        neuro: 'Glasgow 14 (confuso), sem déficits focais.'
      },
      ex: {
        ecg: 'Bloqueio atrioventricular total: ondas P a 88 bpm sem relação com os QRS; escape ventricular de QRS largo a 34 bpm.',
        bioq: 'Ureia 52 mg/dL · Creatinina 1,3 mg/dL · Na 138 · K 4,8',
        trop: 'Troponina I ultrassensível: 18 ng/L (VR < 34). Negativa.'
      },
      dx: 'Bloqueio atrioventricular total sintomático',
      ddx: ['Bradicardia sinusal por betabloqueador', 'Hipercalemia', 'IAM de parede inferior', 'Síncope vasovagal', 'Hipotireoidismo'],
      req: ['mov', 'marcapasso'], bom: ['atropina'],
      ruim: {
        adenosina: [-15, 'adenosina bloqueia o nó AV: contraindicada na bradicardia.'],
        diazepam: [-6, 'sedar um paciente hipoperfundido sem marca-passo.'],
        nifedipino: [-10, 'hipotensor num paciente já hipotenso e bradicárdico.']
      },
      essEx: ['ecg'], uteis: ['bioq', 'trop', 'hgt', 'hemo', 'gaso'],
      destino: { transf: 20, obs: -15, alta: -40 },
      pos: { sv: { fc: 70, pa: '124x70' }, ef: { cv: 'Com o marca-passo transcutâneo: captura elétrica e mecânica a 70 bpm, pulsos mais cheios.', neuro: 'Mais desperto, Glasgow 15.' } },
      perola: 'Bradicardia com instabilidade (hipotensão, síncope, confusão, choque, dor torácica): monitorize, faça ECG de 12 derivações e tente atropina 1 mg EV (a cada 3–5 min, até 3 mg), que costuma falhar no BAV total com QRS largo. Sem resposta: marca-passo transcutâneo com analgesia e sedação, ou infusão de adrenalina ou dopamina, até o marca-passo transvenoso. Procure causas reversíveis: hipercalemia, isquemia e drogas (betabloqueador, bloqueador de canal de cálcio, digoxina).'
    },
    {
      id: 'preeclampsia', via: 'porta', cor: 'laranja', sexo: 'F', idade: [20, 36],
      fala: 'Tô grávida de 34 semanas. Desde a tarde tenho uma dor de cabeça muito forte e tô vendo uns pontinhos brilhando.',
      hda: 'Primeira gestação, 34 semanas. Cefaleia frontal intensa há 6 h, pontos brilhantes na visão e dor na "boca do estômago". Inchaço no rosto e nas mãos há 1 semana. Bebê mexendo.',
      ant: 'Primigesta, pré-natal na UBS com PA normal até a última consulta, há 3 semanas.', uso: 'Sulfato ferroso e ácido fólico.', alergia: 'Nega.',
      sv: { pa: '172x114', fc: 96, fr: 18, sat: 98, t: 36.7 },
      ef: {
        geral: 'Lúcida, incomodada com a luz, edema de face e mãos.',
        abd: 'Útero gravídico com altura uterina de 32 cm, sem contrações. Dor à palpação do epigástrio e do hipocôndrio direito. Batimentos cardíacos fetais de 142 bpm.',
        neuro: 'Glasgow 15, reflexos patelares vivos, sem déficits focais e sem rigidez de nuca.'
      },
      ex: {
        eas: 'Proteínas +++ · sem leucocitúria · sem hematúria',
        hemo: 'Hb 12,1 g/dL · Leucócitos 9.800/mm³ · Plaquetas 168.000/mm³',
        hepat: 'TGO 46 U/L · TGP 38 U/L · Bilirrubina total 0,8 mg/dL · DHL 410 U/L',
        bioq: 'Ureia 30 mg/dL · Creatinina 0,9 mg/dL · Na 136 · K 4,2',
        usg_pelv: 'Gestação única tópica, feto vivo, cefálico, biometria compatível com 33 semanas, líquido amniótico normal, placenta sem sinais de descolamento.'
      },
      dx: 'Pré-eclâmpsia com sinais de gravidade (iminência de eclâmpsia)',
      ddx: ['Hipertensão gestacional sem gravidade', 'Enxaqueca', 'Trombose venosa cerebral', 'Esteatose hepática aguda da gestação', 'Hemorragia subaracnóidea'],
      req: ['magnesio', 'hidralazina'], bom: ['mov'],
      ruim: {
        antihip: [-10, 'captopril (IECA) é contraindicado na gestação.'],
        furosemida: [-8, 'diurético não trata a pré-eclâmpsia e piora a perfusão da placenta.'],
        diazepam: [-6, 'o sulfato de magnésio é superior ao diazepam para prevenir e tratar a eclâmpsia.'],
        nifedipino: [-3, 'na gestação o nifedipino é dado por via oral, nunca sublingual.']
      },
      essEx: [], uteis: ['eas', 'hemo', 'hepat', 'bioq', 'coag', 'usg_pelv', 'hgt'],
      destino: { transf: 20, obs: -15, alta: -40 },
      pos: { sv: { pa: '148x96' }, ef: { neuro: 'Após o sulfato de magnésio: cefaleia menor, sem escotomas, reflexos presentes.' } },
      perola: 'PA ≥ 140x90 depois de 20 semanas com proteinúria ou lesão de órgão-alvo é pré-eclâmpsia; PA ≥ 160x110, cefaleia, escotomas e dor epigástrica são sinais de gravidade (iminência de eclâmpsia). Conduta: sulfato de magnésio (ataque de 4 g EV, ou o esquema de Pritchard, e manutenção), anti-hipertensivo se PA ≥ 160x110 (hidralazina EV ou nifedipino oral), monitorização materno-fetal e transferência para maternidade de alto risco. Peça hemograma, função hepática, DHL e creatinina para afastar HELLP. Vigie reflexos, diurese e FR pela toxicidade do magnésio; o antídoto é o gluconato de cálcio.'
    },
    {
      id: 'hda', via: 'porta', cor: 'laranja', sexo: 'M', idade: [45, 65],
      fala: 'Vomitei sangue vivo duas vezes e as fezes tão pretas desde ontem. Tô muito fraco.',
      hda: 'Fezes pretas, pastosas e fétidas desde ontem. Hoje, dois vômitos com sangue vivo e coágulos. Tontura ao levantar. Toma diclofenaco por conta própria há 3 semanas por dor no joelho. Bebe socialmente.',
      ant: 'Hipertenso.', uso: 'Losartana; diclofenaco 50 mg de 8/8 h há 3 semanas.', alergia: 'Nega.',
      sv: { pa: '102x64 (em pé: 84x52)', fc: 114, fr: 20, sat: 97, t: 36.4 },
      ef: {
        geral: 'Pálido +++/4+, sudoreico, lúcido.',
        cv: 'Taquicárdico, pulsos finos.',
        abd: 'Flácido, dor leve no epigástrio, sem peritonite, sem ascite e sem circulação colateral. Toque retal: fezes enegrecidas (melena).',
        pele: 'Sem aranhas vasculares nem eritema palmar. Extremidades frias.'
      },
      ex: {
        hemo: 'Hb 7,4 g/dL · Ht 22% · Leucócitos 10.900/mm³ · Plaquetas 260.000/mm³',
        bioq: 'Ureia 98 mg/dL · Creatinina 1,1 mg/dL · Na 138 · K 4,3',
        lactato: 'Lactato 2,6 mmol/L.'
      },
      dx: 'Hemorragia digestiva alta não varicosa (provável úlcera péptica por AINE)',
      ddx: ['Hemorragia digestiva alta varicosa', 'Síndrome de Mallory-Weiss', 'Hemorragia digestiva baixa', 'Neoplasia gástrica', 'Epistaxe deglutida'],
      req: ['mov', ['sf', 'ringer'], 'omeprazol'], bom: ['jejum', 'ondansetrona'],
      ruim: {
        cetoprofeno: [-12, 'AINE numa úlcera que está sangrando.'],
        diclofenaco: [-12, 'o diclofenaco é a provável causa da úlcera: suspenda, não repita.'],
        tranexamico: [-3, 'na hemorragia digestiva, o ácido tranexâmico não reduziu a mortalidade (estudo HALT-IT) e aumentou a trombose venosa.'],
        aas: [-12, 'antiagregante num sangramento digestivo ativo.'],
        enoxaparina: [-15, 'anticoagular uma hemorragia ativa é um erro grave.']
      },
      essEx: ['hemo'], uteis: ['bioq', 'coag', 'hepat', 'lactato', 'ecg', 'gaso'],
      destino: { transf: 20, obs: -10, alta: -40 },
      pos: { sv: { pa: '112x70', fc: 100 } },
      perola: 'Hematêmese e melena com instabilidade: dois acessos calibrosos, cristaloide e transfusão com alvo de Hb de 7 g/dL (8 em coronariopatas), dieta zero, omeprazol 80 mg EV e endoscopia em até 24 h (antes se instável). O escore de Glasgow-Blatchford estima o risco; ureia alta com creatinina normal sugere sangue no tubo digestivo. Em cirróticos, pense em varizes: terlipressina e antibiótico. Ácido tranexâmico não tem benefício aqui (HALT-IT) e aumenta trombose. Suspenda AINE; o AAS da prevenção primária também, o da secundária volta assim que o sangramento estiver controlado. Sem endoscopia na UPA: regulação.'
    },
    {
      id: 'dpoc', via: 'porta', cor: 'laranja', sexo: 'M', idade: [60, 80],
      fala: 'Meu fôlego piorou muito desde ontem e o catarro ficou verde. A bombinha não tá resolvendo.',
      hda: 'Há 3 dias, piora da falta de ar, mais catarro e mudança da cor para esverdeado. Hoje cansa até para falar frases longas. Nega dor torácica ou febre alta.',
      ant: 'DPOC (ex-tabagista de 60 maços-ano), hipertenso.', uso: 'Tiotrópio e formoterol inalatórios, losartana.', alergia: 'Nega.',
      sv: { pa: '148x88', fc: 108, fr: 28, sat: 84, t: 37.6 },
      ef: {
        geral: 'Dispneico, usa musculatura acessória, expira com lábios semicerrados, sonolento entre as frases.',
        cv: 'Taquicárdico, bulhas abafadas, sem edema de membros inferiores.',
        resp: 'Tórax em tonel, murmúrio vesicular difusamente reduzido, sibilos e roncos difusos, expiração prolongada.'
      },
      ex: {
        gaso: 'pH 7,30 · pCO₂ 62 mmHg · pO₂ 50 mmHg · HCO₃ 30 mEq/L',
        rx: 'Hiperinsuflação pulmonar, sem consolidações e sem pneumotórax.',
        hemo: 'Hb 15,8 g/dL · Leucócitos 12.400/mm³ · Plaquetas 240.000/mm³',
        ecg: 'Taquicardia sinusal, sobrecarga atrial direita. Sem alterações isquêmicas.',
        pocus: 'Deslizamento pleural presente bilateralmente, linhas A, sem consolidações. VD de tamanho normal.'
      },
      dx: 'DPOC exacerbado com acidose respiratória',
      ddx: ['Pneumonia adquirida na comunidade', 'Insuficiência cardíaca descompensada', 'Tromboembolismo pulmonar', 'Pneumotórax espontâneo secundário', 'Crise de asma'],
      req: ['o2', ['salbutamol', 'ipratropio'], 'corticoide', 'vni'], bom: ['ipratropio', 'salbutamol', 'amoxclav', 'mov'],
      ruim: {
        diazepam: [-12, 'sedativo num paciente que retém CO₂ pode levar à parada respiratória.'],
        morfina: [-10, 'opioide deprime o drive respiratório na hipercapnia.'],
        furosemida: [-4, 'sem congestão, diurético não tem papel.']
      },
      essEx: ['gaso'], uteis: ['rx', 'hemo', 'ecg', 'pocus', 'bioq', 'trop'],
      destino: { transf: 20, obs: 6, alta: -30 },
      pos: { sv: { sat: 90, fr: 22, fc: 98 }, ef: { geral: 'Mais desperto.', resp: 'Após broncodilatador e VNI: menos esforço, sibilos esparsos.' } },
      perola: 'Exacerbação de DPOC: broncodilatador de curta ação (salbutamol com ou sem ipratrópio), corticoide sistêmico por 5 dias e antibiótico quando o escarro fica purulento ou quando há necessidade de ventilação. O₂ controlado com alvo de SpO₂ entre 88 e 92%: oxigênio em excesso piora a hipercapnia. Acidose respiratória (pH < 7,35 com pCO₂ > 45 mmHg) indica VNI, que reduz intubação e mortalidade. Evite sedativos.'
    },
    // ---------------- NOVOS: SAMU ----------------
    {
      id: 'trauma', via: 'samu', cor: 'vermelho', sexo: 'M', idade: [18, 35], resumo: 'motociclista após colisão, com dor abdominal e pressão caindo',
      ritmo: 'aesp', quem: 'Equipe do SAMU',
      fala: 'Motociclista, colisão com carro a uns 60 por hora. Com capacete, consciente, mas a pressão vem caindo. Dor do lado esquerdo da barriga.',
      hda: 'Colisão de moto com carro há 35 min. Arremessado ao solo, com capacete. Consciente o tempo todo. Dor no hipocôndrio esquerdo e no ombro esquerdo. Chega imobilizado em prancha, com colar cervical.',
      ant: 'Hígido.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '86x54', fc: 132, fr: 26, sat: 95, t: 35.9 },
      ef: {
        geral: 'Pálido, sudoreico, agitado, em prancha com colar cervical.',
        cv: 'Taquicárdico, pulsos radiais finos, enchimento capilar de 4 s. Pelve estável à compressão.',
        resp: 'Murmúrio vesicular presente e simétrico, sem enfisema subcutâneo, tórax estável.',
        abd: 'Escoriações no flanco esquerdo, dor e defesa no hipocôndrio esquerdo.',
        neuro: 'Glasgow 15, pupilas isocóricas, move os quatro membros.',
        pele: 'Extremidades frias. Escoriações nos membros.'
      },
      ex: {
        pocus: 'FAST positivo: líquido livre no espaço esplenorrenal e na pelve. Pericárdio sem derrame. Deslizamento pleural presente bilateralmente (sem pneumotórax).',
        rx: 'Sem pneumotórax ou hemotórax. Fraturas do 9º e do 10º arcos costais à esquerda.',
        hemo: 'Hb 10,2 g/dL · Ht 30% · Leucócitos 14.000/mm³ · Plaquetas 210.000/mm³',
        lactato: 'Lactato 4,8 mmol/L.',
        gaso: 'pH 7,28 · pCO₂ 32 mmHg · HCO₃ 16 mEq/L · BE −9',
        coag: 'TAP 78% · INR 1,2 · TTPa 34 s',
        tc_abd: 'Laceração esplênica profunda, do meio do parênquima até a cápsula, com hemoperitônio (líquido ao redor do fígado e do baço).'
      },
      dx: 'Trauma abdominal fechado com choque hemorrágico (lesão de baço)',
      ddx: ['Pneumotórax hipertensivo', 'Tamponamento cardíaco', 'Choque neurogênico', 'Fratura de pelve', 'Lesão renal isolada'],
      req: ['mov', 'o2', ['sf', 'ringer'], 'tranexamico'], bom: ['jejum'],
      ruim: {
        enoxaparina: [-15, 'anticoagular uma hemorragia ativa é um erro grave.'],
        noradrenalina: [-8, 'no choque hemorrágico o problema é volume e controle do sangramento, não vasopressor.'],
        cetoprofeno: [-6, 'AINE num paciente que está sangrando.']
      },
      essEx: ['pocus'], uteis: ['rx', 'hemo', 'lactato', 'gaso', 'coag', 'tc_abd', 'ecg', 'hgt', 'eas', 'rx_ext'],
      destino: { transf: 20, obs: -20, alta: -40 },
      pos: { sv: { pa: '96x60', fc: 118 }, ef: { geral: 'Após a reposição inicial: menos agitado, ainda taquicárdico.' } },
      perola: 'No trauma grave: X (hemorragia exsanguinante), A com proteção cervical, B, C, D e E. Choque no trauma é hemorrágico até prova em contrário, e o FAST à beira-leito acha sangue no abdome em minutos. Dois acessos calibrosos, cristaloide aquecido limitado (até 1 L) e sangue cedo, hipotensão permissiva (PAS em torno de 90 mmHg até o controle do sangramento), ácido tranexâmico em até 3 h e aquecimento. Instável com FAST positivo vai para a laparotomia, não para a TC: na UPA, regulação imediata para o centro de trauma.'
    },
    {
      id: 'tce', via: 'samu', cor: 'vermelho', sexo: 'M', idade: [20, 50], resumo: 'queda de laje com trauma de crânio, Glasgow 7 e vômitos',
      ritmo: 'aesp', quem: 'Equipe do SAMU',
      fala: 'Caiu da laje, uns quatro metros, bateu a cabeça no chão. Tava bebendo. Já vomitou duas vezes, ronca e não abre o olho.',
      hda: 'Queda de cerca de 4 m há 40 min, com trauma de crânio. Perdeu a consciência na hora e não recuperou. Dois vômitos no trajeto. Hálito etílico. Chega em prancha, com colar cervical e máscara com reservatório.',
      ant: 'Etilista, segundo o irmão.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '148x86', fc: 64, fr: 10, sat: 89, t: 36.1, hgt: 118 },
      ef: {
        geral: 'Grave, ruído respiratório de roncos (respiração ruidosa), vômito na face, em prancha com colar cervical.',
        cp: 'Hematoma subgaleal parietal direito volumoso. Sem otorragia. Resto de vômito na cavidade oral.',
        resp: 'Respiração lenta e irregular, murmúrio presente bilateralmente, roncos de transmissão.',
        neuro: 'Glasgow 7 (abertura ocular 1, resposta verbal 2, motora 4: retira à dor). Pupila direita 5 mm e pouco reativa, esquerda 3 mm e reativa.',
        pele: 'Escoriações em face e membros.'
      },
      ex: {
        tc_cranio: 'Hematoma extradural temporal direito, hiperdenso, em lente biconvexa, com efeito de massa sobre o ventrículo lateral direito.',
        gaso: 'pH 7,30 · pCO₂ 52 mmHg · pO₂ 58 mmHg · HCO₃ 25 mEq/L',
        hemo: 'Hb 13,8 g/dL · Leucócitos 13.200/mm³ · Plaquetas 240.000/mm³',
        coag: 'TAP 96% · INR 1,0 · TTPa 31 s',
        rx: 'Campos pulmonares limpos. Sem fraturas de arcos costais.'
      },
      dx: 'Traumatismo cranioencefálico grave com sinais de herniação (provável hematoma extradural)',
      ddx: ['Intoxicação alcoólica isolada', 'Hipoglicemia', 'AVC hemorrágico espontâneo', 'Crise convulsiva com pós-ictal', 'Trauma raquimedular'],
      req: ['mov', 'o2', 'iot'], bom: ['sf', 'tiamina', 'fentanil'],
      ruim: {
        diazepam: [-6, 'sedar sem proteger a via aérea num Glasgow 7 que vomita aumenta o risco de broncoaspiração e apneia.'],
        midazolam: [-4, 'sedação isolada, sem intubação, num paciente que não protege a via aérea.'],
        sg5: [-5, 'solução hipotônica piora o edema cerebral: no TCE use cristaloide isotônico.']
      },
      essEx: [['hgt', 'gaso']], uteis: ['tc_cranio', 'hemo', 'coag', 'rx', 'ecg', 'bioq', 'pocus', 'rx_ext'],
      destino: { transf: 20, obs: -20, alta: -40 },
      pos: { sv: { sat: 98, fr: 14, pa: '138x82' }, ef: { resp: 'Intubado, em ventilação mecânica, expansão simétrica.' } },
      perola: 'Glasgow 8 ou menos não protege a via aérea: intube. No TCE grave, o que mais mata depois do trauma inicial é hipóxia (SpO₂ < 90%) e hipotensão (PAS < 100–110 mmHg): evite as duas. Sequência rápida com estabilização manual do pescoço (o colar sai, alguém segura a cabeça). Etomidato ou cetamina mantêm a pressão; normoventilação (pCO₂ 35–40 mmHg); cabeceira a 30°. Anisocoria com Glasgow caindo sugere herniação: hiperventilação breve e osmoterapia (salina hipertônica ou manitol) como ponte para a neurocirurgia. Hemorragia extradural tem intervalo lúcido clássico, mas nem sempre.'
    },
    {
      id: 'intox', via: 'samu', cor: 'vermelho', sexo: 'M', idade: [18, 35], resumo: 'jovem que ingeriu chumbinho, babando e com falta de ar',
      ritmo: 'aesp', quem: 'Equipe do SAMU',
      fala: 'Ingeriu chumbinho há mais ou menos uma hora, depois de uma briga em casa. Muita secreção, pupila puntiforme e a saturação caindo.',
      hda: 'Ingestão intencional de "chumbinho" (raticida ilegal, em geral um carbamato ou organofosforado) há cerca de 1 h. Vômitos, diarreia, suor intenso, salivação, falta de ar e tremores musculares.',
      ant: 'Depressão, sem tratamento.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '92x58', fc: 46, fr: 30, sat: 86, t: 36.2 },
      ef: {
        geral: 'Sonolento (Glasgow 12), sudorese profusa, salivação, lacrimejamento, incontinência urinária.',
        cp: 'Pupilas puntiformes (miose), pouco reativas.',
        cv: 'Bradicardia regular.',
        resp: 'Broncorreia, estertores e sibilos difusos.',
        abd: 'Ruídos hidroaéreos aumentados.',
        neuro: 'Fasciculações em face e membros, fraqueza muscular.'
      },
      ex: {
        ecg: 'Bradicardia sinusal, 46 bpm, QTc de 490 ms.',
        gaso: 'pH 7,30 · pCO₂ 50 mmHg · pO₂ 54 mmHg · HCO₃ 24 mEq/L',
        bioq: 'Ureia 30 mg/dL · Creatinina 0,9 mg/dL · Na 140 · K 3,7'
      },
      dx: 'Intoxicação por inibidor da colinesterase (chumbinho): síndrome colinérgica',
      ddx: ['Intoxicação por opioide', 'Intoxicação por benzodiazepínico', 'Intoxicação por antidepressivo tricíclico', 'Crise de asma', 'AVC de tronco'],
      req: ['o2', 'atropina', 'mov'], bom: ['sf', 'iot', 'rocuronio'],
      ruim: {
        furosemida: [-8, 'a secreção pulmonar é colinérgica, não congestão: trata-se com atropina.'],
        vni: [-6, 'com broncorreia e rebaixamento, VNI não protege a via aérea.'],
        succinilcolina: [-12, 'a succinilcolina é degradada pela colinesterase, que o chumbinho inibe: o bloqueio pode durar horas. Use rocurônio.']
      },
      essEx: [], uteis: ['ecg', 'gaso', 'bioq', 'hgt', 'hemo', 'rx'],
      destino: { transf: 20, obs: -15, alta: -40 },
      pos: { sv: { fc: 96, sat: 93, fr: 22, pa: '108x66' }, ef: { resp: 'Após atropinização: secreções secando, menos sibilos.', cp: 'Pupilas ainda mióticas, menos salivação.' } },
      perola: 'Síndrome colinérgica (salivação, lacrimejamento, diarreia, broncorreia, broncoespasmo, bradicardia, miose e fasciculações): pense em organofosforado ou carbamato, como o chumbinho. A atropina é o antídoto dos efeitos muscarínicos: 1 a 2 mg EV, dobrando a dose a cada 5 min até secar a árvore brônquica (o alvo é a secreção, não a pupila). Oxigênio, via aérea (intubação se necessário, evitando succinilcolina) e descontaminação da pele. Tentativa de suicídio exige avaliação psiquiátrica. Disque-Intoxicação: 0800 722 6001.'
    },
    {
      id: 'hipercalemia', via: 'samu', cor: 'vermelho', sexo: 'M', idade: [50, 70], resumo: 'renal crônico que faltou à hemodiálise, muito fraco e com pulso lento',
      ritmo: 'aesp', quem: 'Esposa',
      fala: 'Ele faz hemodiálise e faltou às duas últimas sessões. Hoje amanheceu muito fraco, mal consegue levantar as pernas.',
      hda: 'Doença renal crônica em hemodiálise três vezes por semana; faltou às duas últimas sessões. Fraqueza progressiva nas pernas desde ontem, náuseas e palpitações. Comeu bastante banana e feijão no fim de semana. Quase não urina.',
      ant: 'Doença renal crônica dialítica por hipertensão e diabetes.', uso: 'Anlodipino, insulina NPH e eritropoetina.', alergia: 'Nega.',
      sv: { pa: '168x96', fc: 48, fr: 20, sat: 95, t: 36.3, hgt: 164 },
      ef: {
        geral: 'Prostrado, com edema de face e membros inferiores.',
        cv: 'Bradicardia de ritmo regular. Fístula arteriovenosa no braço esquerdo, com frêmito.',
        resp: 'Estertores discretos nas bases.',
        neuro: 'Fraqueza simétrica nos membros inferiores (força grau 3), reflexos diminuídos, sensibilidade preservada.'
      },
      ex: {
        ecg: 'Ondas T apiculadas e simétricas de V2 a V5, onda P achatada, QRS alargado (140 ms), FC 48 bpm.',
        bioq: 'Ureia 212 mg/dL · Creatinina 11,4 mg/dL · Na 134 · K 7,6 mEq/L',
        gaso: 'pH 7,24 · pCO₂ 30 mmHg · HCO₃ 13 mEq/L',
        hemo: 'Hb 9,4 g/dL · Leucócitos 7.200/mm³ · Plaquetas 190.000/mm³'
      },
      dx: 'Hipercalemia grave em paciente dialítico, com alterações no ECG',
      ddx: ['BAV total por doença do sistema de condução', 'Síndrome de Guillain-Barré', 'IAM com bradiarritmia', 'Intoxicação por betabloqueador', 'Hipocalemia'],
      req: ['mov', 'calcio', 'insulina', 'glicose'], bom: ['salbutamol'],
      ruim: {
        potassio: [-25, 'repor potássio num paciente com K de 7,6 é um erro potencialmente fatal.'],
        succinilcolina: [-20, 'succinilcolina eleva o potássio sérico em cerca de 0,5 mEq/L: contraindicada na hipercalemia. Se precisar intubar, use rocurônio.'],
        furosemida: [-3, 'paciente anúrico em diálise: diurético não vai eliminar potássio.']
      },
      essEx: ['ecg', 'bioq'], uteis: ['gaso', 'hemo', 'hgt', 'trop'],
      destino: { transf: 20, obs: -15, alta: -40 },
      pos: { sv: { fc: 72 }, ef: { cv: 'Após o cálcio e a insulina com glicose: QRS mais estreito, FC 72 bpm.' } },
      perola: 'Hipercalemia com alteração no ECG (T apiculada, P achatada, QRS largo) é emergência: 1) estabilizar a membrana com gluconato de cálcio 10% EV, que age em minutos e pode ser repetido; 2) deslocar o potássio para dentro das células com insulina regular 10 U + glicose 25 g e salbutamol inalatório; 3) retirar o potássio do corpo: diálise de urgência no paciente dialítico. Monitorize glicemia e ECG. Com ECG típico, não espere o resultado do potássio.'
    },
    {
      id: 'pnxhiper', via: 'samu', cor: 'vermelho', sexo: 'M', idade: [20, 45], resumo: 'ciclista atropelado, com falta de ar intensa e pressão caindo',
      ritmo: 'aesp', quem: 'Equipe do SAMU',
      fala: 'Ciclista atropelado por carro, bateu o lado esquerdo do peito no capô. A saturação foi caindo no caminho e agora a pressão também.',
      hda: 'Atropelamento há 25 min, com trauma no hemitórax esquerdo. Dor torácica e falta de ar progressivas. Chega em prancha, com colar cervical e máscara com reservatório a 15 L/min.',
      ant: 'Hígido.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '78x50', fc: 138, fr: 34, sat: 82, t: 36.2 },
      ef: {
        geral: 'Agitado, cianótico, com dispneia intensa; fala palavras soltas.',
        cv: 'Turgência jugular, pulsos finos, taquicárdico. Bulhas abafadas à esquerda.',
        resp: 'Hemitórax esquerdo hiperexpandido e pouco móvel, murmúrio vesicular abolido e hipertimpanismo à esquerda. Traqueia desviada para a direita. Enfisema subcutâneo na parede torácica esquerda.',
        abd: 'Flácido e indolor.',
        neuro: 'Glasgow 14 (confuso), pupilas isocóricas, move os quatro membros.',
        pele: 'Escoriações no hemitórax esquerdo. Extremidades frias.'
      },
      ex: {
        pocus: 'Sem deslizamento pleural e sem pulso pulmonar no hemitórax esquerdo (sinal do código de barras no modo M). Direita normal. Sem derrame pericárdico; veia cava inferior pletórica.',
        rx: 'Pneumotórax hipertensivo à esquerda: hemitórax esquerdo sem trama, pulmão colapsado junto ao mediastino, traqueia e mediastino desviados para a direita. Este RX não deveria esperar a descompressão.',
        gaso: 'pH 7,24 · pCO₂ 52 mmHg · pO₂ 54 mmHg · HCO₃ 21 mEq/L',
        hemo: 'Hb 13,1 g/dL · Ht 39% · Leucócitos 12.000/mm³ · Plaquetas 250.000/mm³',
        ecg: 'Taquicardia sinusal, FC 138 bpm, baixa voltagem.'
      },
      dx: 'Pneumotórax hipertensivo traumático à esquerda',
      ddx: ['Tamponamento cardíaco', 'Hemotórax maciço', 'Choque hemorrágico abdominal', 'Contusão pulmonar', 'Tórax instável'],
      req: ['o2', 'mov', 'descompressao', 'drenagem'], bom: ['sf', 'ringer', 'fentanil', 'morfina'],
      ruim: {
        vni: [-15, 'pressão positiva num pneumotórax hipertensivo não descomprimido piora o colapso circulatório.'],
        iot: [-8, 'intubar e ventilar com pressão positiva antes de descomprimir pode levar à parada.'],
        noradrenalina: [-8, 'o choque é obstrutivo: resolve com a descompressão, não com vasopressor.'],
        furosemida: [-10, 'a turgência jugular vem da obstrução ao retorno venoso, não de congestão.']
      },
      essEx: [], uteis: ['pocus', 'gaso', 'hemo', 'ecg', 'rx'],
      destino: { transf: 20, obs: -20, alta: -40 },
      pos: { sv: { pa: '112x70', fc: 104, fr: 22, sat: 95 }, ef: { geral: 'Mais calmo, fala frases completas.', cv: 'Após a descompressão: jugulares planas, pulsos cheios.', resp: 'Após a drenagem: murmúrio vesicular presente à esquerda, dreno oscilando e borbulhando.' } },
      perola: 'Pneumotórax hipertensivo é diagnóstico clínico: dispneia, hipotensão, turgência jugular, murmúrio abolido e hipertimpanismo, com desvio da traqueia como sinal tardio. Não espere o RX: descompressão imediata com cateter longo (no adulto, o ATLS indica, desde a 10ª edição, o 4º ou 5º espaço intercostal, entre as linhas axilares anterior e média; o 2º espaço na linha hemiclavicular continua aceito, sobretudo em crianças), seguida de drenagem torácica no triângulo de segurança: 5º espaço intercostal, entre as linhas axilares anterior e média, passando sobre a borda superior da costela de baixo.'
    }
  ];

  return { CORES, DESTINOS, EXAMES, NORMAL_EX, NORMAL_EF, SISTEMAS, MEDS, NOMES, CASOS, POS_PCR };
})();
