// C-RegistrarCheckIn — UC09 Registrar check-in de esforço (VCP07: E-Jornada -> E-CheckInEsforco)
// RN021: nível de 1 a 5, um por dia, observação opcional.
import { verificarConexao } from '../services/conexao';
import { eventBus, EVENTOS } from '../events/eventBus';
export const RegistrarCheckIn = {
  // verificarConexao() : boolean — com internet, o check-in já sobe para a nuvem (RN029, ADR-008)
  verificarConexao,

  // registrarCheckIn(jornada, nivel, observacao) : void
  async registrarCheckIn(jornada, nivel, observacao) {
    await jornada.registrarCheckIn(nivel, observacao);
    eventBus.emit(EVENTOS.REGISTRO_CRIADO, { usuarioId: jornada.usuarioId }); // ADR-009
    if (await this.verificarConexao()) eventBus.emit(EVENTOS.DADOS_LOCAIS_ALTERADOS, { usuarioId: jornada.usuarioId });
  },
};
