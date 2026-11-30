// C-ConsultarConquistas — UC10 Consultar medalhas e conquistas (VCP08: E-Jornada -> E-Conquista)
import { INTERVALO_MANUTENCAO, MARCOS_DIAS, MEDALHAS } from '../model/regras';

// A View recebe as constantes do diagrama pelo controller (MVC: F- fala só com C-)
export { TipoConquista } from '../model/enums';

export const ConsultarConquistas = {
  // consultarConquistas(jornada) : { modo, diasConsecutivos, marcoAtingido, proximoMarco, conquistas,
  //                                 marcos, medalhas, intervaloManutencao }
  // As regras (marcos e medalhas, ADR-010) vão junto para a tela não importar o model.
  async consultarConquistas(jornada) {
    await jornada.verificarConquistas(); // concede o que já foi alcançado (RN022, RN023, RN024)
    return {
      modo: jornada.obterModo(), // a tela usa o modo para esconder os números (RN09)
      diasConsecutivos: jornada.calcularDiasConsecutivos(),
      marcoAtingido: jornada.obterMarcosAtingidos(),
      proximoMarco: jornada.obterProximoMarco(),
      conquistas: await jornada.obterConquistas(),
      marcos: MARCOS_DIAS,
      medalhas: MEDALHAS,
      intervaloManutencao: INTERVALO_MANUTENCAO,
    };
  },
};
