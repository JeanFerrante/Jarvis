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

  const EXAMES = [
    { id: 'hgt', n: 'Glicemia capilar (HGT)', t: 1 },
    { id: 'ecg', n: 'Eletrocardiograma', t: 6 },
    { id: 'rx', n: 'Raio-X de tórax', t: 25 },
    { id: 'hemo', n: 'Hemograma', t: 40 },
    { id: 'bioq', n: 'Ureia, creatinina e eletrólitos', t: 40 },
    { id: 'trop', n: 'Troponina', t: 50 },
    { id: 'gaso', n: 'Gasometria arterial', t: 10 },
    { id: 'lactato', n: 'Lactato', t: 15 },
    { id: 'eas', n: 'Urina tipo 1 (EAS)', t: 35 },
    { id: 'pl', n: 'Prova do laço', t: 6 },
    { id: 'bhcg', n: 'Beta-hCG', t: 30 },
    { id: 'hemoc', n: 'Hemoculturas (2 pares)', t: 5 },
    { id: 'tc', n: 'Tomografia', t: 0, indisp: true }
  ];

  const NORMAL_EX = {
    rx: 'Campos pulmonares limpos, seios costofrênicos livres, área cardíaca normal.',
    hemo: 'Hb 13,6 g/dL · Ht 40% · Leucócitos 7.400/mm³ sem desvio · Plaquetas 236.000/mm³',
    bioq: 'Ureia 28 mg/dL · Creatinina 0,8 mg/dL · Na 139 mEq/L · K 4,1 mEq/L',
    trop: 'Troponina I ultrassensível: 6 ng/L (VR < 34). Negativa.',
    gaso: 'pH 7,40 · pCO₂ 40 mmHg · pO₂ 92 mmHg · HCO₃ 24 mEq/L · BE 0',
    lactato: 'Lactato 1,1 mmol/L (normal).',
    eas: 'Densidade 1.020 · pH 6,0 · sem leucocitúria, hematúria, nitrito ou glicosúria.',
    pl: 'Prova do laço negativa.',
    bhcg: 'Beta-hCG negativo.',
    hemoc: 'Coletadas. Resultado em 48–72 h.',
    tc: 'Não disponível na UPA. Quando indicada, é feita no hospital de referência, via regulação.'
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
    { id: 'mov', n: 'Monitorização + acesso venoso', d: 'monitor multiparamétrico, acesso venoso calibroso', c: 'Suporte' },
    { id: 'o2', n: 'Oxigênio suplementar', d: 'cateter nasal ou máscara', c: 'Suporte' },
    { id: 'vni', n: 'Ventilação não invasiva', d: 'CPAP ou BiPAP', c: 'Suporte' },
    { id: 'sf', n: 'Soro fisiológico 0,9% EV', d: 'expansão volêmica ou hidratação venosa', c: 'Suporte' },
    { id: 'sro', n: 'Soro de reidratação oral', d: 'terapia de reidratação oral', c: 'Suporte' },
    { id: 'jejum', n: 'Dieta zero', d: 'jejum para possível cirurgia', c: 'Suporte' },
    { id: 'dipirona', n: 'Dipirona 1 g EV', d: 'analgésico e antitérmico', c: 'Analgesia e sintomáticos' },
    { id: 'paracetamol', n: 'Paracetamol 750 mg VO', d: 'analgésico e antitérmico', c: 'Analgesia e sintomáticos' },
    { id: 'cetoprofeno', n: 'Cetoprofeno 100 mg EV', d: 'anti-inflamatório não esteroidal', c: 'Analgesia e sintomáticos' },
    { id: 'morfina', n: 'Morfina 2–4 mg EV', d: 'opioide, titular conforme dor', c: 'Analgesia e sintomáticos' },
    { id: 'escopolamina', n: 'Escopolamina 20 mg EV', d: 'antiespasmódico', c: 'Analgesia e sintomáticos' },
    { id: 'ondansetrona', n: 'Ondansetrona 8 mg EV', d: 'antiemético', c: 'Analgesia e sintomáticos' },
    { id: 'aas', n: 'AAS 300 mg mastigado', d: 'antiagregante plaquetário', c: 'Cardiovascular' },
    { id: 'clopidogrel', n: 'Clopidogrel 300 mg VO', d: 'antiagregante, dose de ataque', c: 'Cardiovascular' },
    { id: 'enoxaparina', n: 'Enoxaparina 1 mg/kg SC', d: 'anticoagulante', c: 'Cardiovascular' },
    { id: 'nitrato', n: 'Dinitrato de isossorbida 5 mg SL', d: 'nitrato, vasodilatador', c: 'Cardiovascular' },
    { id: 'furosemida', n: 'Furosemida 40 mg EV', d: 'diurético de alça', c: 'Cardiovascular' },
    { id: 'antihip', n: 'Captopril 25 mg VO', d: 'anti-hipertensivo oral', c: 'Cardiovascular' },
    { id: 'nifedipino', n: 'Nifedipino 10 mg sublingual', d: 'bloqueador de canal de cálcio', c: 'Cardiovascular' },
    { id: 'noradrenalina', n: 'Noradrenalina em bomba de infusão', d: 'vasopressor', c: 'Cardiovascular' },
    { id: 'salbutamol', n: 'Salbutamol inalatório', d: 'β2-agonista: spray com espaçador ou nebulização', c: 'Respiratório e alergia' },
    { id: 'ipratropio', n: 'Brometo de ipratrópio inalatório', d: 'anticolinérgico', c: 'Respiratório e alergia' },
    { id: 'corticoide', n: 'Corticoide sistêmico', d: 'hidrocortisona EV ou prednisona VO', c: 'Respiratório e alergia' },
    { id: 'magnesio', n: 'Sulfato de magnésio 2 g EV', d: 'broncodilatador adjuvante', c: 'Respiratório e alergia' },
    { id: 'adrenalina', n: 'Adrenalina 0,5 mg IM', d: 'no vasto lateral da coxa', c: 'Respiratório e alergia' },
    { id: 'antihist', n: 'Prometazina 50 mg IM', d: 'anti-histamínico H1', c: 'Respiratório e alergia' },
    { id: 'ceftriaxona', n: 'Ceftriaxona 1–2 g EV', d: 'cefalosporina de 3ª geração', c: 'Anti-infecciosos' },
    { id: 'amoxicilina', n: 'Amoxicilina 500 mg 8/8 h VO', d: 'receita para 7 dias', c: 'Anti-infecciosos' },
    { id: 'ciprofloxacino', n: 'Ciprofloxacino 500 mg 12/12 h VO', d: 'receita para 7 dias', c: 'Anti-infecciosos' },
    { id: 'dt', n: 'Vacina dT', d: 'profilaxia antitetânica', c: 'Anti-infecciosos' },
    { id: 'insulina', n: 'Insulina regular EV', d: '0,1 U/kg/h em bomba de infusão', c: 'Metabólico' },
    { id: 'glicose', n: 'Glicose 50% 40–60 mL EV', d: 'em bolus', c: 'Metabólico' },
    { id: 'potassio', n: 'Cloreto de potássio EV', d: 'reposição de potássio', c: 'Metabólico' },
    { id: 'bicarbonato', n: 'Bicarbonato de sódio 8,4% EV', d: 'alcalinizante', c: 'Metabólico' },
    { id: 'diazepam', n: 'Diazepam 10 mg EV', d: 'benzodiazepínico', c: 'Neurológico' },
    { id: 'fenitoina', n: 'Fenitoína 20 mg/kg EV', d: 'anticonvulsivante, dose de ataque', c: 'Neurológico' },
    { id: 'sutura', n: 'Limpeza e sutura', d: 'SF, lidocaína 2% e fio de náilon', c: 'Procedimentos' }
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
      hda: 'Ferimento em mão esquerda há 1 h, por facão de cozinha. Sangramento controlado com compressão. Nega perda de força ou formigamento nos dedos. Não lembra da última vacina antitetânica: "faz mais de dez anos".',
      ant: 'Hígido.', uso: 'Nenhum.', alergia: 'Nega.',
      sv: { pa: '126x80', fc: 88, fr: 16, sat: 99, t: 36.5 },
      ef: {
        pele: 'Ferimento linear de 3 cm na eminência tenar esquerda, bordas regulares, pouco sangrante, sem corpo estranho e sem exposição de tendão. Flexão e extensão de todos os dedos preservadas contra resistência; sensibilidade e perfusão distais normais.'
      },
      ex: {},
      dx: 'Ferimento corto-contuso em mão, sem lesão de estruturas nobres',
      ddx: ['Lesão de tendão flexor', 'Lesão de nervo digital', 'Fratura de metacarpo', 'Corpo estranho retido', 'Celulite de mão'],
      req: ['sutura', 'dt'], bom: ['dipirona', 'paracetamol'],
      ruim: {
        amoxicilina: [-5, 'ferimento limpo, recente e bem lavado não precisa de antibiótico profilático.'],
        ceftriaxona: [-8, 'antibiótico parenteral sem indicação em ferimento limpo.']
      },
      essEx: [], uteis: [],
      destino: { alta: 20, obs: -5, transf: -10 },
      perola: 'Antes de suturar, examine tendões, força, sensibilidade e perfusão distal: lesão de tendão ou nervo muda a conduta. Lave com bastante soro, suture e oriente a retirada dos pontos (mão: 10 a 14 dias). Antitetânica: esquema incerto ou última dose há mais de 10 anos pede vacina dT; soro ou imunoglobulina só em ferimento de alto risco com vacinação incompleta ou desconhecida.'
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
      req: [['dipirona', 'paracetamol', 'cetoprofeno']], bom: ['cetoprofeno'],
      ruim: {
        morfina: [-5, 'opioide não é primeira linha na lombalgia mecânica aguda.'],
        corticoide: [-4, 'corticoide sistêmico não traz benefício na lombalgia sem radiculopatia.'],
        diazepam: [-3, 'benzodiazepínico não é recomendado para lombalgia.']
      },
      essEx: [], uteis: [],
      destino: { alta: 20, obs: -4, transf: -15 },
      perola: 'Sem sinais de alarme (primeiro episódio após os 50 anos, febre, perda de peso, câncer prévio, trauma importante, déficit neurológico, anestesia em sela, retenção urinária), a lombalgia aguda não precisa de exame de imagem. Analgésico simples ou AINE por poucos dias, manter-se ativo e evitar repouso absoluto. A maioria melhora em 2 a 6 semanas.'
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
      req: [['dipirona', 'cetoprofeno', 'paracetamol']], bom: ['ondansetrona', 'cetoprofeno', 'dipirona'],
      ruim: {
        morfina: [-8, 'opioide não é indicado na enxaqueca: piora a náusea e favorece cefaleia por uso excessivo de medicação.']
      },
      essEx: [], uteis: [],
      destino: { alta: 20, obs: 4, transf: -15 },
      perola: 'Cefaleia igual às habituais e sem sinais de alarme (início súbito, "pior dor da vida", febre com rigidez de nuca, déficit focal, início após os 50 anos, piora progressiva, imunossupressão) dispensa imagem. Na crise: dipirona EV, AINE e antiemético; evite opioides. Encaminhe à UBS para profilaxia se as crises são frequentes.'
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
        rx: 'Consolidação em lobo inferior direito com broncograma aéreo. Sem derrame pleural.',
        hemo: 'Hb 14,2 g/dL · Leucócitos 15.600/mm³ com 8% de bastões · Plaquetas 268.000/mm³',
        bioq: 'Ureia 32 mg/dL · Creatinina 0,9 mg/dL · Na 138 mEq/L · K 4,0 mEq/L'
      },
      dx: 'Pneumonia adquirida na comunidade (CURB-65 = 0)',
      ddx: ['Bronquite aguda', 'Tuberculose pulmonar', 'Tromboembolismo pulmonar', 'Insuficiência cardíaca descompensada', 'Derrame pleural neoplásico'],
      req: [['amoxicilina', 'ceftriaxona']], bom: ['dipirona', 'paracetamol'],
      ruim: {
        corticoide: [-4, 'corticoide não traz benefício na pneumonia leve.'],
        ciprofloxacino: [-5, 'ciprofloxacino tem cobertura ruim para pneumococo.']
      },
      essEx: ['rx'], uteis: ['hemo', 'bioq'],
      destino: { alta: 20, obs: 8, transf: -5 },
      perola: 'CURB-65 (Confusão, Ureia > 50 mg/dL, FR ≥ 30, PAS < 90 ou PAD ≤ 60, idade ≥ 65): 0–1 permite tratamento ambulatorial; 2, considerar internação; 3 ou mais, internar. Adulto hígido: amoxicilina ou macrolídeo por 5 a 7 dias, com reavaliação em 48–72 h. O raio-X confirma o diagnóstico.'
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
        lactato: 'Lactato 1,4 mmol/L.'
      },
      dx: 'Pielonefrite aguda não complicada',
      ddx: ['Cistite aguda', 'Cólica nefrética', 'Doença inflamatória pélvica', 'Apendicite aguda', 'Gravidez ectópica'],
      req: [['ceftriaxona', 'ciprofloxacino']], bom: ['dipirona', 'ondansetrona', 'sf'],
      ruim: {
        amoxicilina: [-6, 'amoxicilina tem alta resistência entre os uropatógenos e não serve para pielonefrite empírica.']
      },
      essEx: ['eas'], uteis: ['hemo', 'bhcg', 'bioq', 'lactato', 'hemoc'],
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
        eas: 'Leucócitos 6/campo · Nitrito negativo · Sem hematúria.'
      },
      dx: 'Apendicite aguda',
      ddx: ['Gastroenterite aguda', 'Cólica nefrética direita', 'Adenite mesentérica', 'Diverticulite', 'Doença de Crohn'],
      req: ['jejum', ['dipirona', 'morfina', 'cetoprofeno']], bom: ['sf', 'ondansetrona', 'mov'],
      ruim: {
        amoxicilina: [-6, 'antibiótico oral com alta atrasa o tratamento cirúrgico.']
      },
      essEx: [], uteis: ['hemo', 'eas', 'bioq'],
      destino: { transf: 20, obs: 0, alta: -30 },
      perola: 'Escore de Alvarado: migração da dor, anorexia, náuseas ou vômitos, dor em FID, descompressão dolorosa, febre, leucocitose e desvio à esquerda. Analgesia adequada, inclusive com opioide, não mascara o diagnóstico. Conduta: dieta zero, hidratação, analgesia e avaliação do cirurgião, que na UPA é feita via regulação.'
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
        bioq: 'Ureia 30 mg/dL · Creatinina 1,0 mg/dL · Na 140 · K 4,2'
      },
      dx: 'Cólica nefrética (urolitíase)',
      ddx: ['Pielonefrite aguda', 'Aneurisma de aorta abdominal', 'Apendicite aguda', 'Lombalgia mecânica', 'Torção testicular'],
      req: [['cetoprofeno', 'dipirona', 'morfina']], bom: ['cetoprofeno', 'ondansetrona'],
      ruim: {
        ceftriaxona: [-6, 'sem febre ou sinais de infecção urinária, antibiótico não está indicado.']
      },
      essEx: ['eas'], uteis: ['bioq', 'hemo'],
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
        cv: 'Taquicárdica, bulhas normofonéticas. Enchimento capilar de 3 s.',
        resp: 'Murmúrio vesicular diminuído em base direita.',
        abd: 'Doloroso à palpação difusa, sem defesa. Fígado palpável a 3 cm do rebordo costal direito, doloroso.',
        pele: 'Petéquias em membros inferiores. Extremidades frias.'
      },
      ex: {
        hemo: 'Hb 15,8 g/dL · Ht 49% (Ht prévio: 38%) · Leucócitos 2.900/mm³ · Plaquetas 38.000/mm³',
        pl: 'Prova do laço positiva (28 petéquias em 2,5 cm²).',
        rx: 'Pequeno derrame pleural à direita.',
        bioq: 'Ureia 40 mg/dL · Creatinina 0,9 mg/dL · Na 136 · K 3,6'
      },
      dx: 'Dengue com sinais de alarme (grupo C)',
      ddx: ['Dengue sem sinais de alarme (grupo B)', 'Chikungunya', 'Leptospirose', 'Apendicite aguda', 'Gastroenterite aguda'],
      req: ['sf'], bom: ['ondansetrona', 'dipirona', 'paracetamol', 'mov'],
      ruim: {
        aas: [-15, 'AAS é contraindicado na dengue: aumenta o risco de sangramento.'],
        cetoprofeno: [-15, 'AINEs são contraindicados na dengue (sangramento e lesão renal).'],
        enoxaparina: [-15, 'anticoagulante com plaquetopenia e risco de sangramento.'],
        corticoide: [-5, 'corticoide não traz benefício na dengue.']
      },
      essEx: ['hemo'], uteis: ['rx', 'bioq', 'pl', 'bhcg'],
      destino: { transf: 20, obs: 12, alta: -25 },
      pos: { sv: { pa: '108x72', fc: 96 }, ef: { geral: 'Após hidratação: mais disposta, diurese presente, vômitos cessaram.' } },
      perola: 'Os sinais de alarme costumam surgir quando a febre cede: dor abdominal intensa e contínua, vômitos persistentes, acúmulo de líquidos, hipotensão postural, hepatomegalia > 2 cm, sangramento de mucosa, letargia e hematócrito subindo. Grupo C: hidratação venosa imediata (SF 10 mL/kg na 1ª hora), reavaliação clínica e do hematócrito, e internação. Nunca AAS ou AINE.'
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
      req: ['sf', 'insulina'], bom: ['mov', 'ondansetrona'],
      ruim: {
        bicarbonato: [-10, 'bicarbonato só está indicado se o pH for menor que 6,9.'],
        potassio: [-8, 'com K de 5,6 não se repõe potássio de início (repor quando K < 5,2 e houver diurese).'],
        glicose: [-15, 'glicose hipertônica numa paciente com glicemia acima de 500.']
      },
      antes: { insulina: { ex: 'bioq', pronto: true, pts: -8, msg: 'insulina iniciada antes de conhecer o potássio: se K < 3,3, a insulina pode causar arritmia fatal.' } },
      essEx: ['gaso', 'bioq'], uteis: ['hgt', 'eas', 'hemo', 'bhcg', 'ecg'],
      destino: { transf: 20, obs: 0, alta: -30 },
      pos: { sv: { fc: 102, fr: 22, hgt: 312 }, ef: { geral: 'Após volume e insulina: mais desperta, mucosas menos secas.' } },
      perola: 'CAD = hiperglicemia (> 250 mg/dL) + acidose metabólica com ânion gap aumentado (pH < 7,3 ou HCO₃ < 18) + cetose. Ordem: 1) SF 0,9% 15–20 mL/kg na 1ª hora; 2) dosar o potássio antes da insulina (se < 3,3, repor e adiar a insulina); 3) insulina regular 0,1 U/kg/h; 4) bicarbonato só se pH < 6,9. Procure o fator desencadeante e interne, de preferência em UTI.'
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
      req: ['adrenalina', 'o2', 'sf'], bom: ['antihist', 'corticoide', 'salbutamol', 'mov'],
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
        bioq: 'Ureia 40 mg/dL · Creatinina 1,0 mg/dL · Na 139 · K 4,4'
      },
      dx: 'IAM com supradesnivelamento do ST (parede anterior)',
      ddx: ['IAM sem supra ou angina instável', 'Dissecção aguda de aorta', 'Tromboembolismo pulmonar', 'Pericardite aguda', 'Espasmo esofágico'],
      req: ['mov', 'aas', 'clopidogrel'], bom: ['enoxaparina', 'nitrato', 'morfina'],
      ruim: {
        cetoprofeno: [-10, 'AINE no infarto aumenta eventos cardiovasculares e sangramento.'],
        nifedipino: [-12, 'nifedipino de ação rápida aumenta a mortalidade na síndrome coronariana.'],
        o2: [-2, 'O₂ de rotina com SpO₂ ≥ 90% não traz benefício no infarto.']
      },
      essEx: ['ecg'], uteis: ['trop', 'rx', 'hemo', 'bioq', 'hgt'],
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
        ecg: 'Fibrilação atrial com resposta ventricular de cerca de 95 bpm. Sem supra de ST.'
      },
      dx: 'AVC agudo dentro da janela para trombólise',
      ddx: ['Hipoglicemia', 'Paralisia de Bell', 'Crise convulsiva com paralisia de Todd', 'Enxaqueca com aura', 'Encefalopatia hipertensiva'],
      req: ['mov'], bom: [],
      ruim: {
        aas: [-12, 'AAS antes da tomografia: pode ser um AVC hemorrágico.'],
        enoxaparina: [-15, 'anticoagular antes da tomografia é contraindicado.'],
        antihip: [-10, 'na fase aguda não se reduz a PA abaixo de 220x120 (ou 185x110 se for trombolisar).'],
        nifedipino: [-15, 'queda abrupta da PA amplia a área isquêmica.'],
        glicose: [-8, 'com glicemia normal, glicose hipertônica piora o prognóstico do AVC.'],
        diazepam: [-6, 'sedação atrapalha a avaliação neurológica.']
      },
      essEx: ['hgt'], uteis: ['ecg', 'hemo', 'bioq', 'tc'],
      destino: { transf: 20, obs: -20, alta: -40 },
      perola: 'Déficit neurológico súbito é AVC até prova em contrário, e o horário em que foi visto bem pela última vez define o tratamento. Cheque a glicemia capilar (hipoglicemia imita AVC). Trombólise EV até 4,5 h; trombectomia em oclusão de grande vaso até 24 h em casos selecionados. Na UPA: ABC, glicemia, tratar PA só se > 220x120 (ou > 185x110 se candidato a trombólise), nada de antiagregante ou anticoagulante antes da TC e regulação imediata para um centro de AVC. Paralisia facial central poupa a testa; a de Bell, não.'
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
      req: ['o2', 'diazepam'], bom: ['mov', 'fenitoina'],
      ruim: {
        morfina: [-8, 'opioide não tem papel na crise convulsiva e deprime a respiração.']
      },
      essEx: ['hgt'], uteis: ['bioq', 'hemo', 'gaso', 'ecg'],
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
        bioq: 'Ureia 62 mg/dL · Creatinina 1,3 mg/dL · Na 134 · K 4,6'
      },
      dx: 'Edema agudo de pulmão hipertensivo (IC descompensada)',
      ddx: ['Pneumonia grave', 'Crise de asma', 'DPOC exacerbado', 'Tromboembolismo pulmonar', 'Síndrome do desconforto respiratório agudo'],
      req: [['vni', 'o2'], 'nitrato', 'furosemida'], bom: ['vni', 'mov'],
      ruim: {
        sf: [-15, 'volume num paciente congesto piora o edema pulmonar.'],
        nifedipino: [-10, 'nifedipino sublingual causa queda imprevisível da PA.'],
        morfina: [-4, 'morfina no edema agudo de pulmão se associa a pior desfecho; evite de rotina.']
      },
      essEx: ['ecg'], uteis: ['rx', 'trop', 'gaso', 'bioq', 'hemo'],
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
        rx: 'Consolidação em base esquerda.',
        bioq: 'Ureia 88 mg/dL · Creatinina 1,9 mg/dL · Na 146 · K 4,0',
        gaso: 'pH 7,29 · pCO₂ 30 mmHg · pO₂ 55 mmHg · HCO₃ 15 mEq/L',
        hemoc: 'Coletadas antes do antibiótico. Resultado em 48–72 h.'
      },
      dx: 'Choque séptico de foco pulmonar',
      ddx: ['Pneumonia sem disfunção orgânica', 'Insuficiência cardíaca descompensada', 'Novo AVC', 'Desidratação por baixa ingesta', 'Tromboembolismo pulmonar'],
      req: ['o2', 'sf', 'ceftriaxona'], bom: ['mov', 'noradrenalina'],
      ruim: {
        furosemida: [-10, 'diurético no choque séptico agrava a hipoperfusão.'],
        nifedipino: [-12, 'anti-hipertensivo em paciente chocado.']
      },
      antes: { ceftriaxona: { ex: 'hemoc', pronto: false, pts: -3, msg: 'colete hemoculturas antes do antibiótico, sem atrasá-lo.' } },
      essEx: ['lactato', 'hemoc'], uteis: ['hemo', 'rx', 'bioq', 'gaso', 'eas', 'hgt'],
      destino: { transf: 20, obs: -10, alta: -40 },
      pos: { sv: { pa: '102x60 (PAM 74)', fc: 104, sat: 94 }, ef: { cv: 'Após volume: enchimento capilar de 3 s, pulsos mais cheios.' } },
      perola: 'Pacote da 1ª hora: lactato, hemoculturas antes do antibiótico, antibiótico de amplo espectro em até 1 h, cristaloide 30 mL/kg se hipotensão ou lactato ≥ 4 mmol/L e noradrenalina se a PAM seguir < 65 mmHg apesar do volume. O qSOFA (FR ≥ 22, alteração mental, PAS ≤ 100) é alerta, não diagnóstico. Choque séptico vai para UTI.'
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
        bioq: 'Ureia 36 · Creatinina 1,1 · Na 140 · K 4,1'
      },
      dx: 'PCR em FV por provável IAM, pós-RCE',
      ddx: ['PCR por hipóxia', 'Tromboembolismo pulmonar maciço', 'Tamponamento cardíaco', 'Hipercalemia', 'Pneumotórax hipertensivo'],
      req: ['mov', 'o2'], bom: ['noradrenalina'],
      ruim: {
        glicose: [-6, 'hiperglicemia piora o prognóstico neurológico pós-parada.'],
        nifedipino: [-12, 'anti-hipertensivo num paciente instável pós-parada.']
      },
      essEx: ['ecg'], uteis: ['trop', 'gaso', 'bioq', 'hgt', 'hemo', 'rx'],
      destino: { transf: 20, obs: -20, alta: -40 },
      perola: 'FV ou TV sem pulso: choque o mais rápido possível, RCP de alta qualidade (100 a 120 por minuto, 5 a 6 cm, retorno total do tórax, mínimas interrupções), adrenalina 1 mg a cada 3–5 min a partir do 2º choque e amiodarona 300 mg após o 3º (segunda dose de 150 mg). Depois do RCE: ECG de 12 derivações (supra leva à hemodinâmica), SpO₂ de 92 a 98%, PAS ≥ 90 ou PAM ≥ 65, controle de temperatura e UTI.'
    }
  ];

  return { CORES, DESTINOS, EXAMES, NORMAL_EX, NORMAL_EF, SISTEMAS, MEDS, NOMES, CASOS, POS_PCR };
})();
