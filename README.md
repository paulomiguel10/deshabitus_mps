# Deshabitus – App mobile (base)

App de desabituação gradual de hábitos nocivos – trabalho de MPS (UEA/EST).
**React Native + Expo**, arquitetura **MVC**, **offline-first** com **SQLite** (`expo-sqlite`) e **Firebase** para login, backup e desafios em grupo.

> Esta é a **base**: tecnologias instaladas, estrutura de pastas e esqueletos das classes do Astah.
> Siga o **documento de requisitos** (RFs, RNs e ADRs) e os **diagramas do Astah** à risca.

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
| `expo`, `react-native`, `react` | Base do app (Android 10+ / iOS 15+) | RES04, ADR-007 |
| `@react-navigation/*`, `react-native-screens`, `react-native-safe-area-context` | Navegação entre as telas (F-) | – |
| `expo-sqlite` | Banco local, fonte principal dos dados | ADR-003 |
| `firebase` + `@react-native-async-storage/async-storage` | Login (Auth), backup e desafios (Firestore); sessão salva no aparelho | ADR-002, ADR-005 |
| `@react-native-community/netinfo` | `verificarConexao()` e sincronização ao reconectar | ADR-004, ADR-008 |
| `expo-crypto` | IDs UUID gerados no aparelho | ADR-003, RN29 |
| `expo-notifications` | Notificações motivacionais agendadas no aparelho | RF08, ADR-004 |
| `react-native-gifted-charts` + `react-native-svg` + `expo-linear-gradient` | Gráficos de gatilhos, esforço semanal e economia | RN20, RF05, RF09 |
| `@react-native-community/datetimepicker` | Escolher data de início e data/hora do registro | RN07, RN15 |
| `@expo/vector-icons` | Ícones | – |
| `expo-splash-screen` | Abertura com a marca (Tela Splash do Figma) | – |
| `@expo-google-fonts/inter` + `expo-font` | Fonte Inter do protótipo (Figma) | – |
| `eslint` + `eslint-config-expo` | Padrão de código | – |

**Widgets (RF07)** ainda não têm biblioteca: exigem código nativo e não rodam no Expo Go. Decidir quando o RF07 for implementado (prioridade Baixa).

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
├── strategies/           Exibição no modo padrão/cego (ADR-010)
├── navigation/           Rotas (nomes = classes F-)
├── theme/ utils/         Tokens do design system (cores do Figma, fonte Inter), datas, IDs
```

Cada método do diagrama já existe no arquivo da classe e chama `pendente('Classe.metodo')`.
Implementar = trocar esse `pendente(...)` pelo código. Procure `TODO` e `pendente(` para ver o que falta.

### Regras da equipe

1. **Fluxo:** tela (F-) → controller (C-) → entidade (E-) → SQLite. A tela nunca escreve SQL.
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
| E-Usuario | `+ sairDaConta() : void` | Ainda não implementada |
| E-Jornada | contagem de registros por gatilho | Necessária para o gráfico do RF06 |
| C-GerenciarDesafios / E-Convite | `recusarConvite()` / `recusar()` | O Figma tem o botão "Recusar"; o StatusConvite só tem PENDENTE e ACEITO, então recusar apaga o convite |
| E-Desafio | `atualizarMeuProgresso(usuario)` | Atualiza os dias de progresso do usuário no grupo ao abrir o desafio |
| E-Desafio | `obterProgresso()` devolve a lista de participantes com os dias (no diagrama: int) | É o que o grupo vê (RN012) |
| E-Desafio | `aceitarConvite(convite, usuario)` | Precisa saber quem está entrando |
| E-Mensagem | atributos `autorNome` e `dataHora` | Mostrar o mural em ordem e com o nome |
| E-Convite | convidado guardado pelo e-mail (`convidadoEmail`) | Não há lista pública de usuários (RN02) |

## Notificações motivacionais (UC08)

Locais, agendadas no aparelho com `expo-notifications` (ADR-004): funcionam sem internet e no Expo Go.

- Só depois que o usuário autoriza; desligar cancela tudo na hora (RN025).
- 14 mensagens por semana (uma por dia em cada horário de `HORARIOS_NOTIFICACAO`, em `model/regras.js`).
- Texto sempre neutro: sem o nome do hábito e sem números (RN026, RNF05, RN09). Como o sistema não avisa se a tela estará bloqueada na hora da entrega, `aparelhoBloqueado()` considera sempre bloqueado.
- As mensagens ficam em `C-ConfigurarNotificacoes` (`MENSAGENS`) para a equipe revisar.

## Desafios em grupo (UC04)

Só no Firestore e só com internet. Estrutura e regras em `firestore.rules` (publicar no Console sempre que mudar):

- `desafios/{id}` — nome, criadorId · `participantes/{uid}` — **só** nome e dias de progresso (RN012) · `mensagens/{id}`
- `convites/{desafioId}_{email}` — só quem participa convida, e só entra quem criou ou tem convite (RN011)
- `usuarios/{uid}/desafios/{id}` — lista particular "meus desafios"
- Ao excluir a conta, o usuário sai de todos os desafios, e as mensagens e os convites dele são apagados (RN04)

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

## Mapa caso de uso → código (conforme os VCPs do Astah)

| UC | VCP no Astah | Controle (C-) | Fronteira (F-) | Entidades (E-) |
|---|---|---|---|---|
| UC01 Gerenciar conta e perfil | VCP01 | `GerenciarConta` | `TelaConta` | Usuario, Convite, Desafio, Mensagem |
| UC02 Cadastrar hábito e metas | VCP02 | `CadastrarHabito` (include `EscolherModo`) | `TelaEscolhaHabito`, `TelaOpcoesJornada` | Usuario, Jornada, Habito |
| UC03 Escolher modo de desabituação | VCP03 | `EscolherModo` | `TelaOpcoesJornada` | Jornada |
| UC04 Gerenciar desafios em grupo | VCP04 | `GerenciarDesafios` | `TelaDesafios` | Usuario, Desafio, Convite, Mensagem, Jornada |
| UC05 Consultar economia e tempo poupado | VCP05 | `ConsultarEconomia` | `TelaEconomia` | Jornada, Habito |
| UC06 Registrar gatilho e recaída | VCP11 | `RegistrarGatilho` | `TelaRegistroGatilhos` | Jornada, RegistroTentacao, Gatilho, Conquista |
| UC07 Usar widgets de acompanhamento | VCP12 | `UsarWidgets` | `Widget` | Jornada, Habito |
| UC08 Configurar notificações motivacionais | VCP06 | `ConfigurarNotificacoes` | `TelaConfiguracoes`, `Notificacao` | Usuario, Jornada, Habito |
| UC09 Registrar check-in de esforço | VCP07 | `RegistrarCheckIn` | `TelaPercepcaoEsforco` | Jornada, CheckInEsforco |
| UC10 Consultar medalhas e conquistas | VCP08 | `ConsultarConquistas` | `TelaConquistas` | Jornada, Conquista |
| UC11 Acionar modo de emergência SOS | VCP09 | `AcionarSOS` (usa `RegistrarGatilho`) | `TelaSOS` | Jornada |
| UC12 Encerrar jornada | VCP10 | `EncerrarJornada` | `TelaJornada` | Jornada |
