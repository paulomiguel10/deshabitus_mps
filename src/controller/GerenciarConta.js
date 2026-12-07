// C-GerenciarConta — UC01 Gerenciar conta e perfil (VCP01)
// Controller: recebe as ações da F-TelaConta e aplica as regras usando o E-Usuario.
// Cadastro, login, recuperação de senha, alteração e exclusão exigem internet (RNF10).
import { Usuario } from '../model/Usuario';
import { firebaseConfigurado } from '../services/firebase';
import { verificarConexao } from '../services/conexao';
import { carregarUsuarioLogado, observarSessao } from '../services/sessao';
import { cancelarTodas, possuiPermissao } from '../services/notificacoes';
import { sincronizarUsuario } from '../services/sincronizacao';
import { eventBus, EVENTOS } from '../events/eventBus';
import { ConfigurarNotificacoes } from './ConfigurarNotificacoes';
import { ErroNegocio } from '../utils/erros';

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function exigirConexao(acao) {
  if (!firebaseConfigurado) {
    throw new ErroNegocio('Firebase não configurado neste computador: crie o arquivo .env (TUTORIAL.md, seção 4).');
  }
  if (!(await verificarConexao())) {
    throw new ErroNegocio(`Sem internet. ${acao} precisa de conexão; o resto do app funciona offline.`);
  }
}

function validarNomeEmail(nome, email) {
  if (!nome?.trim() || !email?.trim()) throw new ErroNegocio('Preencha nome e e-mail.');
  if (!EMAIL_VALIDO.test(email.trim())) throw new ErroNegocio('E-mail inválido.');
}

export const GerenciarConta = {
  verificarConexao,

  // Sessão (apoio para a View não acessar Firebase nem banco): quem está logado e a jornada ativa
  nuvemConfigurada: firebaseConfigurado,
  observarSessao,
  carregarUsuarioLogado,
  obterJornadaAtiva: (usuario) => (usuario ? usuario.obterJornadaAtiva() : Promise.resolve(null)),

  // acompanharJornada(aoMudar) : função que desliga — LACUNA NO DIAGRAMA (ADR-009)
  // Avisa a sessão sempre que a jornada muda (registro, recomeço, troca de modo, cadastro, encerramento),
  // para todas as telas (economia, progresso, gráfico de gatilhos) se atualizarem sozinhas.
  acompanharJornada(aoMudar) {
    const eventos = [
      EVENTOS.HABITO_CADASTRADO, EVENTOS.JORNADA_REINICIADA, EVENTOS.JORNADA_ENCERRADA,
      EVENTOS.MODO_ALTERADO, EVENTOS.REGISTRO_CRIADO,
    ];
    const cancelar = eventos.map((e) => eventBus.on(e, (dados) => aoMudar(dados)));
    return () => cancelar.forEach((c) => c());
  },

  // cadastrarConta(nome, email, senha, aceiteTermos) : E-Usuario
  async cadastrarConta(nome, email, senha, aceiteTermos) {
    validarNomeEmail(nome, email);
    if (!senha || senha.length < 6) throw new ErroNegocio('A senha precisa ter pelo menos 6 caracteres.');
    if (!aceiteTermos) throw new ErroNegocio('Para criar a conta, aceite os termos de uso e o tratamento dos seus dados.'); // RN03
    await exigirConexao('O cadastro');
    // RN01 é garantida pelo Firebase Authentication, que conhece todas as contas. Antes o app também
    // olhava o banco do aparelho, e um usuário antigo guardado ali bloqueava o cadastro de um e-mail que
    // já estava livre (conta excluída, ou apagada no Firebase).
    return Usuario.cadastrar(nome, email, senha); // RN01 no servidor, RN03 com a data do aceite
  },

  // fazerLogin(email, senha) : E-Usuario
  async fazerLogin(email, senha) {
    if (!email?.trim() || !senha) throw new ErroNegocio('Informe e-mail e senha.');
    await exigirConexao('O login');
    const usuario = await Usuario.autenticar(email, senha);
    // Notificações são do aparelho: voltam a ser agendadas se esta conta as tinha ligado (RN025)
    try {
      if (usuario.possuiNotificacoesAtivas() && (await possuiPermissao())) await ConfigurarNotificacoes.agendarNotificacoes();
    } catch (erro) {
      console.warn('[conta] notificações não reagendadas:', erro?.message ?? erro);
    }
    return usuario;
  },

  // sairDaConta(usuario) : void — LACUNA NO DIAGRAMA (incluir no Astah)
  // Volta para o login e permite entrar com outra conta.
  async sairDaConta(usuario) {
    // Antes de sair, tenta enviar à nuvem o que ainda está pendente (RN029). Sem internet, fica no aparelho
    // e sobe no próximo login desta conta.
    try {
      await sincronizarUsuario(usuario.id);
    } catch {
      // nunca impede a saída
    }
    await cancelarTodas(); // as notificações agendadas eram desta conta
    await usuario.sairDaConta(); // a sessão avisa as telas e a navegação volta para o login
  },

  // recuperarSenha(email) : void
  async recuperarSenha(email) {
    if (!email?.trim() || !EMAIL_VALIDO.test(email.trim())) throw new ErroNegocio('Informe um e-mail válido.');
    await exigirConexao('A recuperação de senha');
    await new Usuario({ email }).recuperarSenha();
  },

  // atualizarPerfil(usuario, nome, email) : void
  async atualizarPerfil(usuario, nome, email) {
    validarNomeEmail(nome, email);
    await exigirConexao('A alteração do perfil');
    await usuario.atualizarDados(nome, email);
  },

  // excluirConta(usuario, senha) : void  (RN04) — a senha confirma a exclusão
  async excluirConta(usuario, senha) {
    if (!senha) throw new ErroNegocio('Digite sua senha para confirmar a exclusão.');
    await exigirConexao('A exclusão da conta');
    await usuario.excluirConta(senha);
    await cancelarTodas(); // RN04: não sobra notificação agendada da conta apagada
  },
};
