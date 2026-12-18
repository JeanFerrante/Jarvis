/* Plantão na UPA — referências dos casos novos (casos2.js). Carregado depois de referencias.js:
   acrescenta as entradas em window.UPA_REFS.casos. */
(() => {
  const REF = window.UPA_REFS;
  if (!REF) return;
  const A = REF.casos;
  const R = {
    atls: 'American College of Surgeons. ATLS — Advanced Trauma Life Support: Student Course Manual. 10ª ed. Chicago: ACS, 2018.',
    aha2025: 'Wigginton JG et al. Part 9: Adult Advanced Life Support — 2025 American Heart Association Guidelines for CPR and ECC. Circulation 2025;152(16 Suppl 2):S538-S577.',
    aha2025esp: 'Cao D et al. Part 10: Adult and Pediatric Special Circumstances of Resuscitation — 2025 American Heart Association Guidelines for CPR and ECC. Circulation 2025;152(16 Suppl 2):S578-S672.',
    ash2020: 'Ortel TL et al. American Society of Hematology 2020 guidelines for management of venous thromboembolism: treatment of deep vein thrombosis and pulmonary embolism. Blood Adv 2020;4(19):4693-4738.',
    chest2021: 'Stevens SM et al. Antithrombotic therapy for VTE disease: second update of the CHEST guideline and expert panel report. Chest 2021;160(6):e545-e608.',
    pacSbpt: 'Corrêa RA et al. Recomendações para o manejo da pneumonia adquirida na comunidade 2018. J Bras Pneumol 2018;44(5):405-424.',
    escAcs: 'Byrne RA et al. 2023 ESC Guidelines for the management of acute coronary syndromes. Eur Heart J 2023;44(38):3720-3826.',
    dorToracica: 'Gulati M et al. 2021 AHA/ACC/ASE/CHEST/SAEM/SCCT/SCMR Guideline for the Evaluation and Diagnosis of Chest Pain. Circulation 2021;144(22):e368-e454.',
    heart: 'Six AJ, Backus BE, Kelder JC. Chest pain in the emergency room: value of the HEART score. Neth Heart J 2008;16(6):191-196.',
    idsaPele: 'Stevens DL et al. Practice guidelines for the diagnosis and management of skin and soft tissue infections: 2014 update by the Infectious Diseases Society of America. Clin Infect Dis 2014;59(2):e10-e52.',
    raiva: 'Brasil. Ministério da Saúde. Protocolo de profilaxia pré, pós e reexposição da raiva humana no Brasil (versão vigente, com as atualizações da Nota Técnica nº 8/2022-CGZV/DEIDT/SVS/MS). Brasília: MS.',
    oms2018raiva: 'World Health Organization. Rabies vaccines: WHO position paper, April 2018 — Recommendations. Vaccine 2018;36(37):5500-5503.',
    tetano: 'Brasil. Ministério da Saúde. Guia de Vigilância em Saúde. 6ª ed. Brasília: MS, 2023 (capítulo Tétano acidental: profilaxia conforme o ferimento e a situação vacinal).',
    gvs: cap => `Brasil. Ministério da Saúde. Guia de Vigilância em Saúde. 6ª ed. Brasília: MS, 2023 (capítulo ${cap}).`,
    queimaMs: 'Brasil. Ministério da Saúde. Cartilha para tratamento de emergência das queimaduras. Brasília: MS, 2012.',
    isbi: 'ISBI Practice Guidelines Committee. ISBI Practice Guidelines for Burn Care. Burns 2016;42(5):953-1021.',
    ist: 'Brasil. Ministério da Saúde. Protocolo Clínico e Diretrizes Terapêuticas para Atenção Integral às Pessoas com Infecções Sexualmente Transmissíveis (IST). Brasília: MS, 2022.',
    cdcIst: 'Workowski KA et al. Sexually Transmitted Infections Treatment Guidelines, 2021. MMWR Recomm Rep 2021;70(4):1-187.',
    peconhentos: 'Brasil. Fundação Nacional de Saúde. Manual de diagnóstico e tratamento de acidentes por animais peçonhentos. 2ª ed. Brasília: FUNASA, 2001.',
    ahaIntox: 'Lavonas EJ et al. 2023 American Heart Association Focused Update on the Management of Patients With Cardiac Arrest or Life-Threatening Toxicity Due to Poisoning. Circulation 2023;148(16):e149-e184.',
    escFa: 'Van Gelder IC et al. 2024 ESC Guidelines for the management of atrial fibrillation developed in collaboration with EACTS. Eur Heart J 2024;45(36):3314-3414.'
  };
  Object.assign(A, {
    sinusite: [
      'Chow AW et al. IDSA clinical practice guideline for acute bacterial rhinosinusitis in children and adults. Clin Infect Dis 2012;54(8):e72-e112.',
      'Rosenfeld RM et al. Clinical practice guideline (update): adult sinusitis. Otolaryngol Head Neck Surg 2015;152(2 Suppl):S1-S39.',
      'Fokkens WJ et al. European Position Paper on Rhinosinusitis and Nasal Polyps 2020 (EPOS 2020). Rhinology 2020;58(Suppl S29):1-464.'
    ],
    zoster: [
      'Dworkin RH et al. Recommendations for the management of herpes zoster. Clin Infect Dis 2007;44(Suppl 1):S1-S26.',
      'Cohen JI. Clinical practice: herpes zoster. N Engl J Med 2013;369(3):255-263.'
    ],
    mordedura: [
      R.raiva,
      R.gvs('Raiva'),
      R.oms2018raiva,
      'Andrade BFMC, Queiroz LH, Marinho M. Human anti-rabies care in the State of São Paulo: evaluating prophylaxis conduct in individuals attacked by dogs and cats. Rev Soc Bras Med Trop 2024;57:e004202024.',
      'Schlein S, Park A, Sethi S. Animal bites and attacks. Emerg Med Clin North Am 2024;42(3):639-652.',
      'Greene SE, Fritz SA. Infectious complications of bite injuries. Infect Dis Clin North Am 2021;35(1):219-236.',
      R.tetano
    ],
    queimadura: [R.queimaMs, R.isbi, R.tetano],
    vppb: [
      'Bhattacharyya N et al. Clinical Practice Guideline: Benign Paroxysmal Positional Vertigo (Update). Otolaryngol Head Neck Surg 2017;156(3 Suppl):S1-S47.',
      'Kattah JC et al. HINTS to diagnose stroke in the acute vestibular syndrome: three-step bedside oculomotor examination more sensitive than early MRI diffusion-weighted imaging. Stroke 2009;40(11):3504-3510.'
    ],
    epistaxe: [
      'Tunkel DE et al. Clinical Practice Guideline: Nosebleed (Epistaxis). Otolaryngol Head Neck Surg 2020;162(1 Suppl):S1-S38.'
    ],
    dip: [R.cdcIst, R.ist],
    gota: [
      'FitzGerald JD et al. 2020 American College of Rheumatology Guideline for the Management of Gout. Arthritis Care Res 2020;72(6):744-760.',
      'Richette P et al. 2016 updated EULAR evidence-based recommendations for the management of gout. Ann Rheum Dis 2017;76(1):29-42.'
    ],
    retencao: [
      'Selius BA, Subedi R. Urinary retention in adults: diagnosis and initial management. Am Fam Physician 2008;77(5):643-650.',
      'European Association of Urology. EAU Guidelines on the Management of Non-neurogenic Male Lower Urinary Tract Symptoms (LUTS). Arnhem: EAU, 2024.'
    ],
    hernia: [
      'HerniaSurge Group. International guidelines for groin hernia management. Hernia 2018;22(1):1-165.',
      'Birindelli A et al. 2017 update of the WSES guidelines for emergency repair of complicated abdominal wall hernias. World J Emerg Surg 2017;12:37.'
    ],
    torcao: [
      'Sharp VJ, Kieran K, Arlen AM. Testicular torsion: diagnosis, evaluation, and management. Am Fam Physician 2013;88(12):835-840.',
      'Barbosa JA et al. Development and initial validation of a scoring system to diagnose testicular torsion in children (TWIST). J Urol 2013;189(5):1859-1864.',
      'European Association of Urology. EAU Guidelines on Paediatric Urology (torção testicular). Arnhem: EAU, 2024.'
    ],
    abscesso: [
      R.idsaPele,
      'Talan DA et al. Trimethoprim-sulfamethoxazole versus placebo for uncomplicated skin abscess. N Engl J Med 2016;374(9):823-832.',
      'Liu C et al. Clinical practice guidelines by the Infectious Diseases Society of America for the treatment of methicillin-resistant Staphylococcus aureus infections in adults and children. Clin Infect Dis 2011;52(3):e18-e55.'
    ],
    bell: [
      'Baugh RF et al. Clinical practice guideline: Bell’s palsy. Otolaryngol Head Neck Surg 2013;149(3 Suppl):S1-S27.',
      'Sullivan FM et al. Early treatment with prednisolone or acyclovir in Bell’s palsy. N Engl J Med 2007;357(16):1598-1607.'
    ],
    caudaequina: [
      'Society of British Neurological Surgeons; British Association of Spine Surgeons. Standards of care for investigation and management of Cauda Equina Syndrome. Londres: SBNS/BASS, 2018.',
      'Fraser S, Roberts L, Murphy E. Cauda equina syndrome: a literature review of its definition and clinical presentation. Arch Phys Med Rehabil 2009;90(11):1964-1968.',
      'Ahn UM et al. Cauda equina syndrome secondary to lumbar disc herniation: a meta-analysis of surgical outcomes. Spine 2000;25(12):1515-1522.'
    ],
    cobra: [R.peconhentos, R.gvs('Acidentes por animais peçonhentos')],
    chikungunya: [
      'Brasil. Ministério da Saúde. Chikungunya: manejo clínico. Brasília: MS, 2017.',
      'Marques CDL et al. Recomendações da Sociedade Brasileira de Reumatologia para diagnóstico e tratamento da febre chikungunya. Parte 1 — Diagnóstico e situações especiais. Rev Bras Reumatol 2017;57(Suppl 2):421-437.'
    ],
    leptospirose: [
      'Brasil. Ministério da Saúde. Leptospirose: diagnóstico e manejo clínico. Brasília: MS, 2014.',
      R.gvs('Leptospirose')
    ],
    influenza: [
      'Brasil. Ministério da Saúde. Protocolo de tratamento de Influenza: 2017. Brasília: MS, 2018.',
      'Uyeki TM et al. Clinical Practice Guidelines by the Infectious Diseases Society of America: 2018 update on diagnosis, treatment, chemoprophylaxis, and institutional outbreak management of seasonal influenza. Clin Infect Dis 2019;68(6):e1-e47.'
    ],
    pacidoso: [
      R.pacSbpt,
      'Metlay JP et al. Diagnosis and treatment of adults with community-acquired pneumonia: an official clinical practice guideline of the ATS and IDSA. Am J Respir Crit Care Med 2019;200(7):e45-e67.',
      'Lim WS et al. Defining community acquired pneumonia severity on presentation to hospital: an international derivation and validation study (CURB-65). Thorax 2003;58(5):377-382.'
    ],
    iaminf: [
      R.escAcs,
      'Rao SV et al. 2025 ACC/AHA/ACEP/NAEMSP/SCAI Guideline for the Management of Patients With Acute Coronary Syndromes. Circulation 2025;151(13):e771-e862.',
      'Piegas LS et al. V Diretriz da Sociedade Brasileira de Cardiologia sobre Tratamento do Infarto Agudo do Miocárdio com Supradesnível do Segmento ST. Arq Bras Cardiol 2015;105(2 Supl 1):1-105.',
      'Thygesen K et al. Fourth Universal Definition of Myocardial Infarction (2018). Circulation 2018;138(20):e618-e651.'
    ],
    scasst: [
      R.escAcs,
      'Rao SV et al. 2025 ACC/AHA/ACEP/NAEMSP/SCAI Guideline for the Management of Patients With Acute Coronary Syndromes. Circulation 2025;151(13):e771-e862.',
      'Nicolau JC et al. Diretrizes da Sociedade Brasileira de Cardiologia sobre Angina Instável e Infarto Agudo do Miocárdio sem Supradesnível do Segmento ST — 2021. Arq Bras Cardiol 2021;117(1):181-264.',
      R.heart
    ],
    fa: [
      R.escFa,
      'Joglar JA et al. 2023 ACC/AHA/ACCP/HRS Guideline for the Diagnosis and Management of Atrial Fibrillation. Circulation 2024;149(1):e1-e156.'
    ],
    pericardite: [
      'Schulz-Menger J et al. 2025 ESC Guidelines for the management of myocarditis and pericarditis. Eur Heart J 2025;46(40):3952-4041.',
      'Imazio M et al. A randomized trial of colchicine for acute pericarditis (ICAP). N Engl J Med 2013;369(16):1522-1528.'
    ],
    toracica: [R.dorToracica, R.heart],
    dispepsia: [
      'Moayyedi PM et al. ACG and CAG Clinical Guideline: Management of Dyspepsia. Am J Gastroenterol 2017;112(7):988-1013.',
      R.dorToracica
    ],
    ait: [
      'Kleindorfer DO et al. 2021 Guideline for the Prevention of Stroke in Patients With Stroke and Transient Ischemic Attack: a guideline from the AHA/ASA. Stroke 2021;52(7):e364-e467.',
      'Johnston SC et al. Validation and refinement of scores to predict very early stroke risk after transient ischaemic attack (ABCD2). Lancet 2007;369(9558):283-292.',
      'Johnston SC et al. Clopidogrel and aspirin in acute ischemic stroke and high-risk TIA (POINT). N Engl J Med 2018;379(3):215-225.'
    ],
    abstinencia: [
      'The ASAM Clinical Practice Guideline on Alcohol Withdrawal Management. J Addict Med 2020;14(3S Suppl 1):1-72.',
      'Sullivan JT et al. Assessment of alcohol withdrawal: the revised Clinical Institute Withdrawal Assessment for Alcohol scale (CIWA-Ar). Br J Addict 1989;84(11):1353-1357.'
    ],
    agitacao: [
      'Richmond JS et al. Verbal de-escalation of the agitated patient: consensus statement of the American Association for Emergency Psychiatry Project BETA De-escalation Workgroup. West J Emerg Med 2012;13(1):17-25.',
      'Wilson MP et al. The psychopharmacology of agitation: consensus statement of the American Association for Emergency Psychiatry Project BETA Psychopharmacology Workgroup. West J Emerg Med 2012;13(1):26-34.'
    ],
    sincope: [
      'Brignole M et al. 2018 ESC Guidelines for the diagnosis and management of syncope. Eur Heart J 2018;39(21):1883-1948.',
      'Shen WK et al. 2017 ACC/AHA/HRS Guideline for the Evaluation and Management of Patients With Syncope. Circulation 2017;136(5):e60-e122.'
    ],
    cocaina: [
      'McCord J et al. Management of cocaine-associated chest pain and myocardial infarction: a scientific statement from the American Heart Association Acute Cardiac Care Committee. Circulation 2008;117(14):1897-1907.',
      R.dorToracica
    ],
    periamigdaliano: [
      'Galioto NJ. Peritonsillar abscess. Am Fam Physician 2017;95(8):501-506.',
      'Shulman ST et al. Clinical practice guideline for the diagnosis and management of group A streptococcal pharyngitis: 2012 update by the IDSA. Clin Infect Dis 2012;55(10):e86-e102.'
    ],
    hiperemese: [
      'American College of Obstetricians and Gynecologists. ACOG Practice Bulletin No. 189: Nausea and vomiting of pregnancy. Obstet Gynecol 2018;131(1):e15-e30.',
      'Royal College of Obstetricians and Gynaecologists. The management of nausea and vomiting of pregnancy and hyperemesis gravidarum. Green-top Guideline No. 69. Londres: RCOG, 2016.'
    ],
    abortamento: [
      'Brasil. Ministério da Saúde. Atenção humanizada ao abortamento: norma técnica. 2ª ed. Brasília: MS, 2011.',
      'National Institute for Health and Care Excellence (NICE). Ectopic pregnancy and miscarriage: diagnosis and initial management. Guideline NG126, 2019 (atualizada em 2023).'
    ],
    tceleve: [
      'Stiell IG et al. The Canadian CT Head Rule for patients with minor head injury. Lancet 2001;357(9266):1391-1396.',
      'National Institute for Health and Care Excellence (NICE). Head injury: assessment and early management. Guideline NG232, 2023.',
      R.tetano
    ],
    tvpdistal: [
      R.ash2020,
      R.chest2021,
      'Wells PS et al. Evaluation of D-dimer in the diagnosis of suspected deep-vein thrombosis. N Engl J Med 2003;349(13):1227-1235.'
    ],
    hsa: [
      'Hoh BL et al. 2023 Guideline for the Management of Patients With Aneurysmal Subarachnoid Hemorrhage: a guideline from the AHA/ASA. Stroke 2023;54(7):e314-e370.',
      'Perry JJ et al. Clinical decision rules to rule out subarachnoid hemorrhage for acute headache (Ottawa SAH Rule). JAMA 2013;310(12):1248-1255.',
      'Perry JJ et al. Sensitivity of computed tomography performed within six hours of onset of headache for diagnosis of subarachnoid haemorrhage: prospective cohort study. BMJ 2011;343:d4277.'
    ],
    meningite: [
      'van de Beek D et al. ESCMID guideline: diagnosis and treatment of acute bacterial meningitis. Clin Microbiol Infect 2016;22(Suppl 3):S37-S62.',
      'de Gans J, van de Beek D. Dexamethasone in adults with bacterial meningitis. N Engl J Med 2002;347(20):1549-1556.',
      R.gvs('Meningites')
    ],
    eclampsia: (A.preeclampsia || []).slice(),
    tepmacico: (A.tep || []).slice(),
    disseccao: [
      'Isselbacher EM et al. 2022 ACC/AHA Guideline for the Diagnosis and Management of Aortic Disease. Circulation 2022;146(24):e334-e482.',
      'Mazzolai L et al. 2024 ESC Guidelines for the management of peripheral arterial and aortic diseases. Eur Heart J 2024;45(36):3538-3700.'
    ],
    triciclico: [
      'Body R et al. Guidelines in Emergency Medicine Network (GEMNet): guideline for the management of tricyclic antidepressant overdose. Emerg Med J 2011;28(4):347-368.',
      'Liebelt EL, Francis PD, Woolf AD. ECG lead aVR versus QRS interval in predicting seizures and arrhythmias in acute tricyclic antidepressant toxicity. Ann Emerg Med 1995;26(2):195-201.',
      R.ahaIntox,
      R.aha2025esp
    ],
    opioide: [
      R.ahaIntox,
      R.aha2025esp,
      'Boyer EW. Management of opioid analgesic overdose. N Engl J Med 2012;367(2):146-155.'
    ],
    queimado: [
      R.atls,
      R.isbi,
      R.queimaMs
    ],
    hemotorax: [
      R.atls,
      'Mowery NT et al. Practice management guidelines for management of hemothorax and occult pneumothorax (EAST). J Trauma 2011;70(2):510-518.',
      'CRASH-2 trial collaborators. Effects of tranexamic acid on death, vascular occlusive events, and blood transfusion in trauma patients with significant haemorrhage (CRASH-2). Lancet 2010;376(9734):23-32.'
    ],
    avch: [
      'Greenberg SM et al. 2022 Guideline for the Management of Patients With Spontaneous Intracerebral Hemorrhage: a guideline from the AHA/ASA. Stroke 2022;53(7):e282-e361.',
      'Anderson CS et al. Rapid blood-pressure lowering in patients with acute intracerebral hemorrhage (INTERACT2). N Engl J Med 2013;368(25):2355-2365.'
    ],
    tv: [
      R.aha2025,
      'Zeppenfeld K et al. 2022 ESC Guidelines for the management of patients with ventricular arrhythmias and the prevention of sudden cardiac death. Eur Heart J 2022;43(40):3997-4126.',
      'Brugada P et al. A new approach to the differential diagnosis of a regular tachycardia with a wide QRS complex. Circulation 1991;83(5):1649-1659.'
    ],
    ehh: [
      'Umpierrez GE et al. Hyperglycemic crises in adults with diabetes: a consensus report. Diabetes Care 2024;47(8):1257-1275.',
      'American Diabetes Association Professional Practice Committee. 6. Glycemic goals, hypoglycemia, and hyperglycemic crises: Standards of Care in Diabetes — 2026. Diabetes Care 2026;49(Suppl 1):S132-S149.',
      'Kitabchi AE et al. Hyperglycemic crises in adult patients with diabetes. Diabetes Care 2009;32(7):1335-1343.'
    ]
  });
})();
