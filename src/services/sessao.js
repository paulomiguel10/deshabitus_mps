// Sessão do usuário (infraestrutura, como o firebase.js): quem está logado e qual a jornada ativa.
// Não é caso de uso do diagrama. A View chega aqui só pelo C-GerenciarConta.
import { onAuthStateChanged } from 'firebase/auth';
import { auth, firebaseConfigurado } from './firebase';
import { Usuario } from '../model/Usuario';
import { buscarUm, paraBoolean } from '../database/banco';
import { atualizarEmailLocal, gravarUsuarioLocal } from '../database/consultas';
import { restaurarDaNuvem } from './sincronizacao';

// Monta o E-Usuario a partir do Firebase Auth + dados do aparelho
async function montarUsuario(usuarioFirebase) {
  const linha = await buscarUm('SELECT * FROM usuario WHERE id = ?', usuarioFirebase.uid);
  // O e-mail vale o do Firebase Auth (ele muda depois que a pessoa confirma a troca no perfil)
  const email = (usuarioFirebase.email ?? linha?.email ?? '').toLowerCase();
  const usuario = new Usuario({
    id: usuarioFirebase.uid,
    nome: linha?.nome ?? usuarioFirebase.displayName ?? '',
    email,
    aceiteTermos: paraBoolean(linha?.aceiteTermos),
    dataAceiteTermos: linha?.dataAceiteTermos ?? null,
    notificacoesAtivas: paraBoolean(linha?.notificacoesAtivas),
  });
  // Sessão salva, mas o usuário ainda não existe neste banco: grava (a jornada depende dele)
  if (!linha) await gravarUsuarioLocal(usuario);
  else if (linha.email !== email) await atualizarEmailLocal(usuario.id, email);
  return usuario;
}

// Avisa a cada login/logout (e ao abrir o app com a sessão salva). Retorna a função que para de observar.
export function observarSessao(aoMudar) {
  if (!firebaseConfigurado) return () => {};
  return onAuthStateChanged(auth, async (usuarioFirebase) => {
    if (!usuarioFirebase) {
      aoMudar(null);
      return;
    }
    await restaurarDaNuvem(await montarUsuario(usuarioFirebase)); // aparelho novo: espera o histórico
    // Lê de novo: no cadastro, o nome e o aceite (RN03) são gravados enquanto a restauração acontece
    aoMudar(await montarUsuario(usuarioFirebase));
  });
}

export async function carregarUsuarioLogado() {
  return auth?.currentUser ? montarUsuario(auth.currentUser) : null;
}

