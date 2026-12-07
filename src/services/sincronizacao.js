// Sincronização SQLite (principal) -> Cloud Firestore (cópia) — ADR-003, ADR-004, ADR-008, RN029.
//
//   1. Tudo é gravado primeiro no SQLite; registros e check-ins nascem com sincronizado = 0.
//   2. Os controllers publicam eventos no eventBus (ADR-009) quando os dados mudam.
//   3. Este módulo ASSINA esses eventos e também ouve a volta da internet (NetInfo).
//      Para cada jornada do usuário chama E-Jornada.sincronizarPendentes(), que envia os pendentes
//      e chama marcarSincronizado() em cada um.
//   4. Em aparelho novo, restaurarDaNuvem() baixa a cópia para o SQLite (1º login).
//
// Nada aqui bloqueia as telas: se falhar (sem internet, cota etc.), tenta de novo no próximo evento.
import NetInfo from '@react-native-community/netinfo';
import { eventBus, EVENTOS } from '../events/eventBus';
import { auth, firebaseConfigurado } from './firebase';
import { verificarConexao } from './conexao';
import { baixarColecao, baixarPerfil, enviarPerfil, TABELAS_COM_PENDENTES, TABELAS_ESTADO } from './nuvem';
import {
  carregarJornadasDoUsuario, carregarUsuarioLocal, importarDadosDaNuvem, possuiDadosLocais, restaurarAceiteTermos,
} from '../database/consultas';

let emAndamento = false;
let repetir = false;
let espera = null;

// Envia o perfil e os dados de todas as jornadas (ativa e encerradas) do usuário
export async function sincronizarUsuario(uid) {
  if (!firebaseConfigurado || !uid) return;
  if (emAndamento) { repetir = true; return; }
  emAndamento = true;
  try {
    if (!(await verificarConexao())) return;
    const perfil = await carregarUsuarioLocal(uid);
    if (perfil) await enviarPerfil(uid, perfil);
    for (const jornada of await carregarJornadasDoUsuario(uid)) {
      await jornada.sincronizarPendentes();
    }
  } catch (erro) {
    console.warn('[sincronização] vai tentar de novo depois:', erro?.message ?? erro);
  } finally {
    emAndamento = false;
    if (repetir) { repetir = false; agendar(uid); }
  }
}

// Junta vários eventos seguidos numa única sincronização
function agendar(uid = auth?.currentUser?.uid) {
  if (!uid) return;
  clearTimeout(espera);
  espera = setTimeout(() => sincronizarUsuario(uid), 1500);
}

// Liga a sincronização automática. Retorna a função que desliga.
export function iniciarSincronizacao() {
  if (!firebaseConfigurado) return () => {};
  const eventos = [
    EVENTOS.DADOS_LOCAIS_ALTERADOS, EVENTOS.HABITO_CADASTRADO, EVENTOS.MODO_ALTERADO,
    EVENTOS.JORNADA_REINICIADA, EVENTOS.JORNADA_ENCERRADA,
  ];
  const cancelar = eventos.map((e) => eventBus.on(e, (dados) => agendar(dados?.usuarioId)));
  const pararRede = NetInfo.addEventListener((estado) => {
    if (estado.isConnected) agendar(); // a internet voltou: envia o que ficou pendente
  });
  // ao abrir o app (sessão restaurada) e a cada login
  const pararSessao = auth.onAuthStateChanged((usuario) => usuario && agendar(usuario.uid));
  return () => {
    cancelar.forEach((c) => c());
    pararRede();
    pararSessao();
    clearTimeout(espera);
  };
}

// Aparelho novo: se não há nada deste usuário no SQLite, baixa a cópia do Firestore.
// Os registros baixados já entram como sincronizados. Nunca impede o login.
// O login (E-Usuario.autenticar) e a sessão (onAuthStateChanged) pedem a restauração ao mesmo
// tempo: as duas chamadas esperam a mesma restauração, para a tela inicial já abrir com a jornada.
const restauracoes = new Map();
export function restaurarDaNuvem(usuario) {
  if (!usuario?.id) return Promise.resolve(false);
  if (!restauracoes.has(usuario.id)) {
    restauracoes.set(usuario.id, restaurar(usuario).finally(() => restauracoes.delete(usuario.id)));
  }
  return restauracoes.get(usuario.id);
}

async function restaurar(usuario) {
  try {
    if (!firebaseConfigurado) return false;
    if (await possuiDadosLocais(usuario.id)) return false;
    if (!(await verificarConexao())) return false;
    // RN03: o aceite feito no cadastro (em outro aparelho) continua valendo
    const perfil = await baixarPerfil(usuario.id);
    if (perfil?.aceiteTermos) {
      await restaurarAceiteTermos(usuario.id, perfil.dataAceiteTermos);
      usuario.aceiteTermos = true;
      usuario.dataAceiteTermos = usuario.dataAceiteTermos ?? perfil.dataAceiteTermos ?? null;
    }
    const dados = {};
    for (const tabela of [...TABELAS_ESTADO, ...TABELAS_COM_PENDENTES]) {
      dados[tabela] = await baixarColecao(usuario.id, tabela);
    }
    if (dados.jornada.length === 0) return false;
    await importarDadosDaNuvem(usuario.id, dados);
    return true;
  } catch (erro) {
    console.warn('[sincronização] não foi possível baixar o histórico:', erro?.message ?? erro);
    return false;
  }
}
