// C-RegistrarGatilho — UC06 Registrar gatilho e recaída (VCP11: E-Jornada, E-RegistroTentacao, E-Gatilho, E-Conquista)
import { Gatilho } from '../model/Gatilho';
import { Resultado } from '../model/enums';
import { ErroNegocio } from '../utils/erros';
import { agora, hoje } from '../utils/datas';
import { verificarConexao } from '../services/conexao';
import { eventBus, EVENTOS } from '../events/eventBus';

// A View recebe as constantes do diagrama pelo controller (MVC: F- fala só com C-)
export { Resultado };

let rascunho = {};

export const RegistrarGatilho = {
  // verificarConexao() : boolean — com internet, o registro já sobe para a nuvem (RN029, ADR-008)
  verificarConexao,

  // iniciarRegistro(resultado?) : { gatilhos, dataHora, resultado }
  // dataHora preenchida automaticamente (RN015); resultado pode vir do SOS (RN028)
  async iniciarRegistro(resultado = null) {
    rascunho = { dataHora: agora(), resultado, gatilho: null, motivoLivre: null, observacao: null };
    return { gatilhos: await Gatilho.listarGatilhos(), dataHora: rascunho.dataHora, resultado };
  },

  // alterarDataHora(dataHora) : void — editável, nunca futura (RN015)
  alterarDataHora(dataHora) {
    if (!dataHora || dataHora > agora()) throw new ErroNegocio('A data e hora não podem ser no futuro.');
    rascunho.dataHora = dataHora;
  },

  // informarMotivo(gatilho, motivoLivre, observacao) : void — todos opcionais (RN016)
  informarMotivo(gatilho, motivoLivre, observacao) {
    Object.assign(rascunho, { gatilho: gatilho ?? null, motivoLivre: motivoLivre ?? null, observacao: observacao ?? null });
  },

  // informarResultado(resultado) : void
  informarResultado(resultado) {
    if (!Object.values(Resultado).includes(resultado)) throw new ErroNegocio('Informe se você resistiu ou recaiu.');
    rascunho.resultado = resultado;
  },

  // salvarRegistro(jornada) : void
  async salvarRegistro(jornada) {
    const { dataHora, resultado, gatilho, motivoLivre, observacao } = rascunho;
    if (!resultado) throw new ErroNegocio('Informe se você resistiu ou recaiu.');
    await jornada.registrarTentacao(dataHora, resultado, gatilho, motivoLivre, observacao);
    await jornada.verificarConquistas(); // RN018: resistir não muda contagem; conquistas nunca são removidas (RN024)
    rascunho = {};
    // ADR-009: avisa quem se interessa (sincronização, desafios, telas abertas) sem chamar cada módulo
    eventBus.emit(EVENTOS.REGISTRO_CRIADO, { usuarioId: jornada.usuarioId });
    // Sem internet fica pendente; a sincronização envia quando a conexão voltar (RNF010)
    if (await this.verificarConexao()) eventBus.emit(EVENTOS.DADOS_LOCAIS_ALTERADOS, { usuarioId: jornada.usuarioId });
  },

  // recomecarJornada(jornada) : void — opção dada ao usuário depois de uma recaída (RN019)
  async recomecarJornada(jornada) {
    await jornada.recomecar();
    eventBus.emit(EVENTOS.JORNADA_REINICIADA, { usuarioId: jornada.usuarioId });
  },

  // obterGatilhoMaisFrequente(jornada) : E-Gatilho | null (RN020: a partir de 3 registros)
  obterGatilhoMaisFrequente(jornada) {
    return jornada.obterGatilhoMaisFrequente(jornada.dataInicio, hoje());
  },

  // obterContagemGatilhos(jornada) : { modo, total, itens, maisFrequente } — dados do gráfico (RF06)
  // LACUNA NO DIAGRAMA (incluir no Astah). Período: desde o início da jornada.
  async obterContagemGatilhos(jornada) {
    const itens = await jornada.obterContagemGatilhos(jornada.dataInicio, hoje());
    const total = itens.reduce((soma, g) => soma + g.total, 0);
    const maisFrequente = await this.obterGatilhoMaisFrequente(jornada); // RN020: só com 3+ registros
    return {
      modo: jornada.obterModo(), // RN09: no modo cego, sem números
      total,
      itens,
      maisFrequente: maisFrequente?.descricao ?? null,
    };
  },
};
