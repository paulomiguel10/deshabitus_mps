# Deshabitus – App mobile

App de desabituação gradual de hábitos nocivos – trabalho de MPS (UEA/EST).
**React Native + Expo**, arquitetura **MVC**, **offline-first** com **SQLite** (`expo-sqlite`) e **Firebase** para login, backup e desafios em grupo.

> MVP completo, feito a partir do **Documento de Requisitos v1.1 (30/11/2026)** — RF01–RF011, RNF01–RNF010, RN01–RN030, UC01–UC11, ADR-001 a ADR-009 — e dos **diagramas do Astah**.
> Qualquer mudança de comportamento passa primeiro pelo documento e pelo Astah.

## Como rodar

Pré-requisitos: [Node.js LTS](https://nodejs.org), Git e o app **Expo Go** no celular.

```bash
git clone https://github.com/paulomiguel10/deshabitus_mps.git
cd deshabitus_mps
npm install          # instala tudo (equivale ao pip install -r requirements.txt)
npx expo start       # escaneie o QR code com o Expo Go (ou tecle "a" para o emulador Android)
```

Comandos úteis:

| Comando | Para quê |
|---|---|
| `npx expo install nome-do-pacote` | Adicionar biblioteca (**sempre** use este, não `npm install pacote`) |
| `npm run lint` | Verificar o padrão do código antes do commit |
| `npx expo start -c` | Iniciar limpando o cache (quando algo "não atualiza") |

## Tecnologias instaladas

| Pacote | Para quê | Onde no doc |
|---|---|---|
| `expo` (SDK 58), `react-native`, `react` | Base do app. O SDK 58 roda no Android 7+ (cobre o Android 10+ da RNF07) e no **iOS 16.4+** | RES04, RNF07, ADR-007 |
| `@react-navigation/*`, `react-native-screens`, `react-native-safe-area-context` | Navegação entre as telas (F-) | – |
| `expo-sqlite` | Banco local, fonte principal dos dados | ADR-003 |
| `firebase` + `@react-native-async-storage/async-storage` | Login (Auth), backup e desafios (Firestore); sessão salva no aparelho | ADR-002, ADR-005 |
| `@react-native-community/netinfo` | `verificarConexao()` e sincronização ao reconectar | ADR-004, ADR-008 |
| `expo-crypto` | IDs UUID gerados no aparelho | ADR-003, RN29 |
| `expo-notifications` | Notificações motivacionais agendadas no aparelho | RF07, ADR-004 |
| `react-native-gifted-charts` + `react-native-svg` + `expo-linear-gradient` | Gráfico de evolução da economia (gifted-charts) e respiração guiada do SOS (svg). O gráfico de gatilhos é feito com barras de `View` | RF05, RF06, RF010 |
| `@react-native-community/datetimepicker` | Escolher data de início e data/hora do registro | RN07, RN15 |
| `@expo/vector-icons` | Ícones | – |
| `expo-splash-screen` | Abertura com a marca (Tela Splash do Figma) | – |
| `@expo-google-fonts/inter` + `expo-font` | Fonte Inter do protótipo (Figma) | – |
| `eslint` + `eslint-config-expo` | Padrão de código | – |


## Firebase

Sem configurar, o app abre normalmente (tudo local). Para login, backup e desafios:

1. Crie o projeto no [Console do Firebase](https://console.firebase.google.com); ative **Authentication > E-mail/senha** e o **Firestore Database**.
2. Copie `.env.example` para `.env` e preencha com as chaves do app **Web**.
3. Publique as regras de `firestore.rules`.

O `.env` **não vai para o GitHub**. Passe as chaves para a equipe por fora.

## Estrutura (MVC = diagramas do Astah)

```
App.js                    Entrada: abre o SQLite e a navegação
src/
├── model/                E-  Entidades do DC-ENTIDADE (Usuario, Habito, Jornada, Gatilho,
│                             RegistroTentacao, CheckInEsforco, Conquista, Desafio, Convite, Mensagem)
│                             + enums.js (ModoDesabituacao, Resultado, TipoConquista, StatusConvite)
├── view/                 F-  Classes de fronteira: uma tela por F- (TelaJornada, TelaSOS, ...)
│   └── components/           Design system do Figma (Tela, Texto, Logo, Botao, Campo, Card, Opcoes, CartaoOpcao...)
├── controller/           C-  Classes de controle: uma por caso de uso (CadastrarHabito, AcionarSOS, ...)
├── database/             Tabelas SQLite (atributos do DC-ENTIDADE) e migrações
├── services/             Firebase, verificarConexao(), sincronização
├── events/               Barramento de eventos entre módulos (ADR-009)
├── strategies/           Exibição no modo padrão/cego (padrão Strategy, RN09)
├── navigation/           Rotas (nomes = classes F-)
├── theme/ utils/         Tokens do design system (cores do Figma, fonte Inter), datas, IDs
```

Cada método do diagrama existe no arquivo da sua classe. Os widgets (antigo UC07) saíram do escopo e do código (estão só em "Fora de escopo" no documento).
Não há `TODO` pendente no código.

### Regras da equipe

1. **Fluxo:** tela (F-) → controller (C-) → entidade (E-) → SQLite. A tela nunca escreve SQL e só importa controllers: até as constantes do diagrama (`Resultado`, `ModoDesabituacao`, `TipoConquista`) chegam pelo controller do seu VCP. As exceções são de apresentação: componentes, tema, datas e a strategy de exibição do modo (RN09).
2. **Regra de negócio** fica no controller ou na entidade, com o número da RN em comentário (`// RN21`).
3. **Não crie classe, atributo ou tela fora do diagrama.** Se precisar, atualize o Astah e o documento primeiro.
4. **Números de progresso passam pela strategy** (`obterModoExibicao(modo)`), senão o modo cego vaza (RN09).
5. **IDs são UUID** (`novoId()`), nunca autoincremento.
6. **Mudou o banco?** Crie uma versão nova (`SCHEMA_V3`...) + um passo em `migracoes.js` e aumente o `VERSAO_SCHEMA`. Nunca edite um schema que já foi publicado.
7. **Visual:** use os componentes de `src/view/components` (`Texto` no lugar de `Text`) e as cores de `src/theme/cores.js`. Nada de cor solta na tela.
8. **Git:** uma branch por caso de uso (`uc06-registrar-gatilho`), `npm run lint` antes do commit, Pull Request para a `main`.

## Sincronização com a nuvem (ADR-003, ADR-004, ADR-008, RN029)

O SQLite é o banco principal; o Firestore guarda uma cópia (backup e troca de aparelho).

1. Toda tela grava primeiro no SQLite. Registros e check-ins nascem com `sincronizado = 0`.
2. Os controllers publicam eventos no `eventBus` (ADR-009): `REGISTRO_CRIADO`, `JORNADA_REINICIADA`, `MODO_ALTERADO`...
3. `services/sincronizacao.js` assina esses eventos e a volta da internet (NetInfo) e chama `E-Jornada.sincronizarPendentes()`, que envia para `usuarios/{uid}/{tabela}/{id}` e chama `marcarSincronizado()`.
4. O id (UUID) do aparelho é o id do documento: reenviar não duplica, e a data e a hora originais são mantidas.
5. No primeiro login em outro aparelho, `E-Usuario.autenticar()` baixa a cópia da nuvem (`restaurarDaNuvem`).

Testes: `teste-sync` (Firestore simulado) cobre offline, volta da internet, falha de rede, não duplicar e restaurar.

## Lacunas do diagrama (incluir no Astah)

| Classe | Operação usada no código | Por quê |
| --- | --- | --- |
| E-Usuario | `+ cadastrar(nome, email, senha) : E-Usuario` | Não havia operação para criar o usuário |
| E-Usuario | `+ obterJornadaAtiva() : E-Jornada` | Só existia `possuiJornadaAtiva() : boolean` |
| E-Jornada | `+ obterContagemGatilhos(inicio, fim) : {id, descricao, total}[]` | Base do gráfico do RF06; `obterGatilhoMaisFrequente` passou a usá-la |
| C-RegistrarGatilho | `obterContagemGatilhos(jornada)` | Entrega à tela os dados do gráfico, o destaque (RN020) e o modo (RN09) |
| C-GerenciarDesafios / E-Convite | `recusarConvite()` / `recusar()` | O Figma tem o botão "Recusar"; o StatusConvite só tem PENDENTE e ACEITO, então recusar apaga o convite |
| E-Desafio | `atualizarMeuProgresso(usuario)` | Atualiza os dias de progresso do usuário no grupo ao abrir o desafio |
| E-Desafio | `obterProgresso()` devolve a lista de participantes com os dias (no diagrama: int) | É o que o grupo vê (RN012) |
| E-Desafio | `aceitarConvite(convite, usuario)` | Precisa saber quem está entrando |
| E-Mensagem | atributos `autorNome` e `dataHora` | Mostrar o mural em ordem e com o nome |
| E-Convite | convidado guardado pelo e-mail (`convidadoEmail`) | Não há lista pública de usuários (RN02) |
| E-Convite | `paraNuvem()` | Monta o documento do convite gravado no Firestore |
| C-GerenciarDesafios | `acompanharEventos()` e `atualizarProgressoNosDesafios()` | ADR-009: o módulo de desafios assina os eventos que mudam os dias (hábito cadastrado, recomeço, encerramento) |
| C-GerenciarConta | `observarSessao()`, `carregarUsuarioLogado()`, `nuvemConfigurada` | A F-TelaConta e a sessão só falam com o controller (MVC); a View não acessa o Firebase |
| C-ConfigurarNotificacoes | `textoNeutro(indice)`, `possuiPermissao()`, `abrirConfiguracoesDoCelular()` | Prévia do texto neutro (RN026) e aviso quando a permissão foi negada no celular (RN025) |
| E-Usuario / C-GerenciarConta | `excluirConta(senha)` (no diagrama: sem parâmetro) | A senha renova o login antes de apagar. Sem isso o Firebase recusava apagar contas logadas há muito tempo e a exclusão ficava pela metade |
| C-GerenciarConta | `cadastrarConta` não chama mais `E-Usuario.existeEmail()` | RN01 vale pelo Firebase Authentication. O banco do aparelho podia guardar um usuário antigo e bloquear um e-mail já livre |
| E-Usuario / C-GerenciarConta | `+ sairDaConta() : void` | Voltar ao login e entrar com outra conta. Os dados ficam no aparelho; as notificações da conta são canceladas e voltam no próximo login |
| C-GerenciarConta | `acompanharJornada(aoMudar)` | ADR-009: a sessão relê a jornada a cada evento, e as telas (economia, progresso, gráfico) se atualizam sozinhas |
| C-GerenciarDesafios | `acompanharConvites(usuario, aoMudar)` | Convite recebido aparece na hora, sem sair da tela |
| C-RegistrarCheckIn | `consultarSemana(jornada)` | Usa `possuiCheckInHoje` e `obterCheckInsSemana` do E-Jornada para mostrar a semana e avisar que o check-in de hoje já foi feito (RN021) |
| E-Jornada | `calcularDiasEvitados(inicio, fim)` agora devolve **double** (no diagrama: int) | O dia de hoje conta pela parte que já passou, e a economia cresce ao longo do dia (RN013) |
| E-Habito | `consumoEvitado(dias) : int` | Quantas vezes a pessoa deixou de consumir: dias × consumo diário, só vezes inteiras (RN013, RN014) |
| C-RegistrarCheckIn | `registrarCheckIn()` devolve `{ modo, economia, tempoPoupado }` (no diagrama: void) | Ao salvar o check-in, a tela mostra na hora quanto foi economizado e poupado até agora (RN09 respeitado) |

## Conta: sair e trocar de conta

- **Ajustes → Sair da conta**, **Conta e perfil → Sair da conta** e, no cadastro do hábito, **Sair e entrar com outra conta**.
- Antes de sair, o app tenta enviar à nuvem o que está pendente. Os dados continuam no aparelho, separados por conta.
- Entrar de novo precisa de internet. A conta encontra a jornada onde parou, e as notificações voltam se estavam ligadas.

## Conta: consistência de e-mail e senha

- Um e-mail vale por uma conta no Firebase (RN01). Excluída a conta, o mesmo e-mail pode criar outra.
- Excluir a conta pede a senha atual: o login é renovado e tudo é apagado de uma vez (nuvem, desafios, conta e aparelho).
- Senha errada no login ou e-mail já cadastrado no cadastro levam direto para "Esqueci minha senha", com o e-mail preenchido.
- Os e-mails do Firebase saem em português. Se o e-mail não tiver conta, o Firebase não envia link (proteção contra descoberta de e-mails), e a tela avisa isso.

## Economia (UC05, RN013, RN014)

- Economia = consumo evitado × custo unitário (RN013); tempo poupado = consumo evitado × tempo médio por consumo (RN014).
- Consumo evitado = dias desde a data de início × vezes por dia, **só vezes inteiras**. **Dia com recaída não conta.**
- **O dia de hoje conta desde a meia-noite até agora** (UC05: "do início do dia até o momento da consulta"). Com 10 por dia, às 03:40 já passou 15% do dia → 1,5 consumo → **1 consumo evitado**. Por isso uma conta criada de madrugada já mostra o valor de 1 consumo. A economia não depende do check-in.
- "Economia hoje" é só o dia de hoje; "no mês", desde o dia 1 (ou desde o início da jornada). O gráfico mostra o acumulado até o fim de cada um dos últimos 7 dias.
- **Tudo aparece na hora**: a tela recalcula ao abrir, a cada 10 s e sempre que a jornada muda (registro, recomeço, troca de modo). Ao salvar o check-in, o app mostra quanto foi economizado e poupado até agora. Ao salvar uma recaída, avisa que a contagem de dias recomeçou (RN019), que as medalhas continuam (RN024) e que o dia não entra na economia (RN013).
- No modo cego os valores ficam ocultos, inclusive no aviso do check-in (RN09).
- Dica para a demonstração: cadastre o hábito com a data de início alguns dias antes (RN07 permite data passada); o total já aparece e o valor de hoje vai subindo.

## Gráfico de gatilhos (RF06)

Fica no topo da tela "O que aconteceu?" (F-TelaRegistroGatilhos), com os dados desde o início da jornada.

- Barras horizontais com os 5 gatilhos mais frequentes, do maior para o menor.
- Motivo escrito livremente entra como "Outro" (RN017); registros sem motivo não entram (RN016).
- O destaque (barra verde-limão e "O mais frequente é…") só aparece com 3 ou mais registros (RN020).
- No modo cego as barras continuam, mas os números somem (RN09).

## Notificações motivacionais (UC07)

Locais, agendadas no aparelho com `expo-notifications` (ADR-004): funcionam sem internet e no Expo Go.

- Só depois que o usuário autoriza; desligar cancela tudo na hora (RN025).
- 14 mensagens por semana (uma por dia em cada horário de `HORARIOS_NOTIFICACAO`, em `model/regras.js`).
- Texto sempre neutro: sem o nome do hábito e sem números (RN026, RNF05, RN09). Como o sistema não avisa se a tela estará bloqueada na hora da entrega, `aparelhoBloqueado()` considera sempre bloqueado.
- As 7 mensagens ficam em `C-ConfigurarNotificacoes` (`MENSAGENS`).

## Desafios em grupo (UC04)

Só no Firestore e só com internet. Estrutura e regras em `firestore.rules` (publicar no Console sempre que mudar):

- `desafios/{id}` — nome, criadorId · `participantes/{uid}` — **só** nome e dias de progresso (RN012) · `mensagens/{id}`
- `convites/{desafioId}_{email}` — só quem participa convida, e só entra quem criou ou tem convite (RN011)
- `usuarios/{uid}/desafios/{id}` — lista particular "meus desafios"
- Ao excluir a conta, o usuário sai de todos os desafios, e as mensagens e os convites dele são apagados (RN04)
- Os dias de progresso no grupo se atualizam sozinhos quando o usuário cadastra um hábito, recomeça ou encerra a jornada (eventos da ADR-009). Sem internet, atualizam ao abrir o desafio.

## Acessibilidade (RNF09)

- Contraste de texto ≥ 4,5:1 (WCAG 2.1 AA) em todos os pares de cores de `theme/cores.js`. Ajustados: coral do SOS `#F29083`, cinza de abas e exemplos `#5A6E7A`, vermelho de excluir `#B93F35`.
- Alvos de toque ≥ 44 px: botões 56 px (SOS 64 px), campos 52 px, itens 48–72 px, ícone de mostrar senha 46 px.
- Todo elemento tocável tem `accessibilityLabel` e `accessibilityRole` para o leitor de tela.

## Capacidade no Firebase gratuito (RNF08)

O plano gratuito (Spark) não limita usuários simultâneos no Firestore nem no login por e-mail; o limite é a cota diária: **50 mil leituras e 20 mil gravações por dia**. Como as telas leem do SQLite, a nuvem só é usada para sincronizar e para os desafios. A estimativa é de **cerca de 1.000 usuários ativos por dia** (as leituras do mural dos desafios são o gargalo). Passando da cota, só sincronização e desafios param até a cota zerar (meia-noite do Pacífico); o resto do app segue offline.

## Como o DC-ENTIDADE virou código e banco

| No diagrama | No código / SQLite |
|---|---|
| Atributo `char` / `int` / `double` / `boolean` | `TEXT` / `INTEGER` / `REAL` / `INTEGER` (0 ou 1) |
| Datas `int` sem hora (`dataInicio`, `dataUltimoReinicio`, `data`) | `AAAAMMDD`, ex.: `20261123` (`src/utils/datas.js`) |
| Datas `int` com hora (`dataHora`, `dataAceiteTermos`) | milissegundos (`Date.now()`) |
| Composição ◆ (ex.: Jornada ◆ CheckInEsforco) | chave estrangeira na parte (`checkInEsforco.jornadaId`) com `ON DELETE CASCADE` |
| `E-Jornada ◆ acompanha 1 E-Habito` | `habito.jornadaId` único (um hábito por jornada) |
| `motivadoPor 0..1 E-Gatilho` | `registroTentacao.gatilhoId` pode ser nulo (RN016) |
| `E-Usuario.senha` | **não** vai para o SQLite: fica no Firebase Auth com hash (RNF04) |
| E-Desafio, E-Convite, E-Mensagem | só no Firestore |
| Notas RN no diagrama | comentário no topo da classe + regra no banco quando possível (RN05, RN021, RN024) |

## Status do MVP

| UC | Situação |
|---|---|
| UC01, UC02, UC03, UC05, UC06, UC07, UC08, UC09, UC10, UC11 | Implementados e testados |
| UC04 Desafios em grupo | Implementado (precisa de internet e Firebase) |
| Widgets na tela inicial | Fora do escopo: o antigo RF07/UC07 saiu do documento de requisitos e do código |
| RNF01, RNF06, RNF08 | Atendidos pelo desenho (leitura local, Firebase), mas sem medição no aparelho nem teste de carga |

Testes de regras: 108 verificações (regras 38, sincronização 23, desafios 30, conta e notificações 17).

## Mapa caso de uso → código (conforme os VCPs do Astah)

| UC | VCP no Astah | Controle (C-) | Fronteira (F-) | Entidades (E-) |
|---|---|---|---|---|
| UC01 Gerenciar conta e perfil | VCP01 | `GerenciarConta` | `TelaConta` | Usuario, Convite, Desafio, Mensagem |
| UC02 Cadastrar hábito e metas | VCP02 | `CadastrarHabito` (include `EscolherModo`) | `TelaEscolhaHabito`, `TelaOpcoesJornada` | Usuario, Jornada, Habito |
| UC03 Escolher modo de desabituação | VCP03 | `EscolherModo` | `TelaOpcoesJornada` | Jornada |
| UC04 Gerenciar desafios em grupo | VCP04 | `GerenciarDesafios` | `TelaDesafios` | Usuario, Desafio, Convite, Mensagem, Jornada |
| UC05 Consultar economia e tempo poupado | VCP05 | `ConsultarEconomia` | `TelaEconomia` | Jornada, Habito |
| UC06 Registrar gatilho e recaída | VCP11 | `RegistrarGatilho` | `TelaRegistroGatilhos` | Jornada, RegistroTentacao, Gatilho, Conquista |
| UC07 Configurar notificações motivacionais | VCP06 | `ConfigurarNotificacoes` | `TelaConfiguracoes`, `Notificacao` | Usuario, Jornada, Habito |
| UC08 Registrar check-in de esforço | VCP07 | `RegistrarCheckIn` | `TelaPercepcaoEsforco` | Jornada, CheckInEsforco |
| UC09 Consultar medalhas e conquistas | VCP08 | `ConsultarConquistas` | `TelaConquistas` | Jornada, Conquista |
| UC10 Acionar modo de emergência SOS | VCP09 | `AcionarSOS` (usa `RegistrarGatilho`) | `TelaSOS` | Jornada |
| UC11 Encerrar jornada | VCP10 | `EncerrarJornada` | `TelaJornada` | Jornada |
