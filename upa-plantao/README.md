# Plantão na UPA

Jogo 3D de navegador em que você é o médico plantonista de uma UPA 24h fictícia
(UPA 24h Vila Esperança). Visual low-poly noturno, com neblina, brilhos nas
lâmpadas, radar e textos com contorno.

## Gráficos

- Antisserrilhado, cor em sRGB com tone mapping fílmico (ACES) e resolução até 2x
  em telas de alta densidade.
- Sombras em tempo real (mapa de sombra com filtro suave) de pessoas, móveis,
  paredes e veículos, vindas de uma luz de cima. A área de sombra acompanha a
  câmera para ficar nítida.
- Personagens com peças arredondadas: cabeça, tronco afunilado, membros em
  cápsula, mãos, orelhas, cabelo com volume e sapatos com sola; rosto desenhado
  com olhos, íris, sobrancelhas, nariz e boca, e expressões de dor e olhos
  fechados. As peças de cada parte do corpo são fundidas numa malha só, para
  desenhar menos vezes por quadro.
- Carros e ambulância com carroceria arredondada, rodas com calota,
  para-choques e retrovisores; árvores com copa em tufos.
- Dois modos, na pausa (Esc): **alta qualidade** (padrão, com sombras) e
  **leves** (sem sombras e com 80% da resolução). Se o aparelho não segurar
  a qualidade alta, o jogo passa sozinho para os gráficos leves e avisa.

## Como rodar

Os arquivos são estáticos. Sirva a pasta por HTTP e abra no navegador:

```bash
cd upa-plantao && python3 -m http.server 8000
```

Depois abra <http://localhost:8000>. Abrir o `index.html` direto do disco
também funciona na maioria dos navegadores.

## Como jogar

- **W A S D**: andar. **Shift**: correr.
- Câmera: arrastar com o mouse (qualquer botão) ou **setas** para girar; roda do mouse para zoom; **C** volta a câmera para trás do médico; clique duplo prende o mouse para olhar livre (Esc solta).
- **E**: chamar o próximo paciente (na sua mesa do Consultório 1), chamar um paciente da espera, atender quem está em leito ou iniciar a RCP.
- **T**: acelerar o tempo. **Tab**: mostrar ou esconder a fila. **Esc**: limpar a busca, fechar a ficha ou pausar.
- **+ e −**: mais ou menos pacientes chegando pela porta (veja Ritmo de chegada).
- No celular: joystick à esquerda, botões **Agir** e **Correr** à direita; arrastar gira a câmera e o gesto de pinça dá zoom.

Fluxo de cada paciente: recepção → classificação de risco (Protocolo de
Manchester) → espera ou leito → atendimento na ficha (anamnese, sinais vitais,
exame físico, exames, prescrição) → conduta (diagnóstico e destino: alta,
observação ou vaga pela regulação). Cada atendimento recebe nota, com
explicação e uma pérola clínica.

Quem é chamado ao consultório ou vai para leito (sala vermelha, corredor,
observação), medicação ou sala de procedimentos vai correndo, para não segurar
o atendimento; a maca do SAMU também. Quando o SAMU é acionado, um sino aparece
à esquerda da tela com o tempo até a ambulância chegar (e fica verde enquanto o
paciente desce para o leito).

Cada paciente tem uma etiqueta sobre a cabeça com nome, idade e cor da
classificação de risco. O tempo de espera só começa a contar quando ele chega
ao lugar de atendimento: senta na espera ou na observação, ou deita na sala
vermelha.

Nas abas Exames e Prescrição há um campo de busca (aceita nome comercial,
sinônimo e sem acento, como "novalgina" ou "ultrassom"); Enter prescreve
quando sobra um resultado só. Os exames incluem laboratório, ECG, raio X,
ultrassom (POCUS/FAST, abdome, pélvico, doppler), tomografia e punção lombar.

O plantão tem 94 casos: 72 que chegam pela porta e 22 trazidos pelo SAMU. Os
47 da última rodada vão de rinossinusite, herpes-zóster, mordedura de cão
(profilaxia da raiva), vertigem posicional (manobra de Epley), epistaxe, gota,
retenção urinária, hérnia encarcerada, torção testicular, paralisia de Bell,
cauda equina, acidente com jararaca, chikungunya, leptospirose, gripe na
gestante, pneumonia grave no idoso, IAM inferior com VD, SCA sem supra,
fibrilação atrial, pericardite, AIT, abstinência alcoólica, agitação psicótica,
cocaína, abscesso periamigdaliano, hiperêmese, abortamento incompleto, TCE leve
anticoagulado, TVP distal e hemorragia subaracnoide (com punção lombar) a
emergências do SAMU: meningite meningocócica, eclâmpsia, TEP maciço, dissecção
de aorta, intoxicação por tricíclico e por opioide, grande queimado, hemotórax,
AVC hemorrágico, taquicardia ventricular instável e estado hiperglicêmico
hiperosmolar. Os que você ainda não atendeu têm prioridade no sorteio, então os
casos se repetem pouco até você passar por todos.

### Ritmo de chegada

No menu inicial, em **Chegada de pacientes pela porta**, escolha **Bem
devagar** (metade dos pacientes), **Devagar**, **Normal**, **Rápido**, **Muito
rápido** (o dobro) ou **Automático**. No automático o jogo acompanha o seu
ritmo: com a espera vazia chegam mais pacientes, e quando ela enche a chegada
freia. Dá para mudar no meio do plantão, na pausa ou com as teclas **+** e
**−**; a mudança vale já para o próximo paciente. Num meio plantão sem ninguém
atendido chegam cerca de 5 pacientes no bem devagar, 9 no normal e 17 no muito
rápido. As emergências do SAMU não mudam com o ritmo. O jogo guarda a escolha.

A prescrição tem 108 itens: soros (SF 0,9%, Ringer lactato, SG 5%), analgesia,
cardiovascular, antibióticos (amoxicilina, azitromicina, claritromicina,
levofloxacino, cefalexina, ceftriaxona e outros), metabólico, neurológico,
drogas de intubação (etomidato, cetamina, propofol, midazolam, fentanil,
succinilcolina, rocurônio), trombolíticos (tenecteplase e alteplase),
nitroprussiato, colchicina, aciclovir, vacina antirrábica, nimodipina, soro
antibotrópico e procedimentos (tamponamento nasal, manobra de Epley, sondagem
vesical, drenagem de abscesso e curativo, entre outros).

Na **sala vermelha** a equipe está no leito: o botão vira **Dar agora** e a
medicação entra na hora. Nas outras salas a enfermagem leva poucos minutos.
Cada item aplicado tem resposta imediata conforme o quadro: o paciente melhora,
melhora em parte, não muda ou piora (por exemplo, ventilação não invasiva num
pneumotórax hipertensivo derruba a pressão). A resposta aparece embaixo do
item, com os sinais antes e depois. Os leitos da sala vermelha e da observação
têm monitor ao vivo, e a ficha mostra PA, FC, SpO₂ e FR no cabeçalho.

## Procedimentos do médico

Procedimentos do médico (intubação, sutura, drenagem torácica, punção de
alívio, cardioversão, manobra vagal, marcapasso) são feitos por você, não pela
enfermagem. Na prescrição eles têm o botão **Fazer agora**: o procedimento é
feito na hora, no leito em que o paciente está, e o relógio avança pelo tempo
que ele leva. A resposta do paciente aparece embaixo do item, como nas
medicações.

Pacientes graves pioram com o tempo e podem parar. A parada abre o minijogo de
reanimação: compressões no ritmo (Espaço), análise de ritmo a cada ciclo,
choque, adrenalina e amiodarona.

## Imagens dos exames

Raio-X, ultrassom, POCUS, Doppler e tomografia saem com imagem, além do laudo.
Quando o resultado fica pronto, a aba **Exames** mostra miniaturas; toque numa
delas para ampliar. No visor, as setas trocam de imagem e **Mostrar achados**
marca em amarelo o sinal de cada doença, com seta ou contorno. Esc ou o X
fecham o visor e voltam para a ficha.

**Imagens reais.** Sempre que há uma imagem didática aberta e fiel ao caso, o
visor mostra um exame real de outro paciente, tirado de bancos catalogados por
profissionais: o [Open-i](https://openi.nlm.nih.gov/) da Biblioteca Nacional de
Medicina dos EUA (casos do **MedPix®** com os achados do radiologista, a coleção
de radiografias de tórax da **Indiana University** com o laudo do radiologista e
figuras de artigos do **PubMed Central**) e o **Wikimedia Commons**. Abaixo do
laudo do caso aparece a descrição original da imagem, traduzida, e embaixo o
autor, o banco (com link) e a licença. Os laudos dos casos foram ajustados para
bater com essas imagens (lado, tamanho e sinais).

São 42 imagens reais: pneumonia, consolidação no leito, derrame, edema agudo
(asa de borboleta), DPOC, pneumotórax hipertensivo, obstrução intestinal em pé e
deitado, fratura de Colles em PA e perfil, TC de crânio normal, hematoma
extradural em lente biconvexa, AVC com artéria cerebral média hiperdensa e
perda da fita insular, hematoma intraparenquimatoso no tálamo, hemorragia
subaracnoide nas cisternas e fissuras, TC de
apendicite, pancreatite e laceração de baço, ultrassom de apendicite
(longitudinal e em alvo), dengue (parede da vesícula, líquido livre e derrame),
gravidez ectópica com anel de fogo, cálculo na junção ureterovesical, ultrassom
pulmonar (sinal da praia, linhas A, linhas B e consolidação com broncograma) e
Doppler venoso (veia femoral normal que se achata na compressão, TVP da femoral
comum que não colapsa e fica sem fluxo, trombo na veia poplítea ao Doppler
colorido e trombose das veias tibiais posteriores).

Quando não há imagem real boa para a vista (modo M, eixo curto do coração,
útero gravídico, hemotórax no raio-X e algumas outras), o jogo mostra a ilustração que ele mesmo
desenha, marcada como **Ilustração** nos créditos. O Radiopaedia bloqueia
download automático, por isso não entrou.

### Créditos e licenças das imagens

As imagens são de uso pessoal e didático, sem fins comerciais, como pedem as
licenças NC. As de licença ND (MedPix, Indiana University e o artigo das veias
tibiais) foram apenas redimensionadas; painéis de figuras CC BY e CC BY-NC-SA
foram recortados (e, na veia normal, postos lado a lado), como indica a tabela.

| Arquivo | Vista | Autor | Banco | Licença |
| --- | --- | --- | --- | --- |
| `rx_colles_m0` | Punho · PA | MedPix®, caso MPX1572 · Shogan PJS | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX1572_synpic38125&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `rx_colles_m1` | Punho · perfil | MedPix®, caso MPX1572 · Shogan PJS | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX1572_synpic38124&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `rx_derr_o1` | Tórax · PA | Indiana University / Indiana Network for Patient Care | [Open-i (NLM) · Indiana University Chest X-ray Collection](https://openi.nlm.nih.gov/detailedresult?img=CXR3451_IM-1674-1001&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `rx_dpoc_o1` | Tórax · PA | Indiana University / Indiana Network for Patient Care | [Open-i (NLM) · Indiana University Chest X-ray Collection](https://openi.nlm.nih.gov/detailedresult?img=CXR3995_IM-2046-1001&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `rx_eap` | Tórax · AP | Hellerhoff | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Schmetterlingsoedem_bei_kardialer_Dekompensation_64W_-_CR_ap_-_001.jpg) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `rx_normal` | Tórax · PA | Mikael Häggström | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Normal_posteroanterior_(PA)_chest_radiograph_(X-ray).jpg) | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `rx_pac_o6` | Tórax · PA | Indiana University / Indiana Network for Patient Care | [Open-i (NLM) · Indiana University Chest X-ray Collection](https://openi.nlm.nih.gov/detailedresult?img=CXR3108_IM-1457-1001&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `rx_pnxh_o` | Tórax · AP no leito | MedPix®, caso MPX2299 · O'Connor BMO | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX2299_synpic45682&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `rx_sepse_o` | Tórax · AP no leito | Indiana University / Indiana Network for Patient Care | [Open-i (NLM) · Indiana University Chest X-ray Collection](https://openi.nlm.nih.gov/detailedresult?img=CXR808_IM-2341-2001&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `rxa_sbo_m1` | Abdome · em pé | MedPix®, caso MPX1419 · Shogan PJS | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX1419_synpic43431&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `rxa_sbo_m2` | Abdome · deitado (AP) | MedPix®, caso MPX1419 · Shogan PJS | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX1419_synpic43432&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `tc_apend_o` | TC de abdome · fossa ilíaca D | MedPix®, caso MPX1081 · Patterson RAP | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX1081_synpic24311&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `tc_avc_a` | TC de crânio · artéria cerebral média | Nambiar VK et al. | [Open-i (NLM) · PubMed Central PMC5470155](https://openi.nlm.nih.gov/detailedresult?img=PMC5470155_AIAN-20-161-g001&req=4) | [CC BY-NC-SA 4.0 · recortada](https://creativecommons.org/licenses/by-nc-sa/4.0/) |
| `tc_baco_o` | TC de abdome · baço | MedPix®, caso MPX1844 · Herzog LBH | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX1844_synpic20208&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `tc_crn_m3` | TC de crânio · fossa posterior | MedPix®, caso MPX2388 · Sloan DMS | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX2388_synpic34942&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `tc_crn_m4` | TC de crânio · supratentorial | MedPix®, caso MPX2388 · Sloan DMS | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX2388_synpic34943&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `tc_edh_d1` | TC de crânio · corte temporal | MedPix®, caso MPX2427 · Kinn ENK | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX2427_synpic4860&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `tc_edh_d2` | TC de crânio · corte mais alto | MedPix®, caso MPX2427 · Kinn ENK | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX2427_synpic4861&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `tc_hic_m0` | TC de crânio · hematoma intraparenquimatoso | MedPix®, caso MPX1754 · Talise PT | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX1754_synpic51420&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `tc_hsa_m1` | TC de crânio · fissuras | MedPix®, caso MPX1397 · Gage KG | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX1397_synpic31412&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `tc_hsa_m3` | TC de crânio · cisternas da base | MedPix®, caso MPX1397 · Gage KG | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX1397_synpic31411&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `tc_panc_o0` | TC de abdome · pâncreas | MedPix®, caso MPX2373 · Galifianakis AG | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX2373_synpic40313&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `tc_ribbon` | TC de crânio · ínsula (núcleos da base) | Shazia Mirza e Sankalp Gokhale | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:CT_of_insular_ribbon_sign.png) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |
| `us_apend_o0` | Fossa ilíaca D · longitudinal | MedPix®, caso MPX1753 · Shogan PJS | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX1753_synpic48025&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `us_apend_o1` | Fossa ilíaca D · transversal | MedPix®, caso MPX1753 · Shogan PJS | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX1753_synpic48026&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `us_cons_p0` | Pulmão · consolidação | Mongodi S et al. (2022) | [Open-i (NLM) · PubMed Central PMC9181291](https://openi.nlm.nih.gov/detailedresult?img=PMC9181291_jcm-11-03001-g001&req=4) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `us_dng_p0` | Pelve · fundo de saco | Santhosh VR et al. (2014) | [Open-i (NLM) · PubMed Central PMC3988603](https://openi.nlm.nih.gov/detailedresult?img=PMC3988603_JCIS-4-14-g003&req=4) | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) |
| `us_dng_p7` | Vesícula biliar | Santhosh VR et al. (2014) | [Open-i (NLM) · PubMed Central PMC3988603](https://openi.nlm.nih.gov/detailedresult?img=PMC3988603_JCIS-4-14-g002&req=4) | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) |
| `us_dng_p8` | Base D · derrame | Santhosh VR et al. (2014) | [Open-i (NLM) · PubMed Central PMC3988603](https://openi.nlm.nih.gov/detailedresult?img=PMC3988603_JCIS-4-14-g004&req=4) | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) |
| `us_ect_o10` | Anexo D · transvaginal | MedPix®, caso MPX2259 · Yu VYY | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX2259_synpic50689&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `us_ect_o11` | Anexo D · Doppler colorido | MedPix®, caso MPX2259 · Yu VYY | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX2259_synpic50690&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `us_ect_o6` | Útero · transvaginal | MedPix®, caso MPX2259 · Yu VYY | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX2259_synpic50685&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `us_juv_p0` | Bexiga · junção ureterovesical | Yang T et al. (2025) | [Open-i (NLM) · PubMed Central PMC12374378](https://openi.nlm.nih.gov/detailedresult?img=PMC12374378_12894_2025_1890_Fig1_HTML&req=4) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `us_lus_A` | Pulmão · modo B | Hsu NC et al. (2024) | [Open-i (NLM) · PubMed Central PMC11674558](https://openi.nlm.nih.gov/detailedresult?img=PMC11674558_diagnostics-14-02799-g002&req=4) | [CC BY 4.0 · recortada](https://creativecommons.org/licenses/by/4.0/) |
| `us_lus_B` | Pulmão · linhas B | Hsu NC et al. (2024) | [Open-i (NLM) · PubMed Central PMC11674558](https://openi.nlm.nih.gov/detailedresult?img=PMC11674558_diagnostics-14-02799-g002&req=4) | [CC BY 4.0 · recortada](https://creativecommons.org/licenses/by/4.0/) |
| `us_lus_E` | Pulmão · consolidação | Hsu NC et al. (2024) | [Open-i (NLM) · PubMed Central PMC11674558](https://openi.nlm.nih.gov/detailedresult?img=PMC11674558_diagnostics-14-02799-g002&req=4) | [CC BY 4.0 · recortada](https://creativecommons.org/licenses/by/4.0/) |
| `us_pop_k` | V. poplítea D · Doppler e compressão | Cm C, George MA | [Open-i (NLM) · PubMed Central PMC5040579](https://openi.nlm.nih.gov/detailedresult?img=PMC5040579_JOCR-6-72-g002&req=4) | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) |
| `us_praia_p1` | Pulmão · modo M | Hussein L et al. (2019) | [Open-i (NLM) · PubMed Central PMC6937355](https://openi.nlm.nih.gov/detailedresult?img=PMC6937355_13089_2019_150_Fig4_HTML&req=4) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `us_ptv_t` | Vv. tibiais posteriores E · compressão | Swanson E (2020) | [Open-i (NLM) · PubMed Central PMC7209830](https://openi.nlm.nih.gov/detailedresult?img=PMC7209830_gox-8-e2803-g001&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `us_tvp_b` | V. femoral comum E · sem e com compressão | Tian En Jason T et al. (2020) | [Open-i (NLM) · PubMed Central PMC7267864](https://openi.nlm.nih.gov/detailedresult?img=PMC7267864_CRIM2020-2324637.002&req=4) | [CC BY 4.0 · recortada](https://creativecommons.org/licenses/by/4.0/) |
| `us_tvp_c` | V. femoral comum E · Doppler colorido | Tian En Jason T et al. (2020) | [Open-i (NLM) · PubMed Central PMC7267864](https://openi.nlm.nih.gov/detailedresult?img=PMC7267864_CRIM2020-2324637.002&req=4) | [CC BY 4.0 · recortada](https://creativecommons.org/licenses/by/4.0/) |
| `us_veia_n2` | V. femoral · sem e com compressão | Kumar A et al. | [Open-i (NLM) · PubMed Central PMC5520589](https://openi.nlm.nih.gov/detailedresult?img=PMC5520589_JOACP-33-181-g001&req=4) | [CC BY-NC-SA 4.0 · recortada](https://creativecommons.org/licenses/by-nc-sa/4.0/) |

## Referências dos casos

Ao finalizar um atendimento, o resultado termina com **Referências e diretrizes
deste caso**: as diretrizes e os artigos que embasam o diagnóstico e a conduta
(SBPT, SBC, Ministério da Saúde, AHA, ESC, IDSA, WSES, ATLS, GINA, GOLD, Tokyo
Guidelines, ACOG e outros), mais o Sistema Manchester de Classificação de Risco.
O jogo lembra se você deixou a lista aberta ou fechada. A RCP também mostra as
suas referências. As listas ficam em `js/referencias.js` e `js/referencias2.js`.

## Arquivos

| Arquivo | Conteúdo |
| --- | --- |
| `index.html` | Página, HUD, ficha, modais e estilos |
| `js/casos.js` | 47 casos clínicos, 24 exames (inclusive imagem), 95 medicações e procedimentos e protocolo de Manchester |
| `js/casos2.js` | Mais 47 casos (36 pela porta e 11 do SAMU), a punção lombar e 13 medicações e procedimentos |
| `js/base.js` | Utilidades, som sintetizado (WebAudio), renderizador, luzes e sombras, peças arredondadas, mapa em grade, colisão e caminho (A*) |
| `js/mundo.js` | Prédio, mobília, rua, comércio, céu, letreiros e mapa do radar |
| `js/pessoas.js` | Personagens articulados com peças arredondadas, rosto, poses, marcadores e veículos |
| `js/referencias.js` | Referências e diretrizes de cada caso, mostradas no fim do resultado |
| `js/referencias2.js` | Referências dos casos de `casos2.js` |
| `js/exames_reais.js` | Catálogo das imagens reais: arquivo, créditos, licença, descrição original traduzida, achados marcados e quais casos usam cada imagem |
| `img/exames/` | Imagens reais dos exames (até 1000 px) e miniaturas em `mini/` |
| `js/imagens.js` | Escolha entre imagem real e ilustração, desenho das ilustrações (raio-X, tomografia, ultrassom, modo M e Doppler), achados e miniaturas |
| `js/clinica.js` | Chegada dos pacientes no ritmo escolhido, fluxo dos pacientes, piora, resposta imediata ao tratamento, ficha, visor de imagens, avaliação e pontuação |
| `js/rcp.js` | Minijogo de RCP |
| `js/atores.js` | Pacientes e equipe em 3D, ambulância com sirene e trânsito |
| `js/jogo.js` | Laço principal, câmera, controles, HUD e telas |
| `vendor/three.min.js` | three.js 0.149.0 (MIT), ver `vendor/VERSIONS.txt` |

O progresso de um plantão não é salvo entre visitas; o navegador guarda só o
recorde, as preferências (personagem, ritmo de chegada, som e qualidade gráfica) e quais casos
você já atendeu.

## Aviso

Jogo educativo. Pacientes, nomes e unidade são fictícios, e as condutas são
simplificações de protocolos usuais no Brasil. Não substitui protocolos
institucionais nem avaliação médica real.
