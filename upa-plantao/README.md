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
- **Tema das janelas** (no menu inicial e na pausa): automático (segue o tema
  claro ou escuro do aparelho), claro ou escuro. Vale para a ficha do paciente,
  os resultados, o fim do plantão e o painel de desempenho, que tem o mesmo
  botão no topo. Fica guardado no navegador. A tela da reanimação continua
  escura, como um monitor.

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
- **E**: atender o paciente à sua frente onde ele estiver (entrando pela porta, no balcão da recepção, na triagem, na sala de espera, a caminho de um leito ou na maca do SAMU), chamar o próximo paciente (na sua mesa do Consultório 1) ou iniciar a RCP.
- **Q**: encaminhar o paciente à sua frente direto a outro setor: Consultório 1, Sala vermelha, maca do corredor, Observação ou Medicação (escolha com **1** a **6**; o menu mostra quantos lugares estão livres). Na maca do SAMU, escolhe o leito.
- **T**: acelerar o tempo. **Tab**: mostrar ou esconder a fila. **Esc**: limpar a busca, fechar a ficha ou pausar.
- **+ e −**: mais ou menos pacientes chegando pela porta (veja Ritmo de chegada).
- No celular: joystick à esquerda, botões **Agir**, **Levar** (encaminhar) e **Correr** à direita; arrastar gira a câmera e o gesto de pinça dá zoom.

Fluxo de cada paciente: recepção → classificação de risco (Protocolo de
Manchester) → espera ou leito → atendimento na ficha (anamnese, sinais vitais,
exame físico, exames, prescrição) → conduta (diagnóstico e destino: alta,
observação ou vaga pela regulação). Cada atendimento recebe nota, com
explicação e uma pérola clínica.

**Atendimento sem fila obrigatória.** Ninguém precisa sentar na recepção para
ser atendido. Chegue perto de quem acabou de entrar, está no balcão ou na
triagem: **E** atende ali mesmo (você faz a classificação de risco na hora e o
paciente para onde está) e **Q** manda direto ao setor certo, sem passar pela
fila. Ao fechar a ficha de quem foi atendido fora de um local de atendimento,
ele segue sozinho: grave vai para leito, quem tem exame ou medicação pendente
vai para a Medicação e o resto aguarda reavaliação na espera (de onde **E**
reabre a ficha). Quem está andando até o consultório ou até um leito também
pode ser atendido no caminho.

**SAMU atendido na maca.** Assim que a ambulância chega ao pátio, o paciente
já pode ser atendido na maca, antes de chegar ao leito: a ficha abre, o
monitor do SAMU mostra os sinais vitais e a medicação é dada na hora, como na
sala vermelha. **Q** troca o leito de destino. Se não houver leito livre, a
maca espera no corredor e sobe sozinha para o primeiro leito que vagar. Quem
chega em parada segue com o SAMU fazendo RCP até o leito, onde começa o código
azul.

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
ultrassom (POCUS/FAST, abdome, pélvico, doppler), tomografia, angiotomografia
de tórax (aorta e artérias pulmonares) e punção lombar.

**Exames pedidos no topo.** Como em **Prescrito neste atendimento**, tudo o que
você pediu fica no alto da aba Exames: primeiro **Resultados** (o mais recente em
cima, com o laudo e as imagens) e depois **Aguardando resultado** (com quantos
minutos faltam). O resto do catálogo vem abaixo, sem repetir o que já foi pedido,
e a lista não pula quando você pede um exame. Se há resultado novo, a ficha já
abre na aba Exames.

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

**Causas reversíveis (5 H e 5 T).** Ao lado do monitor fica o quadro das causas,
com a história, os antecedentes e a temperatura do paciente. Para procurar a
causa há o **POCUS na pausa** (só na checagem de ritmo) e a **gasometria com
eletrólitos**. Cada causa tem o seu botão de correção: IOT com O₂ (hipóxia),
volume ou sangue (hipovolemia), bicarbonato (acidose), cálcio com insulina e
glicose ou KCl com magnésio (potássio), aquecimento (hipotermia), descompressão
com dreno (pneumotórax), pericardiocentese (tamponamento), antídotos (naloxona,
bicarbonato no tricíclico, atropina no organofosforado, glicose na insulina,
hidroxocobalamina no cianeto), trombolítico (TEP) e reperfusão após o retorno
da circulação (IAM). Os 47 casos vermelhos e laranjas que podem parar têm a sua
causa (`js/causas_pcr.js`). Corrigir a causa certa aumenta muito a chance de
retorno da circulação; quando a causa é decisiva (pneumotórax hipertensivo,
tamponamento, TEP, hipercalemia, hemorragia, intoxicação), sem corrigi-la o
retorno é improvável. Procedimento invasivo ou remédio sem indicação é erro na
hora (pericardiocentese sem derrame, trombolítico no trauma), e tratar às
cegas tira pontos no fim. O resultado diz qual era a causa e como se corrige.

## Painel de desempenho e lista de estudos

A passagem de plantão mostra os temas para estudar e dois botões:
**Abrir painel de desempenho** e **Copiar lista de estudos**. O painel
(`painel.html`) abre em outra aba com:

- os números do plantão e o desempenho por área: diagnóstico, medicações e
  exames essenciais, destino, tempo de espera, condutas perigosas, exames
  desnecessários e decisões na reanimação;
- a nota média por cor da classificação de risco;
- cada atendimento, óbito e evasão com tudo o que foi acertado (✓) e errado
  (✕), a pérola clínica e as referências, com filtros;
- as reanimações, com a causa reversível de cada uma;
- a **lista de estudos**: um tema por caso com erro (e pela reanimação, pela
  fila ou pela evasão), do mais urgente para o menos urgente, com o porquê,
  a explicação, a conduta esperada, os diferenciais e o que ler. Dá para copiar
  a lista inteira ou um tema e colar onde quiser, ou baixar em `.txt`.

Os últimos 8 plantões ficam salvos só no navegador (há um botão para apagar).
Sem armazenamento disponível, o link do painel leva os dados no próprio endereço.

## Imagens dos exames

Raio-X, ultrassom, POCUS, Doppler e tomografia saem com o laudo e, quando há uma
imagem real que combine com o caso, com a imagem.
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

São 67 imagens reais: pneumonia, consolidação no leito, derrame, edema agudo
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
colorido e trombose das veias tibiais posteriores). Na décima primeira rodada
entraram: hemotórax com fraturas de costelas no raio-X no leito, pneumotórax
volumoso, hiperinsuflação na asma, derrame pericárdico na pericardite (eixo longo
e 4 câmaras), VD dilatado com septo em “D” na TEP, sinal da estratosfera no modo M,
veia cava colapsável (dengue e sepse) e pletórica (EAP e TEP) no modo M,
colecistite no ultrassom e na TC, vesícula normal, cálculo de 6 mm no ureter
distal esquerdo com hidronefrose na TC e obstrução de delgado na TC. Na décima
segunda rodada entrou o raio-X de tornozelo normal da entorse, em frente,
perfil e mortise (rotação interna de 15°), de um homem de 24 anos com dor
depois de uma entorse. Na décima terceira rodada entrou a dissecção de aorta:
raio-X com mediastino superior alargado, ecocardiograma com o flap na aorta
ascendente e o jato de insuficiência aórtica, e a nova angiotomografia de tórax
com o flap na aorta ascendente, o flap seguindo pela descendente e o derrame
pericárdico.

**Só imagem real, nada desenhado.** O jogo não desenha mais nenhuma imagem.
Quando não há imagem real aberta que combine com o achado do caso, o exame
mostra só o laudo, sem miniatura. Ficam só com o laudo, por enquanto: ultrassom
do hemotórax, FAST positivo (trauma e ectópica), raio-X das costelas no trauma,
ultrassom dos rins (pielonefrite e cólica) e do pâncreas, gestação de 9 semanas
e biometria fetal, raio-X de mão e de abdome normais, TC de
abdome normal, pelve masculina e angiotomografia da TEP. O Radiopaedia bloqueia download automático,
por isso não entrou.

### Créditos e licenças das imagens

As imagens são de uso didático, sem fins comerciais, como pedem as licenças
NC: dá para mandar o jogo aos colegas, mas não para cobrar por ele. As de licença ND (MedPix, Indiana University e os artigos CC BY-NC-ND) foram
apenas redimensionadas; painéis de figuras CC BY e CC BY-NC-SA foram recortados (e, na veia normal, postos lado a lado), como indica a tabela.

| Arquivo | Vista | Autor | Banco | Licença |
| --- | --- | --- | --- | --- |
| `rx_ad_h` | Tórax · PA | J. Heuser | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:AoDiss_ChestXRay.jpg) | [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |
| `rx_asma_w` | Tórax · PA | O'Dea | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Chest_x-ray_-_posteroanterior_view.jpg) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| `rx_colles_m0` | Punho · PA | MedPix®, caso MPX1572 · Shogan PJS | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX1572_synpic38125&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `rx_colles_m1` | Punho · perfil | MedPix®, caso MPX1572 · Shogan PJS | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX1572_synpic38124&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `rx_derr_o1` | Tórax · PA | Indiana University / Indiana Network for Patient Care | [Open-i (NLM) · Indiana University Chest X-ray Collection](https://openi.nlm.nih.gov/detailedresult?img=CXR3451_IM-1674-1001&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `rx_dpoc_o1` | Tórax · PA | Indiana University / Indiana Network for Patient Care | [Open-i (NLM) · Indiana University Chest X-ray Collection](https://openi.nlm.nih.gov/detailedresult?img=CXR3995_IM-2046-1001&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `rx_eap` | Tórax · AP | Hellerhoff | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Schmetterlingsoedem_bei_kardialer_Dekompensation_64W_-_CR_ap_-_001.jpg) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `rx_htx_k` | Tórax · AP no leito | Kim KT, Chang SW (2019) | [Open-i (NLM) · PubMed Central PMC6911856](https://openi.nlm.nih.gov/detailedresult?img=PMC6911856_gr1&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `rx_normal` | Tórax · PA | Mikael Häggström | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Normal_posteroanterior_(PA)_chest_radiograph_(X-ray).jpg) | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `rx_pac_o6` | Tórax · PA | Indiana University / Indiana Network for Patient Care | [Open-i (NLM) · Indiana University Chest X-ray Collection](https://openi.nlm.nih.gov/detailedresult?img=CXR3108_IM-1457-1001&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `rx_pnx_w` | Tórax · PA | Hellerhoff | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:09-01-Pneumothorax.png) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| `rx_pnxh_o` | Tórax · AP no leito | MedPix®, caso MPX2299 · O'Connor BMO | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX2299_synpic45682&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `rx_sepse_o` | Tórax · AP no leito | Indiana University / Indiana Network for Patient Care | [Open-i (NLM) · Indiana University Chest X-ray Collection](https://openi.nlm.nih.gov/detailedresult?img=CXR808_IM-2341-2001&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `rx_tz_f` | Tornozelo E · frente | Mikael Häggström | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:X-ray_of_normal_ankle_-_frontal.jpg) | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `rx_tz_m` | Tornozelo E · mortise (rotação interna de 15°) | Mikael Häggström | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:X-ray_of_normal_ankle_-_15_degrees_internal_rotation.jpg) | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `rx_tz_p` | Tornozelo E · perfil | Mikael Häggström | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:X-ray_of_normal_ankle_-_lateral.jpg) | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `rxa_sbo_m1` | Abdome · em pé | MedPix®, caso MPX1419 · Shogan PJS | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX1419_synpic43431&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `rxa_sbo_m2` | Abdome · deitado (AP) | MedPix®, caso MPX1419 · Shogan PJS | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX1419_synpic43432&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `tc_ad_a` | Angio-TC de tórax · ascendente e descendente | James Heilman, MD | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:TypeAdissection.png) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| `tc_ad_h` | Angio-TC de tórax · aorta ascendente | James Heilman, MD | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:DissectionCT.png) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| `tc_ad_p` | Angio-TC de tórax · derrame pericárdico | James Heilman, MD | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Dissection2018WithPericardial.jpg) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `tc_apend_o` | TC de abdome · fossa ilíaca D | MedPix®, caso MPX1081 · Patterson RAP | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX1081_synpic24311&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `tc_avc_a` | TC de crânio · artéria cerebral média | Nambiar VK et al. | [Open-i (NLM) · PubMed Central PMC5470155](https://openi.nlm.nih.gov/detailedresult?img=PMC5470155_AIAN-20-161-g001&req=4) | [CC BY-NC-SA 4.0 · recortada](https://creativecommons.org/licenses/by-nc-sa/4.0/) |
| `tc_baco_o` | TC de abdome · baço | MedPix®, caso MPX1844 · Herzog LBH | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX1844_synpic20208&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `tc_col_m` | TC de abdome · vesícula | MedPix®, caso MPX2131 · Vojta LRV | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX2131_synpic27160&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `tc_crn_m3` | TC de crânio · fossa posterior | MedPix®, caso MPX2388 · Sloan DMS | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX2388_synpic34942&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `tc_crn_m4` | TC de crânio · supratentorial | MedPix®, caso MPX2388 · Sloan DMS | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX2388_synpic34943&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `tc_edh_d1` | TC de crânio · corte temporal | MedPix®, caso MPX2427 · Kinn ENK | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX2427_synpic4860&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `tc_edh_d2` | TC de crânio · corte mais alto | MedPix®, caso MPX2427 · Kinn ENK | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX2427_synpic4861&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `tc_hic_m0` | TC de crânio · hematoma intraparenquimatoso | MedPix®, caso MPX1754 · Talise PT | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX1754_synpic51420&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `tc_hsa_m1` | TC de crânio · fissuras | MedPix®, caso MPX1397 · Gage KG | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX1397_synpic31412&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `tc_hsa_m3` | TC de crânio · cisternas da base | MedPix®, caso MPX1397 · Gage KG | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX1397_synpic31411&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `tc_panc_o0` | TC de abdome · pâncreas | MedPix®, caso MPX2373 · Galifianakis AG | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX2373_synpic40313&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `tc_ribbon` | TC de crânio · ínsula (núcleos da base) | Shazia Mirza e Sankalp Gokhale | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:CT_of_insular_ribbon_sign.png) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |
| `tc_sbo_p` | TC de abdome · coronal (alças) | Chan DL et al. (2017) | [Open-i (NLM) · PubMed Central PMC5742011](https://openi.nlm.nih.gov/detailedresult?img=PMC5742011_gr1&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `tc_uret_m0` | TC sem contraste · pelve | MedPix®, caso MPX1689 · Tillman BGT | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX1689_synpic48728&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `tc_uret_m2` | TC sem contraste · coronal (rins) | MedPix®, caso MPX1689 · Tillman BGT | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX1689_synpic48730&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `us_ad_p1` | Ecocardiograma · paraesternal eixo longo | Solhjoo M, Swarup S, Makaryus AN (2019) | [Open-i (NLM) · PubMed Central PMC6881564](https://openi.nlm.nih.gov/detailedresult?img=PMC6881564_CRIRA2019-6545472.004&req=4) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `us_ad_p2` | Ecocardiograma · Doppler colorido | Solhjoo M, Swarup S, Makaryus AN (2019) | [Open-i (NLM) · PubMed Central PMC6881564](https://openi.nlm.nih.gov/detailedresult?img=PMC6881564_CRIRA2019-6545472.005&req=4) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `us_apend_o0` | Fossa ilíaca D · longitudinal | MedPix®, caso MPX1753 · Shogan PJS | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX1753_synpic48025&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `us_apend_o1` | Fossa ilíaca D · transversal | MedPix®, caso MPX1753 · Shogan PJS | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX1753_synpic48026&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `us_col_m` | Vesícula biliar · colo | MedPix®, caso MPX1707 · Sutcliffe JBS | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX1707_synpic21450&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `us_cons_p0` | Pulmão · consolidação | Mongodi S et al. (2022) | [Open-i (NLM) · PubMed Central PMC9181291](https://openi.nlm.nih.gov/detailedresult?img=PMC9181291_jcm-11-03001-g001&req=4) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `us_dng_p0` | Pelve · fundo de saco | Santhosh VR et al. (2014) | [Open-i (NLM) · PubMed Central PMC3988603](https://openi.nlm.nih.gov/detailedresult?img=PMC3988603_JCIS-4-14-g003&req=4) | [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/) |
| `us_dng_p7` | Vesícula biliar | Santhosh VR et al. (2014) | [Open-i (NLM) · PubMed Central PMC3988603](https://openi.nlm.nih.gov/detailedresult?img=PMC3988603_JCIS-4-14-g002&req=4) | [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/) |
| `us_dng_p8` | Base D · derrame | Santhosh VR et al. (2014) | [Open-i (NLM) · PubMed Central PMC3988603](https://openi.nlm.nih.gov/detailedresult?img=PMC3988603_JCIS-4-14-g004&req=4) | [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/) |
| `us_ect_o10` | Anexo D · transvaginal | MedPix®, caso MPX2259 · Yu VYY | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX2259_synpic50689&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `us_ect_o11` | Anexo D · Doppler colorido | MedPix®, caso MPX2259 · Yu VYY | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX2259_synpic50690&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `us_ect_o6` | Útero · transvaginal | MedPix®, caso MPX2259 · Yu VYY | [Open-i (NLM) · MedPix®](https://openi.nlm.nih.gov/detailedresult?img=MPX2259_synpic50685&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `us_estrat_l` | Pulmão · modo B e modo M | Lichtenstein DA, Mauriat P (2012) | [Open-i (NLM) · PubMed Central PMC3522086](https://openi.nlm.nih.gov/detailedresult?img=PMC3522086_CPR-8-217_F7&req=4) | [CC BY 2.5](https://creativecommons.org/licenses/by/2.5/) |
| `us_juv_p0` | Bexiga · junção ureterovesical | Yang T et al. (2025) | [Open-i (NLM) · PubMed Central PMC12374378](https://openi.nlm.nih.gov/detailedresult?img=PMC12374378_12894_2025_1890_Fig1_HTML&req=4) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `us_lus_A` | Pulmão · modo B | Hsu NC et al. (2024) | [Open-i (NLM) · PubMed Central PMC11674558](https://openi.nlm.nih.gov/detailedresult?img=PMC11674558_diagnostics-14-02799-g002&req=4) | [CC BY 4.0 · recortada](https://creativecommons.org/licenses/by/4.0/) |
| `us_lus_B` | Pulmão · linhas B | Hsu NC et al. (2024) | [Open-i (NLM) · PubMed Central PMC11674558](https://openi.nlm.nih.gov/detailedresult?img=PMC11674558_diagnostics-14-02799-g002&req=4) | [CC BY 4.0 · recortada](https://creativecommons.org/licenses/by/4.0/) |
| `us_lus_E` | Pulmão · consolidação | Hsu NC et al. (2024) | [Open-i (NLM) · PubMed Central PMC11674558](https://openi.nlm.nih.gov/detailedresult?img=PMC11674558_diagnostics-14-02799-g002&req=4) | [CC BY 4.0 · recortada](https://creativecommons.org/licenses/by/4.0/) |
| `us_peri_4` | Coração · apical 4 câmaras | Ozkan H et al. (2013) | [Open-i (NLM) · PubMed Central PMC3732623](https://openi.nlm.nih.gov/detailedresult?img=PMC3732623_CRIM.RHEUMATOLOGY2013-985914.003&req=4) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| `us_peri_l` | Coração · paraesternal eixo longo | Ozkan H et al. (2013) | [Open-i (NLM) · PubMed Central PMC3732623](https://openi.nlm.nih.gov/detailedresult?img=PMC3732623_CRIM.RHEUMATOLOGY2013-985914.002&req=4) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| `us_pop_k` | V. poplítea D · Doppler e compressão | Cm C, George MA | [Open-i (NLM) · PubMed Central PMC5040579](https://openi.nlm.nih.gov/detailedresult?img=PMC5040579_JOCR-6-72-g002&req=4) | [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/) |
| `us_praia_p1` | Pulmão · modo M | Hussein L et al. (2019) | [Open-i (NLM) · PubMed Central PMC6937355](https://openi.nlm.nih.gov/detailedresult?img=PMC6937355_13089_2019_150_Fig4_HTML&req=4) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `us_ptv_t` | Vv. tibiais posteriores E · compressão | Swanson E (2020) | [Open-i (NLM) · PubMed Central PMC7209830](https://openi.nlm.nih.gov/detailedresult?img=PMC7209830_gox-8-e2803-g001&req=4) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |
| `us_tep_4` | Coração · apical 4 câmaras | Hama Y et al. (2005) | [Open-i (NLM) · PubMed Central PMC2810585](https://openi.nlm.nih.gov/detailedresult?img=PMC2810585_ymj-46-733-g002&req=4) | [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/) |
| `us_tep_d` | Coração · paraesternal eixo curto | Shiba S, Van Keer J (2024) | [Open-i (NLM) · PubMed Central PMC11089799](https://openi.nlm.nih.gov/detailedresult?img=PMC11089799_12245_2024_639_Fig1_HTML&req=4) | [CC BY 4.0 · recortada](https://creativecommons.org/licenses/by/4.0/) |
| `us_tvp_b` | V. femoral comum E · sem e com compressão | Tian En Jason T et al. (2020) | [Open-i (NLM) · PubMed Central PMC7267864](https://openi.nlm.nih.gov/detailedresult?img=PMC7267864_CRIM2020-2324637.002&req=4) | [CC BY 4.0 · recortada](https://creativecommons.org/licenses/by/4.0/) |
| `us_tvp_c` | V. femoral comum E · Doppler colorido | Tian En Jason T et al. (2020) | [Open-i (NLM) · PubMed Central PMC7267864](https://openi.nlm.nih.gov/detailedresult?img=PMC7267864_CRIM2020-2324637.002&req=4) | [CC BY 4.0 · recortada](https://creativecommons.org/licenses/by/4.0/) |
| `us_vci_k` | Veia cava inferior · modo M | Kent A et al. | [Open-i (NLM) · PubMed Central PMC4286845](https://openi.nlm.nih.gov/detailedresult?img=PMC4286845_ATM-10-44-g001&req=4) | [CC BY-NC-SA 3.0 · recortada](https://creativecommons.org/licenses/by-nc-sa/3.0/) |
| `us_vci_p` | Veia cava inferior · modo M | Wang J et al. (2020) | [Open-i (NLM) · PubMed Central PMC7328945](https://openi.nlm.nih.gov/detailedresult?img=PMC7328945_medi-99-e20873-g003&req=4) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `us_veia_n2` | V. femoral · sem e com compressão | Kumar A et al. | [Open-i (NLM) · PubMed Central PMC5520589](https://openi.nlm.nih.gov/detailedresult?img=PMC5520589_JOACP-33-181-g001&req=4) | [CC BY-NC-SA 4.0 · recortada](https://creativecommons.org/licenses/by-nc-sa/4.0/) |
| `us_ves_n` | Vesícula biliar | Burke EP et al. (2019) | [Open-i (NLM) · PubMed Central PMC6526558](https://openi.nlm.nih.gov/detailedresult?img=PMC6526558_CRIS2019-2356702.001&req=4) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

## Publicar para a turma

O jogo é só arquivos estáticos, então qualquer hospedagem simples serve:

- **Link do Claude (o mais rápido).** Abra o jogo no Claude, toque em
  **Compartilhar** e escolha o link público. Quem receber abre no navegador,
  no computador ou no celular.
- **GitHub Pages (endereço fixo e gratuito).** No repositório, abra
  Settings → Pages. Em *Build and deployment*, deixe *Source* em
  **Deploy from a branch**, escolha o branch onde o jogo está e a pasta
  **/ (root)**, e salve. Em um ou dois minutos o jogo fica em
  `https://<usuário>.github.io/<repositório>/upa-plantao/`. O arquivo
  `.nojekyll` na raiz faz o GitHub servir os arquivos como estão, sem
  processá-los. Se o branch for apagado depois de um merge, troque o branch
  nessa mesma tela.
- **Netlify Drop.** Arraste a pasta `upa-plantao` para <https://app.netlify.com/drop>
  e o site sai com um endereço público na hora.

### Opinião dos colegas

No fim de cada plantão, a passagem de plantão traz **Sua opinião sobre o jogo**:
notas de 1 a 5 para diversão, realismo clínico, aprendizado e controles, a
dificuldade, o que a pessoa mais gostou e o que melhorar (inclusive erros em
caso, remédio, exame ou imagem). A pausa tem o botão **Dar minha opinião** para
quem parar antes do fim. A mensagem sai com o resumo do plantão (pontos,
atendimentos, nota média, óbitos, ritmo, aparelho e os diagnósticos com a nota
de cada um), sem nenhum dado pessoal além do nome ou apelido, que é opcional.

Nada é enviado sozinho: a pessoa escolhe **Enviar pelo WhatsApp**, **E-mail** ou
**Copiar texto**. Para as mensagens irem direto para você, preencha no começo de
`js/feedback.js` o seu número de WhatsApp (`WHATS`, só dígitos com DDI e DDD) ou
o seu e-mail (`EMAIL`). Em branco, o WhatsApp abre a lista de contatos e a pessoa
escolhe a conversa (por exemplo, o grupo da turma).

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
| `js/casos.js` | 47 casos clínicos, 25 exames (inclusive imagem), 95 medicações e procedimentos e protocolo de Manchester |
| `js/casos2.js` | Mais 47 casos (36 pela porta e 11 do SAMU), a punção lombar e 13 medicações e procedimentos |
| `js/base.js` | Utilidades, som sintetizado (WebAudio), renderizador, luzes e sombras, peças arredondadas, mapa em grade, colisão e caminho (A*) |
| `js/mundo.js` | Prédio, mobília, rua, comércio, céu, letreiros e mapa do radar |
| `js/pessoas.js` | Personagens articulados com peças arredondadas, rosto, poses, marcadores e veículos |
| `js/referencias.js` | Referências e diretrizes de cada caso, mostradas no fim do resultado |
| `js/referencias2.js` | Referências dos casos de `casos2.js` |
| `js/exames_reais.js` | Catálogo das imagens reais: arquivo, créditos, licença, descrição original traduzida, achados marcados e quais casos usam cada imagem |
| `img/exames/` | Imagens reais dos exames (até 1000 px) e miniaturas em `mini/` |
| `js/imagens.js` | Escolha das imagens reais de cada caso e exame, marcação dos achados e miniaturas (sem imagem real, só o laudo) |
| `js/clinica.js` | Chegada dos pacientes no ritmo escolhido, fluxo dos pacientes, piora, resposta imediata ao tratamento, ficha, visor de imagens, avaliação e pontuação |
| `js/rcp.js` | Minijogo de RCP, com o quadro das causas reversíveis |
| `js/causas_pcr.js` | 5 H e 5 T: os botões de correção e a causa provável de cada caso que pode parar |
| `js/painel.js` | Registro do plantão, painel de desempenho e lista de estudos (usado no fim do plantão e em `painel.html`) |
| `painel.html` | Painel de desempenho com a lista de estudos para copiar |
| `js/atores.js` | Pacientes e equipe em 3D, ambulância com sirene e trânsito |
| `js/jogo.js` | Laço principal, câmera, controles, HUD e telas |
| `js/feedback.js` | Opinião de quem testou, no fim do plantão e na pausa (WhatsApp, e-mail ou copiar) |
| `js/conta.js` | Ponte opcional com a conta, o ranking e a trava de plano; sem configuração não faz nada |
| `plataforma/` | Landing page com os planos, login (e-mail e Google), perfil, ranking, termos e privacidade |
| `supabase/` | Banco de dados da plataforma (migrações SQL), a função que recebe os avisos de pagamento da Hotmart e os testes |
| `docs/PLATAFORMA.md` | Plano da plataforma: contas, ranking, planos, multijogador e passo a passo para ligar |
| `docs/hotmart/` | Kit dos produtos na Hotmart: textos para cada campo (`PRODUTOS.md`) e as capas da assinatura e do vitalício |
| `vendor/three.min.js` | three.js 0.149.0 (MIT), ver `vendor/VERSIONS.txt` |

O progresso de um plantão não é salvo entre visitas; o navegador guarda só o
recorde, as preferências (personagem, altura e peso, gestação, ritmo de chegada, som, qualidade gráfica e tema) e quais casos
você já atendeu.

## Personagem: altura, peso e gestação

No menu inicial, além de médico ou médica e do tom de pele, dá para escolher
altura (150 a 200 cm) e peso (40 a 160 kg). O IMC e a faixa aparecem na hora, e
o corpo segue o IMC: abaixo do normal o personagem afina; acima, alarga o tronco
e o quadril, engrossa braços e pernas e, do sobrepeso em diante, ganha barriga
por baixo do jaleco aberto. Os padrões (174 cm e 68 kg; 167 cm e 63 kg) dão o
corpo de antes. Para a médica há ainda a opção **grávida**, com barriga de
terceiro trimestre. Tudo fica salvo só no navegador.

## Plataforma: conta, ranking e planos

Em paralelo ao jogo, a pasta `plataforma/` tem a página de vendas (planos
mensal R$ 7, anual R$ 27 e vitalício R$ 97), login com e-mail e senha ou com o
Google, perfil e ranking do meio plantão e do plantão inteiro. O banco fica no
Supabase (`supabase/migrations/0001_plataforma.sql` e `0002_pagamentos.sql`).
Enquanto `plataforma/js/config.js` estiver vazio, a plataforma fica desligada e
o jogo segue aberto e igual, sem login.

O pagamento é pela Hotmart: os botões da landing levam ao checkout com o
e-mail e o id da conta, e a função `supabase/functions/pagamento-webhook`
recebe o aviso de cada pagamento (webhook 2.0.0), confere o hottok e ativa,
renova, cancela ou estorna o plano. O botão de teste do webhook na Hotmart é
reconhecido e não cria plano. A
cobrança só vale quando ligada no Supabase (tabela `ajustes`, `exigir_plano`),
e mesmo assim o meio plantão segue grátis como demonstração. O plano completo
e o passo a passo para ligar estão em `docs/PLATAFORMA.md` (seções 9 e 16).

## Aviso

Jogo educativo. Pacientes, nomes e unidade são fictícios, e as condutas são
simplificações de protocolos usuais no Brasil. Não substitui protocolos
institucionais nem avaliação médica real.
