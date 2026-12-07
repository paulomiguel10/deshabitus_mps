// C-GerenciarDesafios — UC04 Gerenciar desafios em grupo (VCP04) — US02
// Única funcionalidade que exige internet (RNF010, RN027): sem conexão, a tela mostra um aviso (ADR-008).
// {RN011: só entra quem tem convite de um participante} {RN012: o grupo vê só os dias de progresso}
import { Desafio } from '../model/Desafio';
import { Convite } from '../model/Convite';
import { Usuario } from '../model/Usuario';
import { verificarConexao } from '../services/conexao';
import { firebaseConfigurado } from '../services/firebase';
import {
  contarParticipantes, listarConvitesRecebidos, listarDesafiosDoUsuario, ouvirConvitesRecebidos, ouvirMensagens,
  ouvirParticipantes,
} from '../services/desafiosNuvem';
import { carregarUsuarioLogado } from '../services/sessao';
import { eventBus, EVENTOS } from '../events/eventBus';
import { ErroNegocio } from '../utils/erros';
import { ModoDesabituacao } from '../model/enums';

async function exigirConexao() {
  if (!firebaseConfigurado || !(await verificarConexao())) {
    throw new ErroNegocio('Os desafios precisam de internet. Conecte-se para continuar.');
  }
}

// Erros do Firestore viram mensagem simples, com o código entre parênteses para achar a causa
const DICAS = {
  'permission-denied': 'Permissão negada pelo Firebase: confira se as regras do Firestore estão publicadas.',
  unavailable: 'O Firebase não respondeu. Confira a internet e tente de novo.',
  'failed-precondition': 'O Firestore pediu um índice ou não está ativado no projeto.',
};
async function tentar(acao, mensagem) {
  try {
    return await acao();
  } catch (erro) {
    if (erro instanceof ErroNegocio) throw erro;
    const codigo = erro?.code ?? erro?.message ?? 'erro desconhecido';
    console.warn('[desafios]', codigo, erro?.message);
    throw new ErroNegocio(`${mensagem} ${DICAS[codigo] ?? ''} (${codigo})`.replace(/\s+/g, ' '));
  }
}

export const GerenciarDesafios = {
  // verificarConexao() : boolean
  verificarConexao,

  // acompanharEventos() : função que desliga — LACUNA NO DIAGRAMA (ADR-009)
  // O módulo de desafios assina os eventos que mudam os dias de progresso, sem que
  // C-CadastrarHabito, C-RegistrarGatilho ou C-EncerrarJornada precisem conhecê-lo.
  acompanharEventos() {
    if (!firebaseConfigurado) return () => {};
    const eventos = [EVENTOS.HABITO_CADASTRADO, EVENTOS.JORNADA_REINICIADA, EVENTOS.JORNADA_ENCERRADA];
    const cancelar = eventos.map((e) => eventBus.on(e, () => { GerenciarDesafios.atualizarProgressoNosDesafios(); }));
    return () => cancelar.forEach((c) => c());
  },

  // atualizarProgressoNosDesafios() : void — LACUNA NO DIAGRAMA (ADR-009)
  // Publica os dias de progresso em cada desafio do usuário (RN012: só os dias).
  // Sem internet não faz nada: o progresso é atualizado ao abrir o desafio (consultarGrupo).
  async atualizarProgressoNosDesafios() {
    try {
      if (!(await verificarConexao())) return;
      const usuario = await carregarUsuarioLogado();
      if (!usuario) return;
      for (const d of await listarDesafiosDoUsuario(usuario.id)) {
        await new Desafio({ id: d.id, nome: d.nome }).atualizarMeuProgresso(usuario);
      }
    } catch (erro) {
      console.warn('[desafios] progresso não atualizado:', erro?.code ?? erro?.message ?? erro); // nunca atrapalha o registro
    }
  },

  // acessarDesafios(usuario) : { convites, desafios } — convites pendentes e desafios de que participa
  async acessarDesafios(usuario) {
    await exigirConexao();
    return tentar(async () => {
      const convites = (await listarConvitesRecebidos(usuario.email.toLowerCase())).map((c) => new Convite(c));
      const desafios = await Promise.all(
        (await listarDesafiosDoUsuario(usuario.id)).map(async (d) => ({
          desafio: new Desafio({ id: d.id, nome: d.nome }),
          participantes: await contarParticipantes(d.id).catch(() => null),
        }))
      );
      return { convites, desafios };
    }, 'Não foi possível carregar os desafios agora.');
  },

  // acompanharConvites(usuario, aoMudar) : função que desliga — LACUNA NO DIAGRAMA
  // Os convites recebidos aparecem em tempo real na lista (RN011)
  acompanharConvites(usuario, aoMudar) {
    if (!firebaseConfigurado || !usuario?.email) return () => {};
    return ouvirConvitesRecebidos(
      usuario.email.toLowerCase(),
      (lista) => aoMudar(lista.map((c) => new Convite(c))),
      (erro) => console.warn('[desafios] convites:', erro?.code ?? erro)
    );
  },

  // criarDesafio(usuario, nome) : E-Desafio — quem cria já entra como participante
  async criarDesafio(usuario, nome) {
    await exigirConexao();
    return tentar(() => usuario.criarDesafio(nome), 'Não foi possível criar o desafio agora.');
  },

  // convidarParticipante(usuario, desafio, email) : E-Convite  (RN011: só quem participa convida)
  async convidarParticipante(usuario, desafio, email) {
    await exigirConexao();
    return desafio.convidar(usuario, new Usuario({ email }));
  },

  // aceitarConvite(usuario, convite) : E-Desafio
  async aceitarConvite(usuario, convite) {
    await exigirConexao();
    return tentar(async () => {
      const desafio = new Desafio({ id: convite.desafioId, nome: convite.desafioNome });
      // Primeiro entra no grupo (a regra do Firestore exige o convite PENDENTE ainda existindo) e só
      // depois marca o convite como ACEITO. Na ordem inversa, uma falha no meio sumia com o convite
      // da lista sem a pessoa ter entrado.
      await desafio.aceitarConvite(convite, usuario);
      await convite.aceitar();
      return desafio;
    }, 'Não foi possível aceitar o convite agora.');
  },

  // recusarConvite(usuario, convite) : void — LACUNA NO DIAGRAMA (o Figma tem o botão "Recusar")
  async recusarConvite(usuario, convite) {
    await exigirConexao();
    return tentar(() => convite.recusar(), 'Não foi possível recusar o convite agora.');
  },

  // consultarGrupo(usuario, desafio, aoMudar) : função que para de acompanhar
  // Tempo real só nesta tela (ADR-004). aoMudar recebe { participantes, mensagens }.
  async consultarGrupo(usuario, desafio, aoMudar, aoErro) {
    await exigirConexao();
    await tentar(() => desafio.atualizarMeuProgresso(usuario), 'Não foi possível abrir o desafio agora.');
    const jornada = await usuario.obterJornadaAtiva();
    // modo vai junto para a tela esconder o próprio número no modo cego (RN09)
    const estado = { participantes: [], mensagens: [], modo: jornada?.obterModo() ?? ModoDesabituacao.PADRAO };
    const avisar = () => aoMudar({ ...estado });
    const falhou = (erro) => {
      console.warn('[desafios]', erro?.code ?? erro);
      aoErro?.(new ErroNegocio('A conexão com o desafio caiu. Tente abrir de novo.'));
    };
    const pararParticipantes = ouvirParticipantes(desafio.id, (lista) => {
      // RN012: só nome e dias de progresso
      estado.participantes = lista
        .map((p) => ({ id: p.id, nome: p.nome, diasProgresso: p.diasProgresso ?? 0, souEu: p.id === usuario.id }))
        .sort((a, b) => b.diasProgresso - a.diasProgresso);
      avisar();
    }, falhou);
    const pararMensagens = ouvirMensagens(desafio.id, (lista) => {
      estado.mensagens = lista.map((m) => ({ ...m, minha: m.autorId === usuario.id }));
      avisar();
    }, falhou);
    return () => { pararParticipantes(); pararMensagens(); };
  },

  // enviarMensagem(usuario, desafio, texto) : void
  async enviarMensagem(usuario, desafio, texto) {
    await exigirConexao();
    return tentar(() => desafio.adicionarMensagem(texto, usuario), 'Não foi possível enviar a mensagem agora.');
  },
};
