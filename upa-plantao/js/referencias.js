/* Plantão na UPA — referências e diretrizes de cada caso, mostradas no fim do resultado do atendimento.
   Expõe window.UPA_REFS = { casos: { idDoCaso: [referências] }, comum: [...], nota }. */
window.UPA_REFS = (() => {
  const R = {
    manchester: 'Mackway-Jones K, Marsden J, Windle J (orgs.). Emergency Triage: Manchester Triage Group. 3ª ed. Wiley-Blackwell, 2014 (Sistema Manchester de Classificação de Risco).',
    atls: 'American College of Surgeons. ATLS — Advanced Trauma Life Support: Student Course Manual. 10ª ed. Chicago: ACS, 2018.',
    aha2025: 'Wigginton JG et al. Part 9: Adult Advanced Life Support — 2025 American Heart Association Guidelines for CPR and ECC. Circulation 2025;152(16 Suppl 2):S538-S577.',
    aha2025esp: 'Cao D et al. Part 10: Adult and Pediatric Special Circumstances of Resuscitation — 2025 American Heart Association Guidelines for CPR and ECC. Circulation 2025;152(16 Suppl 2):S578-S672.',
    erc2025: 'Greif R et al. European Resuscitation Council Guidelines 2025: executive summary. Resuscitation 2025;215(Suppl 1):110770.',
    eauInf: 'European Association of Urology. EAU Guidelines on Urological Infections. Arnhem: EAU, 2024.',
    idsaItu: 'Gupta K et al. International clinical practice guidelines for the treatment of acute uncomplicated cystitis and pyelonephritis in women: 2010 update by the IDSA and ESCMID. Clin Infect Dis 2011;52(5):e103-e120.',
    btsPleura: 'Roberts ME et al. British Thoracic Society Guideline for pleural disease. Thorax 2023;78(Suppl 3):s1-s42.',
    shaker: 'Shaker MS et al. Anaphylaxis — a 2020 practice parameter update, systematic review, and GRADE analysis. J Allergy Clin Immunol 2020;145(4):1082-1123.',
    mcisaac: 'McIsaac WJ et al. A clinical score to reduce unnecessary antibiotic use in patients with sore throat. CMAJ 1998;158(1):75-83.',
    ash2020: 'Ortel TL et al. American Society of Hematology 2020 guidelines for management of venous thromboembolism: treatment of deep vein thrombosis and pulmonary embolism. Blood Adv 2020;4(19):4693-4738.',
    chest2021: 'Stevens SM et al. Antithrombotic therapy for VTE disease: second update of the CHEST guideline and expert panel report. Chest 2021;160(6):e545-e608.',
    msDengue: 'Brasil. Ministério da Saúde. Dengue: diagnóstico e manejo clínico — adulto e criança. 6ª ed. Brasília: MS, 2024.',
    sbcIc: 'Rohde LEP et al. Diretriz Brasileira de Insuficiência Cardíaca Crônica e Aguda. Arq Bras Cardiol 2018;111(3):436-539.',
    gina: 'Global Initiative for Asthma (GINA). Global Strategy for Asthma Management and Prevention — 2024 update.',
    pacSbpt: 'Corrêa RA et al. Recomendações para o manejo da pneumonia adquirida na comunidade 2018. J Bras Pneumol 2018;44(5):405-424.'
  };
  const casos = {
    ivas: [
      'Harris AM, Hicks LA, Qaseem A. Appropriate antibiotic use for acute respiratory tract infection in adults: advice for high-value care from the American College of Physicians and the CDC. Ann Intern Med 2016;164(6):425-434.',
      'National Institute for Health and Care Excellence (NICE). Respiratory tract infections (self-limiting): prescribing antibiotics. Clinical guideline CG69, 2008.',
      R.mcisaac
    ],
    ferimento: [
      'Forsch RT, Little SH, Williams C. Laceration repair: a practical approach. Am Fam Physician 2017;95(10):628-636.',
      'Brasil. Ministério da Saúde. Guia de Vigilância em Saúde. 6ª ed. Brasília: MS, 2023 (capítulo Tétano acidental).'
    ],
    gea: [
      'World Health Organization. The treatment of diarrhoea: a manual for physicians and other senior health workers. 4ª revisão. Genebra: OMS, 2005.',
      'Riddle MS, DuPont HL, Connor BA. ACG Clinical Guideline: diagnosis, treatment, and prevention of acute diarrheal infections in adults. Am J Gastroenterol 2016;111(5):602-622.',
      'Shane AL et al. 2017 Infectious Diseases Society of America clinical practice guidelines for the diagnosis and management of infectious diarrhea. Clin Infect Dis 2017;65(12):e45-e80.'
    ],
    lombalgia: [
      'Qaseem A et al. Noninvasive treatments for acute, subacute, and chronic low back pain: a clinical practice guideline from the American College of Physicians. Ann Intern Med 2017;166(7):514-530.',
      'National Institute for Health and Care Excellence (NICE). Low back pain and sciatica in over 16s: assessment and management. NICE guideline NG59, 2016 (atualizada em 2020).',
      'Chou R et al. Diagnostic imaging for low back pain: advice for high-value health care from the American College of Physicians. Ann Intern Med 2011;154(3):181-189.'
    ],
    enxaqueca: [
      'Headache Classification Committee of the International Headache Society. The International Classification of Headache Disorders, 3rd edition (ICHD-3). Cephalalgia 2018;38(1):1-211.',
      'Orr SL et al. Management of adults with acute migraine in the emergency department: the American Headache Society evidence assessment of parenteral pharmacotherapies. Headache 2016;56(6):911-940.',
      'Do TP et al. Red and orange flags for secondary headaches in clinical practice: SNNOOP10 list. Neurology 2019;92(3):134-144.'
    ],
    pac: [
      R.pacSbpt,
      'Metlay JP et al. Diagnosis and treatment of adults with community-acquired pneumonia: an official clinical practice guideline of the ATS and IDSA. Am J Respir Crit Care Med 2019;200(7):e45-e67.',
      'Lim WS et al. Defining community acquired pneumonia severity on presentation to hospital: an international derivation and validation study (CURB-65). Thorax 2003;58(5):377-382.'
    ],
    pielo: [R.idsaItu, R.eauInf],
    hipertensao: [
      'Brandão AA et al. Diretrizes Brasileiras de Hipertensão Arterial — 2025. Arq Bras Cardiol 2025;122(9):e20250624.',
      'Whelton PK et al. 2017 ACC/AHA guideline for the prevention, detection, evaluation, and management of high blood pressure in adults. Hypertension 2018;71(6):e13-e115.',
      'Peixoto AJ. Acute severe hypertension. N Engl J Med 2019;381(19):1843-1852.'
    ],
    apendicite: [
      'Di Saverio S et al. Diagnosis and treatment of acute appendicitis: 2020 update of the WSES Jerusalem guidelines. World J Emerg Surg 2020;15:27.',
      'Alvarado A. A practical score for the early diagnosis of acute appendicitis. Ann Emerg Med 1986;15(5):557-564.'
    ],
    ansiedade: [
      'American Psychiatric Association. Manual Diagnóstico e Estatístico de Transtornos Mentais — DSM-5-TR. Washington, DC: APA, 2022.',
      'National Institute for Health and Care Excellence (NICE). Generalised anxiety disorder and panic disorder in adults: management. Clinical guideline CG113, 2011 (com atualizações).',
      'Gulati M et al. 2021 AHA/ACC/ASE/CHEST/SAEM/SCCT/SCMR Guideline for the evaluation and diagnosis of chest pain. Circulation 2021;144(22):e368-e454.'
    ],
    colica: [
      'European Association of Urology. EAU Guidelines on Urolithiasis. Arnhem: EAU, 2024.',
      'Pathan SA et al. Delivering safe and effective analgesia for management of renal colic in the emergency department: a double-blind, multigroup, randomised controlled trial. Lancet 2016;387(10032):1999-2007.',
      'Pickard R et al. Medical expulsive therapy in adults with ureteric colic: a multicentre, randomised, placebo-controlled trial (SUSPEND). Lancet 2015;386(9991):341-349.'
    ],
    dengue: [
      R.msDengue,
      'World Health Organization. Dengue: guidelines for diagnosis, treatment, prevention and control. Genebra: OMS, 2009.'
    ],
    asma: [
      R.gina,
      'Pizzichini MMM et al. 2020 Brazilian Thoracic Association recommendations for the management of asthma. J Bras Pneumol 2020;46(1):e20190307.'
    ],
    cad: [
      'Umpierrez GE et al. Hyperglycemic crises in adults with diabetes: a consensus report. Diabetes Care 2024;47(8):1257-1275.',
      'American Diabetes Association Professional Practice Committee. 6. Glycemic goals, hypoglycemia, and hyperglycemic crises: Standards of Care in Diabetes — 2026. Diabetes Care 2026;49(Suppl 1):S132-S149.',
      'Kitabchi AE et al. Hyperglycemic crises in adult patients with diabetes. Diabetes Care 2009;32(7):1335-1343.'
    ],
    hipoglicemia: [
      'American Diabetes Association Professional Practice Committee. 6. Glycemic goals, hypoglycemia, and hyperglycemic crises: Standards of Care in Diabetes — 2026. Diabetes Care 2026;49(Suppl 1):S132-S149.',
      'Seaquist ER et al. Hypoglycemia and diabetes: a report of a workgroup of the American Diabetes Association and The Endocrine Society. Diabetes Care 2013;36(5):1384-1395.'
    ],
    anafilaxia: [
      R.shaker,
      'Cardona V et al. World Allergy Organization anaphylaxis guidance 2020. World Allergy Organ J 2020;13(10):100472.',
      'Muraro A et al. EAACI guidelines: anaphylaxis (2021 update). Allergy 2022;77(2):357-377.'
    ],
    iam: [
      'Byrne RA et al. 2023 ESC Guidelines for the management of acute coronary syndromes. Eur Heart J 2023;44(38):3720-3826.',
      'Rao SV et al. 2025 ACC/AHA/ACEP/NAEMSP/SCAI Guideline for the Management of Patients With Acute Coronary Syndromes. Circulation 2025;151(13):e771-e862.',
      'Piegas LS et al. V Diretriz da Sociedade Brasileira de Cardiologia sobre Tratamento do Infarto Agudo do Miocárdio com Supradesnível do Segmento ST. Arq Bras Cardiol 2015;105(2 Supl 1):1-105.'
    ],
    avc: [
      'Prabhakaran S et al. 2026 Guideline for the Early Management of Patients With Acute Ischemic Stroke: a guideline from the AHA/ASA. Stroke 2026;57(8):e316-e436.',
      'Brasil. Ministério da Saúde. Manual de rotinas para atenção ao AVC. Brasília: MS, 2013.'
    ],
    convulsao: [
      'Glauser T et al. Evidence-based guideline: treatment of convulsive status epilepticus in children and adults — report of the Guideline Committee of the American Epilepsy Society. Epilepsy Curr 2016;16(1):48-61.',
      'Trinka E et al. A definition and classification of status epilepticus — report of the ILAE Task Force on Classification of Status Epilepticus. Epilepsia 2015;56(10):1515-1523.',
      'Kapur J et al. Randomized trial of three anticonvulsant medications for status epilepticus (ESETT). N Engl J Med 2019;381(22):2103-2113.'
    ],
    eap: [
      'McDonagh TA et al. 2021 ESC Guidelines for the diagnosis and treatment of acute and chronic heart failure. Eur Heart J 2021;42(36):3599-3726.',
      R.sbcIc,
      'Gray A et al. Noninvasive ventilation in acute cardiogenic pulmonary edema (3CPO). N Engl J Med 2008;359(2):142-151.'
    ],
    sepse: [
      'Evans L et al. Surviving Sepsis Campaign: international guidelines for management of sepsis and septic shock 2021. Crit Care Med 2021;49(11):e1063-e1143.',
      'Singer M et al. The Third International Consensus Definitions for Sepsis and Septic Shock (Sepsis-3). JAMA 2016;315(8):801-810.',
      R.pacSbpt
    ],
    pcr: [
      R.aha2025,
      R.aha2025esp,
      R.erc2025,
      'Hirsch KG et al. Part 11: Post-Cardiac Arrest Care — 2025 American Heart Association Guidelines for CPR and ECC. Circulation 2025;152(16 Suppl 2):S673-S718.'
    ],
    odontalgia: [
      'Lockhart PB et al. Evidence-based clinical practice guideline on antibiotic use for the urgent management of pulpal- and periapical-related dental pain and intraoral swelling: a report from the American Dental Association. J Am Dent Assoc 2019;150(11):906-921.',
      'Moore PA et al. Benefits and harms associated with analgesic medications used in the management of acute dental pain: an overview of systematic reviews. J Am Dent Assoc 2018;149(4):256-265.'
    ],
    faringite: [
      'Shulman ST et al. Clinical practice guideline for the diagnosis and management of group A streptococcal pharyngitis: 2012 update by the Infectious Diseases Society of America. Clin Infect Dis 2012;55(10):e86-e102.',
      'Centor RM et al. The diagnosis of strep throat in adults in the emergency room. Med Decis Making 1981;1(3):239-246.',
      R.mcisaac
    ],
    cistite: [R.idsaItu, R.eauInf],
    entorse: [
      'Stiell IG et al. Decision rules for the use of radiography in acute ankle injuries: refinement and prospective validation (Regras de Ottawa). JAMA 1993;269(9):1127-1132.',
      'Vuurberg G et al. Diagnosis, treatment and prevention of ankle sprains: update of an evidence-based clinical guideline. Br J Sports Med 2018;52(15):956.'
    ],
    urticaria: [
      'Zuberbier T et al. The international EAACI/GA²LEN/EuroGuiDerm/APAACI guideline for the definition, classification, diagnosis, and management of urticaria. Allergy 2022;77(3):734-766.',
      R.shaker
    ],
    escorpiao: [
      'Brasil. Ministério da Saúde. Manual de diagnóstico e tratamento de acidentes por animais peçonhentos. 2ª ed. Brasília: Fundação Nacional de Saúde, 2001.',
      'Brasil. Ministério da Saúde. Manual de controle de escorpiões. Brasília: MS, 2009.',
      'Brasil. Ministério da Saúde. Guia de Vigilância em Saúde. 6ª ed. Brasília: MS, 2023 (capítulo Acidentes por animais peçonhentos).'
    ],
    celulite: [
      'Stevens DL et al. Practice guidelines for the diagnosis and management of skin and soft tissue infections: 2014 update by the Infectious Diseases Society of America. Clin Infect Dis 2014;59(2):e10-e52.',
      'Raff AB, Kroshinsky D. Cellulitis: a review. JAMA 2016;316(3):325-337.'
    ],
    fratura: [
      'American Academy of Orthopaedic Surgeons. Management of Distal Radius Fractures: Evidence-Based Clinical Practice Guideline. AAOS, 2020.',
      'Lichtman DM et al. AAOS clinical practice guideline summary: treatment of distal radius fractures. J Am Acad Orthop Surg 2010;18(3):180-189.'
    ],
    colecistite: [
      'Yokoe M et al. Tokyo Guidelines 2018: diagnostic criteria and severity grading of acute cholecystitis (TG18). J Hepatobiliary Pancreat Sci 2018;25(1):41-54.',
      'Okamoto K et al. Tokyo Guidelines 2018: flowchart for the management of acute cholecystitis. J Hepatobiliary Pancreat Sci 2018;25(1):55-72.',
      'Pisano M et al. 2020 World Society of Emergency Surgery updated guidelines for the diagnosis and treatment of acute calculus cholecystitis. World J Emerg Surg 2020;15:61.'
    ],
    tvp: [
      'Wells PS et al. Evaluation of D-dimer in the diagnosis of suspected deep-vein thrombosis. N Engl J Med 2003;349(13):1227-1235.',
      R.ash2020,
      R.chest2021
    ],
    pancreatite: [
      'Banks PA et al. Classification of acute pancreatitis — 2012: revision of the Atlanta classification and definitions by international consensus. Gut 2013;62(1):102-111.',
      'Tenner S et al. American College of Gastroenterology Guidelines: management of acute pancreatitis. Am J Gastroenterol 2024;119(3):419-437.',
      'de-Madaria E et al. Aggressive or moderate fluid resuscitation in acute pancreatitis (WATERFALL). N Engl J Med 2022;387(11):989-1000.'
    ],
    obstrucao: [
      'Ten Broek RPG et al. Bologna guidelines for diagnosis and management of adhesive small bowel obstruction (ASBO): 2017 update of the evidence-based guidelines from the WSES ASBO working group. World J Emerg Surg 2018;13:24.'
    ],
    ectopica: [
      'American College of Obstetricians and Gynecologists. ACOG Practice Bulletin No. 193: Tubal ectopic pregnancy. Obstet Gynecol 2018;131(3):e91-e103.',
      'National Institute for Health and Care Excellence (NICE). Ectopic pregnancy and miscarriage: diagnosis and initial management. NICE guideline NG126, 2019 (com atualizações).',
      R.atls
    ],
    tep: [
      'Konstantinides SV et al. 2019 ESC Guidelines for the diagnosis and management of acute pulmonary embolism developed in collaboration with the ERS. Eur Heart J 2020;41(4):543-603.',
      'Wells PS et al. Derivation of a simple clinical model to categorize patients probability of pulmonary embolism. Thromb Haemost 2000;83(3):416-420.',
      R.ash2020
    ],
    pneumotorax: [
      R.btsPleura,
      'MacDuff A, Arnold A, Harvey J. Management of spontaneous pneumothorax: British Thoracic Society Pleural Disease Guideline 2010. Thorax 2010;65(Suppl 2):ii18-ii31.'
    ],
    tsv: [
      'Brugada J et al. 2019 ESC Guidelines for the management of patients with supraventricular tachycardia. Eur Heart J 2020;41(5):655-720.',
      'Appelboam A et al. Postural modification to the standard Valsalva manoeuvre for emergency treatment of supraventricular tachycardias (REVERT). Lancet 2015;386(10005):1747-1753.',
      R.aha2025
    ],
    bavt: [
      'Kusumoto FM et al. 2018 ACC/AHA/HRS Guideline on the evaluation and management of patients with bradycardia and cardiac conduction delay. Circulation 2019;140(8):e382-e482.',
      R.aha2025
    ],
    preeclampsia: [
      'American College of Obstetricians and Gynecologists. ACOG Practice Bulletin No. 222: Gestational hypertension and preeclampsia. Obstet Gynecol 2020;135(6):e237-e260.',
      'Brasil. Ministério da Saúde. Manual de gestação de alto risco. Brasília: MS, 2022.',
      'The Magpie Trial Collaborative Group. Do women with pre-eclampsia, and their babies, benefit from magnesium sulphate? The Magpie Trial. Lancet 2002;359(9321):1877-1890.'
    ],
    hda: [
      'Laine L et al. ACG Clinical Guideline: upper gastrointestinal and ulcer bleeding. Am J Gastroenterol 2021;116(5):899-917.',
      'Gralnek IM et al. Endoscopic diagnosis and management of nonvariceal upper gastrointestinal hemorrhage (NVUGIH): ESGE Guideline — update 2021. Endoscopy 2021;53(3):300-332.',
      'Villanueva C et al. Transfusion strategies for acute upper gastrointestinal bleeding. N Engl J Med 2013;368(1):11-21.',
      'HALT-IT Trial Collaborators. Effects of a high-dose 24-h infusion of tranexamic acid on death and thromboembolic events in patients with acute gastrointestinal bleeding. Lancet 2020;395(10241):1927-1936.',
      'Blatchford O, Murray WR, Blatchford M. A risk score to predict need for treatment for upper-gastrointestinal haemorrhage. Lancet 2000;356(9238):1318-1321.'
    ],
    dpoc: [
      'Global Initiative for Chronic Obstructive Lung Disease (GOLD). Global Strategy for the Diagnosis, Management, and Prevention of COPD — 2025 report.',
      'Osadnik CR et al. Non-invasive ventilation for the management of acute hypercapnic respiratory failure due to exacerbation of chronic obstructive pulmonary disease. Cochrane Database Syst Rev 2017;7:CD004104.'
    ],
    trauma: [
      R.atls,
      'Rossaint R et al. The European guideline on management of major bleeding and coagulopathy following trauma: sixth edition. Crit Care 2023;27(1):80.',
      'CRASH-2 trial collaborators. Effects of tranexamic acid on death, vascular occlusive events, and blood transfusion in trauma patients with significant haemorrhage (CRASH-2). Lancet 2010;376(9734):23-32.'
    ],
    tce: [
      R.atls,
      'Carney N et al. Guidelines for the Management of Severe Traumatic Brain Injury, Fourth Edition. Neurosurgery 2017;80(1):6-15.',
      'CRASH-3 trial collaborators. Effects of tranexamic acid on death, disability, vascular occlusive events and other morbidities in patients with acute traumatic brain injury (CRASH-3). Lancet 2019;394(10210):1713-1723.'
    ],
    intox: [
      'Eddleston M et al. Management of acute organophosphorus pesticide poisoning. Lancet 2008;371(9612):597-607.',
      'Roberts DM, Aaron CK. Management of acute organophosphorus pesticide poisoning. BMJ 2007;334(7594):629-634.'
    ],
    hipercalemia: [
      'UK Kidney Association (antiga Renal Association). Clinical practice guidelines: treatment of acute hyperkalaemia in adults, 2020.',
      'Lindner G et al. Acute hyperkalemia in the emergency department: a summary from a Kidney Disease: Improving Global Outcomes conference. Eur J Emerg Med 2020;27(5):329-337.',
      R.aha2025esp
    ],
    pnxhiper: [
      R.atls,
      R.btsPleura,
      'Laan DV et al. Chest wall thickness and decompression failure: a systematic review and meta-analysis comparing anatomic locations in needle thoracostomy. Injury 2016;47(4):797-804.'
    ]
  };
  return {
    casos,
    comum: [R.manchester],
    nota: 'As condutas do jogo simplificam estas fontes para fins didáticos. Confira sempre a versão vigente de cada diretriz e o protocolo do seu serviço. As imagens dos exames vêm de bancos didáticos abertos; autor e licença aparecem no visor de cada imagem.'
  };
})();
