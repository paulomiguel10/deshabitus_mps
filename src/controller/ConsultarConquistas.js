// C-ConsultarConquistas — UC09 Consultar medalhas e conquistas (VCP08: E-Jornada -> E-Conquista)
import { INTERVALO_MANUTENCAO, MARCOS_DIAS, MEDALHAS } from '../model/regras';

// A View recebe as constantes do diagrama pelo controller (MVC: F- fala só com C-)
export { TipoConquista } from '../model/enums';

export const ConsultarConquistas = {
  // consultarConquistas(jornada) : { modo, diasConsecutivos, marcoAtingido, proximoMarco, conquistas,
  //                                 marcos, medalhas, intervaloManutencao }
  // As regras (marcos e medalhas, RN022/RN023) vão junto para a tela não importar o model.
  // metaDias: a meta pessoal do cadastro (UC02, opcional) — antes era gravada e não aparecia em lugar nenhum
  async consultarConquistas(jornada) {
    if (!jornada) return null; // a jornada acabou de ser encerrada: a navegação já está saindo da aba
    await jornada.verificarConquistas(); // concede o que já foi alcançado (RN022, RN023, RN024)
    const dias = jornada.calcularDiasConsecutivos();
    return {
      metaDias: jornada.metaDias ?? null,
      metaAlcancada: Boolean(jornada.metaDias) && dias >= jornada.metaDias,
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
