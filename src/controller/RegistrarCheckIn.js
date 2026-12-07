// C-RegistrarCheckIn — UC08 Registrar check-in de esforço (VCP07: E-Jornada -> E-CheckInEsforco)
// RN021: nível de 1 a 5, um por dia, observação opcional.
import { verificarConexao } from '../services/conexao';
import { eventBus, EVENTOS } from '../events/eventBus';
import { hoje } from '../utils/datas';
export const RegistrarCheckIn = {
  // verificarConexao() : boolean — com internet, o check-in já sobe para a nuvem (RN029, ADR-008)
  verificarConexao,

  // consultarSemana(jornada) : { feitoHoje, semana[] } — LACUNA NO DIAGRAMA (usa as operações do E-Jornada
  // possuiCheckInHoje e obterCheckInsSemana). A tela avisa antes se o check-in de hoje já foi feito (RN021).
  async consultarSemana(jornada) {
    if (!jornada) return { feitoHoje: false, semana: [] };
    return {
      feitoHoje: await jornada.possuiCheckInHoje(),
      semana: (await jornada.obterCheckInsSemana()).map((c) => ({ data: c.data, nivel: c.nivel })),
    };
  },

  // registrarCheckIn(jornada, nivel, observacao) : { modo, economia, tempoPoupado }
  // Devolve o resumo da economia até agora (RN013/RN014) para a tela mostrar logo após salvar.
  async registrarCheckIn(jornada, nivel, observacao) {
    await jornada.registrarCheckIn(nivel, observacao);
    eventBus.emit(EVENTOS.REGISTRO_CRIADO, { usuarioId: jornada.usuarioId }); // ADR-009
    if (await this.verificarConexao()) eventBus.emit(EVENTOS.DADOS_LOCAIS_ALTERADOS, { usuarioId: jornada.usuarioId });
    const fim = hoje();
    return {
      modo: jornada.obterModo(), // RN09: no modo cego a tela não mostra os valores
      economia: await jornada.calcularEconomia(jornada.dataInicio, fim),
      tempoPoupado: await jornada.calcularTempoPoupado(jornada.dataInicio, fim),
    };
  },
};
