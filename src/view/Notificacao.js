// F-Notificacao — UC08 (VCP06). A "tela" aqui é a notificação do sistema operacional.
// Recebe do C-ConfigurarNotificacoes um texto já neutro (RN026, RNF05) e sem números no modo cego (RN09).
import { mostrarAgora } from '../services/notificacoes';

export const TITULO_NOTIFICACAO = 'Deshabitus';

export const Notificacao = {
  // + exibir(texto : char) : void
  exibir(texto) {
    return mostrarAgora(TITULO_NOTIFICACAO, texto);
  },
};
