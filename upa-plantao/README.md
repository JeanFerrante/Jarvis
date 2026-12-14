# Plantão na UPA

Jogo 3D de navegador em que você é o médico plantonista de uma UPA 24h fictícia
(UPA 24h Vila Esperança). Visual low-poly noturno, no estilo dos jogos 3D da era
PS2: luz por vértice, neblina, brilhos nas lâmpadas, sombra redonda, radar e
textos com contorno.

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

Cada paciente tem uma etiqueta sobre a cabeça com nome, idade e cor da
classificação de risco. O tempo de espera só começa a contar quando ele chega
ao lugar de atendimento: senta na espera ou na observação, ou deita na sala
vermelha.

Nas abas Exames e Prescrição há um campo de busca (aceita nome comercial,
sinônimo e sem acento, como "novalgina" ou "ultrassom"); Enter prescreve
quando sobra um resultado só. Os exames incluem laboratório, ECG, raio X,
ultrassom (POCUS/FAST, abdome, pélvico, doppler) e tomografia.

O plantão tem 46 casos. Os que você ainda não atendeu têm prioridade no
sorteio, então os casos se repetem pouco até você passar por todos.

A prescrição tem 93 itens: soros (SF 0,9%, Ringer lactato, SG 5%), analgesia,
cardiovascular, antibióticos (amoxicilina, azitromicina, claritromicina,
levofloxacino, cefalexina, ceftriaxona e outros), metabólico, neurológico,
drogas de intubação (etomidato, cetamina, propofol, midazolam, fentanil,
succinilcolina, rocurônio) e procedimentos.

## Procedimentos guiados em 3D

A sutura e a intubação têm, na prescrição, o botão **Fazer você** (o
**Pedir à equipe** continua lá). O procedimento abre uma cena 3D própria com o
relógio do plantão parado. Você escolhe o próximo passo numa bandeja de ações,
que inclui condutas erradas de propósito, e faz a parte manual na cena. No
fim, uma nota de acerto entra na avaliação do caso e o relógio avança o tempo
do procedimento.

- **Sutura** (sala de procedimentos, 15 min): o paciente vai até a maca; chegue
  perto e aperte **E**. Luvas, antissepsia arrastando sobre a pele, campo
  fenestrado, lidocaína (volume e infiltração pelas bordas), irrigação com soro
  (segure Espaço), exploração, escolha do fio, pontos clicando sobre o corte,
  curativo e orientações (retirada dos pontos e antitetânica).
- **Intubação em sequência rápida** (leito da sala vermelha, do corredor ou da
  observação, 10 min): checklist, posicionamento (estabilização cervical no
  trauma), pré-oxigenação, hipnótico e bloqueador com dose pelo peso e
  contraindicações (succinilcolina na hipercalemia e no chumbinho), laringoscopia
  com monitor (W/S avança e recua a lâmina, A/D centraliza, Espaço levanta, V
  ventila se a saturação cair, clique na glote), confirmação pela capnografia e
  pela ausculta, fixação, ventilação protetora e sedação.
- **Apendicectomia aberta** (só no treino, porque a UPA não opera): time-out,
  antibiótico, antissepsia, ponto de McBurney, incisão, abertura por planos,
  ceco, mesoapêndice, ligadura da base, secção, coto e fechamento.

Os três ficam também em **Treino de procedimentos**, na tela inicial e na
pausa (Esc), com pacientes e cenários sorteados.

Pacientes graves pioram com o tempo e podem parar. A parada abre o minijogo de
reanimação: compressões no ritmo (Espaço), análise de ritmo a cada ciclo,
choque, adrenalina e amiodarona.

## Arquivos

| Arquivo | Conteúdo |
| --- | --- |
| `index.html` | Página, HUD, ficha, modais e estilos |
| `js/casos.js` | 46 casos clínicos, 24 exames (inclusive imagem), 93 medicações e procedimentos e protocolo de Manchester |
| `js/base.js` | Utilidades, som sintetizado (WebAudio), renderizador, mapa em grade, colisão e caminho (A*) |
| `js/mundo.js` | Prédio, mobília, rua, comércio, céu, letreiros e mapa do radar |
| `js/pessoas.js` | Personagens articulados, poses, marcadores e veículos |
| `js/clinica.js` | Fluxo dos pacientes, piora, ficha, avaliação e pontuação |
| `js/rcp.js` | Minijogo de RCP |
| `js/procedimentos.js` | Procedimentos guiados em 3D: sutura, intubação e apendicectomia |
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
