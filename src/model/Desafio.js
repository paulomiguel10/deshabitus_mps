// E-Desafio (DC-ENTIDADE) — fica só no Firestore (exige internet, RNF010 / US02)
// {RN011: só entra quem tem convite de um participante} {RN012: grupo vê só os dias de progresso}
// {RN04: ao excluir a conta, removerUsuario() tira o usuário do desafio e apaga seus convites e mensagens;
//  o desafio some quando não resta participante}
// Associações: gera (1 — 0..*) E-Convite · contem (1 — 0..*) E-Mensagem
//              participa (E-Usuario 1..* — 0..*) · cria (E-Usuario 0..1 — 0..*)
import { Convite } from './Convite';
import { Mensagem } from './Mensagem';
import { StatusConvite } from './enums';
import { novoId } from '../utils/ids';
import { agora } from '../utils/datas';
import { ErroNegocio } from '../utils/erros';
import {
  apagarConvitesDoUsuario, apagarDesafio, apagarMensagensDoAutor, apagarParticipante, gravarConvite,
  gravarMensagem, gravarParticipante, idConvite, listarParticipantes, registrarDesafioDoUsuario,
  removerDesafioDoUsuario,
} from '../services/desafiosNuvem';

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LIMITE_MENSAGEM = 500;

export class Desafio {
  constructor({ id, nome, criadorId = null } = {}) {
    this.id = id;
    this.nome = nome;           // char
    this.criadorId = criadorId; // cria (E-Usuario 0..1)
  }

  // + removerUsuario(usuario : E-Usuario) : void  (RN04)
  // Tira o usuário do desafio e apaga as mensagens e os convites dele; se não sobrar ninguém, o desafio some.
  async removerUsuario(usuario) {
    const participantes = await listarParticipantes(this.id);
    await apagarMensagensDoAutor(this.id, usuario.id);
    if (participantes.every((p) => p.id === usuario.id)) await apagarDesafio(this.id);
    await apagarParticipante(this.id, usuario.id);
    await apagarConvitesDoUsuario(usuario.id, usuario.email.toLowerCase());
    await removerDesafioDoUsuario(usuario.id, this.id);
  }

  // + convidar(remetente : E-Usuario, convidado : E-Usuario) : E-Convite  (RN011)
  // O convidado é identificado pelo e-mail da conta dele.
  async convidar(remetente, convidado) {
    const email = convidado.email?.trim().toLowerCase();
    if (!email || !EMAIL_VALIDO.test(email)) throw new ErroNegocio('Informe um e-mail válido.');
    if (email === remetente.email?.toLowerCase()) throw new ErroNegocio('Você já participa deste desafio.');
    const convite = new Convite({
      id: idConvite(this.id, email),
      desafioId: this.id,
      desafioNome: this.nome,
      remetenteId: remetente.id,
      remetenteNome: remetente.nome,
      convidadoEmail: email,
      status: StatusConvite.PENDENTE,
    });
    try {
      await gravarConvite(convite.id, { ...convite.paraNuvem(), dataCriacao: agora() });
    } catch {
      throw new ErroNegocio('Não foi possível enviar o convite. Talvez ele já tenha sido enviado para este e-mail.');
    }
    return convite;
  }

  // + aceitarConvite(convite : E-Convite) : void — chamado depois de convite.aceitar()
  async aceitarConvite(convite, usuario) {
    if (convite.desafioId !== this.id) throw new ErroNegocio('Este convite é de outro desafio.');
    await this.adicionarParticipante(usuario);
  }

  // + adicionarParticipante(usuario : E-Usuario) : void
  // RN012: o grupo recebe só o nome e os dias de progresso — nada de gatilhos, recaídas ou check-ins.
  async adicionarParticipante(usuario) {
    await gravarParticipante(this.id, usuario.id, {
      nome: usuario.nome,
      diasProgresso: await usuario.obterDiasProgresso(),
      dataIngresso: agora(),
    });
    await registrarDesafioDoUsuario(usuario.id, this.id, this.nome);
  }

  // + obterProgresso() : participantes com os dias de progresso (RN012)
  // No diagrama o retorno é int; aqui devolve o progresso de cada participante, que é o que o grupo vê.
  async obterProgresso() {
    const participantes = await listarParticipantes(this.id);
    return participantes
      .map((p) => ({ id: p.id, nome: p.nome, diasProgresso: p.diasProgresso ?? 0 }))
      .sort((a, b) => b.diasProgresso - a.diasProgresso);
  }

  // + adicionarMensagem(texto : char, autor : E-Usuario) : E-Mensagem
  async adicionarMensagem(texto, autor) {
    const limpo = texto?.trim();
    if (!limpo) throw new ErroNegocio('Escreva uma mensagem.');
    if (limpo.length > LIMITE_MENSAGEM) throw new ErroNegocio(`A mensagem pode ter até ${LIMITE_MENSAGEM} caracteres.`);
    const mensagem = new Mensagem({ id: novoId(), desafioId: this.id, autorId: autor.id, autorNome: autor.nome, texto: limpo, dataHora: agora() });
    await gravarMensagem(this.id, mensagem.id, {
      autorId: mensagem.autorId, autorNome: mensagem.autorNome, texto: mensagem.texto, dataHora: mensagem.dataHora,
    });
    return mensagem;
  }

  // Atualiza os dias de progresso do usuário no grupo (RN012)
  async atualizarMeuProgresso(usuario) {
    await gravarParticipante(this.id, usuario.id, { nome: usuario.nome, diasProgresso: await usuario.obterDiasProgresso() });
  }
}
