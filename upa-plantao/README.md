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
ultrassom (POCUS/FAST, abdome, pélvico, doppler) e tomografia.

O plantão tem 47 casos. Os que você ainda não atendeu têm prioridade no
sorteio, então os casos se repetem pouco até você passar por todos.

A prescrição tem 95 itens: soros (SF 0,9%, Ringer lactato, SG 5%), analgesia,
cardiovascular, antibióticos (amoxicilina, azitromicina, claritromicina,
levofloxacino, cefalexina, ceftriaxona e outros), metabólico, neurológico,
drogas de intubação (etomidato, cetamina, propofol, midazolam, fentanil,
succinilcolina, rocurônio) e procedimentos.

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
marca em amarelo o sinal de cada doença, com seta, contorno ou medida. Esc ou o
X fecham o visor e voltam para a ficha.

As imagens são desenhadas pelo próprio jogo (não são exames de pacientes reais)
e seguem o caso: cada doença tem o seu corte característico. Alguns exemplos:

- **Raio-X de tórax:** consolidação com broncograma aéreo (pneumonia), linha
  pleural sem trama (pneumotórax), desvio do mediastino e cúpula rebaixada
  (pneumotórax hipertensivo), asa de borboleta com cardiomegalia e linhas B de
  Kerley (edema agudo), hiperinsuflação (DPOC e asma), fratura de arcos
  costais (trauma).
- **Raio-X de abdome e de membros:** níveis hidroaéreos em degrau (obstrução),
  fratura de Colles com estiloide ulnar em PA e perfil, edema de partes moles
  no tornozelo.
- **Tomografia:** hematoma extradural em lente biconvexa com desvio da linha
  média, artéria cerebral média hiperdensa e apagamento da ínsula (AVC),
  apêndice espessado com apendicolito, cálculo na junção ureterovesical com
  hidronefrose, laceração esplênica com hemoperitônio, pâncreas edemaciado,
  ponto de transição na obstrução.
- **Ultrassom e POCUS:** sinal do alvo no apêndice, vesícula com cálculo e
  sombra acústica, parede em camadas (dengue), anel tubário (gravidez
  ectópica), FAST positivo em Morison, esplenorrenal e pelve, trombo
  incompressível no Doppler, linhas A e B, consolidação, sinal da praia,
  código de barras e ponto pulmonar no modo M, sinal do D e VD dilatado (TEP),
  hipocinesia no modo M do VE, veia cava fina ou pletórica.

## Arquivos

| Arquivo | Conteúdo |
| --- | --- |
| `index.html` | Página, HUD, ficha, modais e estilos |
| `js/casos.js` | 47 casos clínicos, 24 exames (inclusive imagem), 95 medicações e procedimentos e protocolo de Manchester |
| `js/base.js` | Utilidades, som sintetizado (WebAudio), renderizador, luzes e sombras, peças arredondadas, mapa em grade, colisão e caminho (A*) |
| `js/mundo.js` | Prédio, mobília, rua, comércio, céu, letreiros e mapa do radar |
| `js/pessoas.js` | Personagens articulados com peças arredondadas, rosto, poses, marcadores e veículos |
| `js/imagens.js` | Desenho das imagens dos exames (raio-X, tomografia, ultrassom, modo M e Doppler), achados de cada caso e miniaturas |
| `js/clinica.js` | Fluxo dos pacientes, piora, resposta imediata ao tratamento, ficha, visor de imagens, avaliação e pontuação |
| `js/rcp.js` | Minijogo de RCP |
| `js/atores.js` | Pacientes e equipe em 3D, ambulância com sirene e trânsito |
| `js/jogo.js` | Laço principal, câmera, controles, HUD e telas |
| `vendor/three.min.js` | three.js 0.149.0 (MIT), ver `vendor/VERSIONS.txt` |

O progresso de um plantão não é salvo entre visitas; o navegador guarda só o
recorde, as preferências (personagem, som e qualidade gráfica) e quais casos
você já atendeu.

## Aviso

Jogo educativo. Pacientes, nomes e unidade são fictícios, e as condutas são
simplificações de protocolos usuais no Brasil. Não substitui protocolos
institucionais nem avaliação médica real.
