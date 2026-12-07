// E-Usuario (DC-ENTIDADE)
// {RN01: email único} {RN03: cadastro só com aceiteTermos = true}
// Associações: possui (1 ◆ 0..*) E-Jornada · convidado/remetente (1 — 0..*) E-Convite
//              participa (1..* — 0..*) E-Desafio · cria (0..1 — 0..*) E-Desafio · autor (1 — 0..*) E-Mensagem
// ATENÇÃO (RNF04 / ADR-005): o atributo senha NÃO é gravado no SQLite nem no Firestore.
// Ela vai só para o Firebase Authentication, que guarda o hash.
import {
  createUserWithEmailAndPassword, deleteUser, EmailAuthProvider, reauthenticateWithCredential,
  sendPasswordResetEmail, signInWithEmailAndPassword, signOut, updateProfile, verifyBeforeUpdateEmail,
} from 'firebase/auth';
import { buscarUm, emTransacao, executar, paraBoolean } from '../database/banco';
import { Jornada } from './Jornada';
import { Habito } from './Habito';
import { ModoDesabituacao } from './enums';
import { novoId } from '../utils/ids';
import { agora, hoje } from '../utils/datas';
import { gravarUsuarioLocal } from '../database/consultas';
import { auth, traduzirErroFirebase } from '../services/firebase';
import { apagarDadosDoUsuario } from '../services/nuvem';
import { apagarConvitesDoUsuario, gravarDesafio, listarDesafiosDoUsuario } from '../services/desafiosNuvem';
import { Desafio } from './Desafio';
import { restaurarDaNuvem } from '../services/sincronizacao';
import { ErroNegocio } from '../utils/erros';

// Erro do Firebase -> mensagem em português, guardando o código para a tela oferecer o próximo passo
const erroDoFirebase = (erro) => new ErroNegocio(traduzirErroFirebase(erro), erro?.code ?? null);

const deLinha = (linha) =>
  new Usuario({
    ...linha,
    aceiteTermos: paraBoolean(linha.aceiteTermos),
    notificacoesAtivas: paraBoolean(linha.notificacoesAtivas),
  });

export class Usuario {
  constructor({ id, nome, email, senha = null, aceiteTermos = false, dataAceiteTermos = null, notificacoesAtivas = false } = {}) {
    this.id = id;                                   // uid do Firebase Auth
    this.nome = nome;                               // char
    this.email = email;                             // char
    this.senha = senha;                             // char – só em memória, nunca persistida
    this.aceiteTermos = aceiteTermos;               // boolean
    this.dataAceiteTermos = dataAceiteTermos;       // int (ms)
    this.notificacoesAtivas = notificacoesAtivas;   // boolean
  }

  // + cadastrar(nome : char, email : char, senha : char) : E-Usuario
  // LACUNA NO DIAGRAMA (incluir no Astah): o DC-ENTIDADE não tinha operação para criar o usuário.
  // Cria a conta no Firebase Auth (e-mail único no servidor – RN01; senha com hash – RNF04)
  // e grava o usuário no aparelho com a data do aceite (RN03).
  static async cadastrar(nome, email, senha) {
    try {
      const { user } = await createUserWithEmailAndPassword(auth, email.trim().toLowerCase(), senha);
      await updateProfile(user, { displayName: nome.trim() });
      const usuario = new Usuario({
        id: user.uid,
        nome: nome.trim(),
        email: user.email,
        aceiteTermos: true,
        dataAceiteTermos: agora(), // RN03: data do aceite
      });
      await gravarUsuarioLocal(usuario);
      return usuario;
    } catch (erro) {
      throw erroDoFirebase(erro);
    }
  }

  // + existeEmail(email : char) : boolean
  // Verifica no aparelho. A unicidade em todo o sistema (RN01) é garantida pelo Firebase Auth no cadastro.
  static async existeEmail(email) {
    return (await buscarUm('SELECT 1 FROM usuario WHERE email = ?', email.trim().toLowerCase())) !== null;
  }

  // + autenticar(email : char, senha : char) : E-Usuario
  static async autenticar(email, senha) {
    try {
      const { user } = await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), senha);
      // Procura pelo id da conta (uid), não pelo e-mail: num aparelho usado por mais de uma conta, um e-mail
      // antigo pode estar com outra conta, e o usuário errado entrava (e o Firestore negava tudo).
      const linha = await buscarUm('SELECT * FROM usuario WHERE id = ?', user.uid);
      const usuario = linha
        ? deLinha({ ...linha, email: user.email.toLowerCase() })
        : new Usuario({ id: user.uid, nome: user.displayName ?? '', email: user.email.toLowerCase() });
      await gravarUsuarioLocal(usuario); // 1º login neste aparelho
      await restaurarDaNuvem(usuario);   // aparelho novo: baixa o histórico do Firestore (RNF010)
      return usuario;
    } catch (erro) {
      throw erroDoFirebase(erro);
    }
  }

  // + buscarPorEmail(email : char) : E-Usuario
  static async buscarPorEmail(email) {
    const linha = await buscarUm('SELECT * FROM usuario WHERE email = ?', email.trim().toLowerCase());
    return linha ? deLinha(linha) : null;
  }

  // + recuperarSenha() : void
  async recuperarSenha() {
    try {
      await sendPasswordResetEmail(auth, this.email.trim().toLowerCase());
    } catch (erro) {
      throw erroDoFirebase(erro);
    }
  }

  // + atualizarDados(nome : char, email : char) : void
  // A troca de e-mail só vale depois que o usuário confirma o link enviado para o novo endereço.
  async atualizarDados(nome, email) {
    try {
      const novoEmail = email.trim().toLowerCase();
      await updateProfile(auth.currentUser, { displayName: nome.trim() });
      await executar('UPDATE usuario SET nome = ? WHERE id = ?', nome.trim(), this.id);
      this.nome = nome.trim();
      if (novoEmail !== this.email) await verifyBeforeUpdateEmail(auth.currentUser, novoEmail);
    } catch (erro) {
      throw erroDoFirebase(erro);
    }
  }

  // + sairDaConta() : void
  // LACUNA NO DIAGRAMA (incluir no Astah): sair para voltar ao login ou entrar com outra conta.
  // Os dados ficam no aparelho (offline-first, ADR-008): ao entrar de novo, a jornada continua de onde parou.
  // Cada conta só vê os próprios dados, porque tudo no SQLite é filtrado pelo id do usuário (RN02).
  async sairDaConta() {
    try {
      await signOut(auth);
    } catch (erro) {
      throw erroDoFirebase(erro);
    }
  }

  // + excluirConta(senha : char) : void
  // {RN04: ao excluir a conta, removerUsuario() tira o usuário do desafio e apaga seus convites e mensagens}
  // A senha confirma que é o dono e renova o login: sem isso, o Firebase recusa apagar uma conta logada há
  // muito tempo ("requires-recent-login") depois de os dados já terem sido apagados, e a conta ficava pela metade.
  // Com a conta apagada no Firebase, o mesmo e-mail pode ser usado de novo num cadastro (RN01).
  async excluirConta(senha) {
    try {
      await reauthenticateWithCredential(auth.currentUser, EmailAuthProvider.credential(auth.currentUser.email, senha));
      for (const d of await listarDesafiosDoUsuario(this.id)) {
        await new Desafio({ id: d.id, nome: d.nome }).removerUsuario(this); // RN04
      }
      await apagarConvitesDoUsuario(this.id, this.email.toLowerCase()); // convites mesmo sem desafios
      await apagarDadosDoUsuario(this.id);  // cópia na nuvem
      await deleteUser(auth.currentUser);   // conta no Firebase Auth
      await executar('DELETE FROM usuario WHERE id = ?', this.id); // aparelho (composições apagam em cascata)
    } catch (erro) {
      throw erroDoFirebase(erro);
    }
  }

  // + obterJornadaAtiva() : E-Jornada  (null se não houver)
  // LACUNA NO DIAGRAMA (incluir no Astah): só existia possuiJornadaAtiva() : boolean.
  async obterJornadaAtiva() {
    const linha = await buscarUm('SELECT * FROM jornada WHERE usuarioId = ? AND ativa = 1', this.id);
    return linha ? new Jornada({ ...linha, ativa: paraBoolean(linha.ativa) }) : null;
  }

  // + possuiJornadaAtiva() : boolean  (RN05)
  async possuiJornadaAtiva() {
    const linha = await buscarUm('SELECT 1 FROM jornada WHERE usuarioId = ? AND ativa = 1', this.id);
    return linha !== null;
  }

  // + criarJornada(nome, consumoDiario : int, custoUnitario : double, tempoMedioConsumo : int, dataInicio : int, metaDias : int, modo : ModoDesabituacao) : E-Jornada
  // Cria a E-Jornada e o E-Habito dela (composições "possui" e "acompanha") numa única transação.
  async criarJornada(nome, consumoDiario, custoUnitario, tempoMedioConsumo, dataInicio, metaDias, modo) {
    if (await this.possuiJornadaAtiva()) {
      throw new ErroNegocio('Você já tem uma jornada ativa. Encerre-a antes de cadastrar outro hábito.'); // RN05
    }
    const habito = new Habito({ id: novoId(), nome, consumoDiario, custoUnitario, tempoMedioConsumo });
    if (!habito.possuiDadosCompletos()) {
      throw new ErroNegocio('Preencha o hábito, o consumo diário, o custo unitário e o tempo médio por consumo.'); // RN06, RN08
    }
    if (!dataInicio || dataInicio > hoje()) throw new ErroNegocio('A data de início não pode ser no futuro.'); // RN07
    if (!Object.values(ModoDesabituacao).includes(modo)) throw new ErroNegocio('Escolha o modo de desabituação.');

    const jornada = new Jornada({ id: novoId(), usuarioId: this.id, dataInicio, metaDias: metaDias ?? null, modo, ativa: true });
    habito.jornadaId = jornada.id;
    await emTransacao(async () => {
      await executar(
        'INSERT INTO jornada (id, usuarioId, dataInicio, dataUltimoReinicio, metaDias, modo, ativa) VALUES (?, ?, ?, NULL, ?, ?, 1)',
        jornada.id, jornada.usuarioId, jornada.dataInicio, jornada.metaDias, jornada.modo
      );
      await executar(
        'INSERT INTO habito (id, jornadaId, nome, consumoDiario, custoUnitario, tempoMedioConsumo) VALUES (?, ?, ?, ?, ?, ?)',
        habito.id, habito.jornadaId, habito.nome, habito.consumoDiario, habito.custoUnitario, habito.tempoMedioConsumo
      );
    });
    return jornada;
  }
  // + criarDesafio(nome : char) : E-Desafio  (cria 0..1 — 0..*; quem cria já participa)
  async criarDesafio(nome) {
    const limpo = nome?.trim();
    if (!limpo) throw new ErroNegocio('Dê um nome ao desafio.');
    if (limpo.length > 60) throw new ErroNegocio('O nome pode ter até 60 caracteres.');
    const desafio = new Desafio({ id: novoId(), nome: limpo, criadorId: this.id });
    await gravarDesafio(desafio.id, { nome: desafio.nome, criadorId: this.id, dataCriacao: agora() });
    await desafio.adicionarParticipante(this);
    return desafio;
  }

  // + obterDiasProgresso() : int  (RN012: é só isso que o grupo vê)
  async obterDiasProgresso() {
    const jornada = await this.obterJornadaAtiva();
    return jornada ? jornada.calcularDiasConsecutivos() : 0;
  }
  // + definirNotificacoes(ativas : boolean) : void  (RN025)
  async definirNotificacoes(ativas) {
    await executar('UPDATE usuario SET notificacoesAtivas = ? WHERE id = ?', ativas ? 1 : 0, this.id);
    this.notificacoesAtivas = Boolean(ativas);
  }
  // + possuiNotificacoesAtivas() : boolean
  possuiNotificacoesAtivas() { return this.notificacoesAtivas; }
}
