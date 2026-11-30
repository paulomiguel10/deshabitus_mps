// C-UsarWidgets — UC07 – Visualizar widgets de tela inicial
// FORA DO MVP: widgets exigem build nativo (EAS) e não rodam no Expo Go. Nenhuma tela chama este controller.
// Controller: recebe as ações da tela (F-) e aplica as regras usando as entidades (E-).
import { pendente } from '../utils/pendente';

export const UsarWidgets = {
  obterResumoProgresso() {
    return pendente('UsarWidgets.obterResumoProgresso');
  },
  aparelhoBloqueado() {
    return pendente('UsarWidgets.aparelhoBloqueado');
  },
};
