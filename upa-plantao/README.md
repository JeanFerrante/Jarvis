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

- **W A S D** ou setas: andar. **Shift**: correr. Arrastar o mouse: girar a câmera; roda: zoom.
- **E**: chamar o próximo paciente (na sua mesa do Consultório 1), chamar um paciente da espera, atender quem está em leito ou iniciar a RCP.
- **T**: acelerar o tempo. **Tab**: mostrar ou esconder a fila. **Esc**: fechar a ficha ou pausar.
- No celular: joystick à esquerda, botões **Agir** e **Correr** à direita.

Fluxo de cada paciente: recepção → classificação de risco (Protocolo de
Manchester) → espera ou leito → atendimento na ficha (anamnese, sinais vitais,
exame físico, exames, prescrição) → conduta (diagnóstico e destino: alta,
observação ou vaga pela regulação). Cada atendimento recebe nota, com
explicação e uma pérola clínica.

Pacientes graves pioram com o tempo e podem parar. A parada abre o minijogo de
reanimação: compressões no ritmo (Espaço), análise de ritmo a cada ciclo,
choque, adrenalina e amiodarona.

## Arquivos

| Arquivo | Conteúdo |
| --- | --- |
| `index.html` | Página, HUD, ficha, modais e estilos |
| `js/casos.js` | 22 casos clínicos, exames, medicações e protocolo de Manchester |
| `js/base.js` | Utilidades, som sintetizado (WebAudio), renderizador, mapa em grade, colisão e caminho (A*) |
| `js/mundo.js` | Prédio, mobília, rua, comércio, céu, letreiros e mapa do radar |
| `js/pessoas.js` | Personagens articulados, poses, marcadores e veículos |
| `js/clinica.js` | Fluxo dos pacientes, piora, ficha, avaliação e pontuação |
| `js/rcp.js` | Minijogo de RCP |
| `js/atores.js` | Pacientes e equipe em 3D, ambulância com sirene e trânsito |
| `js/jogo.js` | Laço principal, câmera, controles, HUD e telas |
| `vendor/three.min.js` | three.js 0.149.0 (MIT), ver `vendor/VERSIONS.txt` |

O progresso de um plantão não é salvo entre visitas; o navegador guarda só o
recorde e as preferências (personagem, som e qualidade gráfica).

## Aviso

Jogo educativo. Pacientes, nomes e unidade são fictícios, e as condutas são
simplificações de protocolos usuais no Brasil. Não substitui protocolos
institucionais nem avaliação médica real.
