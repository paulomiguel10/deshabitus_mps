// C-ConfigurarNotificacoes — UC07 Configurar notificações motivacionais (VCP06: F-TelaConfiguracoes,
// F-Notificacao, E-Usuario). Notificações locais, agendadas no aparelho (ADR-004).
// {RN025: só com autorização; pode desligar a qualquer momento}
// {RN026 / RNF05: texto neutro, sem o nome do hábito, com o aparelho bloqueado}
// {RN09: no modo cego, nada de números} — por isso as mensagens não têm nome do hábito nem números.
import {
  abrirConfiguracoesDoCelular, agendarSemanal, cancelarTodas, pedirPermissao, possuiPermissao,
} from '../services/notificacoes';
import { Notificacao, TITULO_NOTIFICACAO } from '../view/Notificacao';
import { HORARIOS_NOTIFICACAO } from '../model/regras';
import { ErroNegocio } from '../utils/erros';

// Mensagens neutras: sem o nome do hábito e sem números, mesmo com o aparelho desbloqueado (RN026, RN09, RNF05).
export const MENSAGENS = [
  'Você está indo bem. Um passo de cada vez.',
  'Respire fundo. Você está no controle do seu dia.',
  'Cada dia conta. Siga firme.',
  'Lembrete do dia: cuide de você.',
  'Se a vontade apertar, o SOS está a um toque.',
  'Pequenas escolhas fazem uma grande diferença.',
  'Orgulhe-se do caminho que você já fez.',
];

export const ConfigurarNotificacoes = {
  // alterarNotificacoes(usuario, ativas) : { ativas, permissaoNegada }
  async alterarNotificacoes(usuario, ativas) {
    if (ativas) {
      const permitido = await pedirPermissao(); // RN025
      if (!permitido) {
        await usuario.definirNotificacoes(false);
        return { ativas: false, permissaoNegada: true };
      }
      try {
        await this.agendarNotificacoes();
      } catch (erro) {
        await cancelarTodas(); // não deixa metade agendada
        throw new ErroNegocio(`Não foi possível agendar as notificações neste aparelho. (${erro?.message ?? erro})`);
      }
      await usuario.definirNotificacoes(true); // só marca como ativa depois de agendar
      return { ativas: true, permissaoNegada: false };
    }
    await usuario.definirNotificacoes(false);
    await this.cancelarNotificacoes();
    return { ativas: false, permissaoNegada: false };
  },

  // agendarNotificacoes() : void — uma mensagem diferente para cada dia da semana e horário
  async agendarNotificacoes() {
    await cancelarTodas(); // evita agendar em dobro
    let i = 0;
    for (let dia = 1; dia <= 7; dia += 1) {
      for (const { hora, minuto } of HORARIOS_NOTIFICACAO) {
        await agendarSemanal(TITULO_NOTIFICACAO, this.textoNeutro(i), dia, hora, minuto);
        i += 1;
      }
    }
  },

  // cancelarNotificacoes() : void
  cancelarNotificacoes() {
    return cancelarTodas();
  },

  // enviarNotificacao(aparelhoBloqueado) : void — mostra uma mensagem agora (usada para testar no Ajustes)
  async enviarNotificacao(aparelhoBloqueado = this.aparelhoBloqueado()) {
    if (!(await possuiPermissao())) return false;
    await Notificacao.exibir(this.textoNeutro(new Date().getDay(), aparelhoBloqueado));
    return true;
  },

  // aparelhoBloqueado() : boolean
  // Notificações agendadas são montadas antes, e o sistema não avisa se a tela vai estar bloqueada
  // na hora da entrega. Por isso o app considera sempre "bloqueado" e usa só texto neutro (RNF05).
  aparelhoBloqueado() {
    return true;
  },

  // Texto da mensagem: sempre neutro (RN026) e sem números (RN09)
  textoNeutro(indice) {
    return MENSAGENS[indice % MENSAGENS.length];
  },

  possuiPermissao,
  abrirConfiguracoesDoCelular,
};
