// Desafios em grupo no Cloud Firestore (UC04 — a única parte do app que depende de internet).
// Estrutura (ver firestore.rules):
//   desafios/{id}                         { nome, criadorId, dataCriacao }
//   desafios/{id}/participantes/{uid}     { nome, diasProgresso, dataIngresso }   RN012: só os dias
//   desafios/{id}/mensagens/{id}          { autorId, autorNome, texto, dataHora }
//   convites/{desafioId_email}            { desafioId, desafioNome, remetenteId, remetenteNome,
//                                           convidadoEmail, status, dataCriacao }  RN011
//   usuarios/{uid}/desafios/{desafioId}   { nome }  — lista particular "meus desafios"
// Atualização em tempo real só na tela do desafio (ADR-004).
import {
  collection, deleteDoc, doc, getCountFromServer, getDocs, onSnapshot, orderBy, query,
  setDoc, updateDoc, where,
} from 'firebase/firestore';
import { firestore } from './firebase';

const ref = (...caminho) => doc(firestore, ...caminho);
const col = (...caminho) => collection(firestore, ...caminho);
const comId = (d) => ({ ...d.data(), id: d.id });

// Desafio
export const gravarDesafio = (id, dados) => setDoc(ref('desafios', id), dados);
export const apagarDesafio = (id) => deleteDoc(ref('desafios', id));

// Participantes
export const gravarParticipante = (desafioId, uid, dados) =>
  setDoc(ref('desafios', desafioId, 'participantes', uid), dados, { merge: true });
export const apagarParticipante = (desafioId, uid) => deleteDoc(ref('desafios', desafioId, 'participantes', uid));
export const listarParticipantes = async (desafioId) =>
  (await getDocs(col('desafios', desafioId, 'participantes'))).docs.map(comId);
export const contarParticipantes = async (desafioId) =>
  (await getCountFromServer(col('desafios', desafioId, 'participantes'))).data().count;
export const ouvirParticipantes = (desafioId, aoMudar, aoErro) =>
  onSnapshot(col('desafios', desafioId, 'participantes'), (s) => aoMudar(s.docs.map(comId)), aoErro);

// Mensagens
export const gravarMensagem = (desafioId, id, dados) => setDoc(ref('desafios', desafioId, 'mensagens', id), dados);
export const ouvirMensagens = (desafioId, aoMudar, aoErro) =>
  onSnapshot(query(col('desafios', desafioId, 'mensagens'), orderBy('dataHora')), (s) => aoMudar(s.docs.map(comId)), aoErro);
export async function apagarMensagensDoAutor(desafioId, uid) {
  const s = await getDocs(query(col('desafios', desafioId, 'mensagens'), where('autorId', '==', uid)));
  await Promise.all(s.docs.map((d) => deleteDoc(d.ref)));
}

// Convites
export const idConvite = (desafioId, email) => `${desafioId}_${email}`;
export const gravarConvite = (id, dados) => setDoc(ref('convites', id), dados);
export const atualizarConvite = (id, dados) => updateDoc(ref('convites', id), dados);
export const apagarConvite = (id) => deleteDoc(ref('convites', id));
const consultaConvitesRecebidos = (email) =>
  query(col('convites'), where('convidadoEmail', '==', email), where('status', '==', 'PENDENTE'));
// Tempo real: o convite aparece na hora para quem está com a tela de desafios aberta
export const ouvirConvitesRecebidos = (email, aoMudar, aoErro) =>
  onSnapshot(consultaConvitesRecebidos(email), (s) => aoMudar(s.docs.map(comId)), aoErro);
export const listarConvitesRecebidos = async (email) =>
  (await getDocs(query(col('convites'), where('convidadoEmail', '==', email), where('status', '==', 'PENDENTE')))).docs.map(comId);
export async function apagarConvitesDoUsuario(uid, email) {
  const enviados = await getDocs(query(col('convites'), where('remetenteId', '==', uid)));
  const recebidos = await getDocs(query(col('convites'), where('convidadoEmail', '==', email)));
  await Promise.all([...enviados.docs, ...recebidos.docs].map((d) => deleteDoc(d.ref)));
}

// Lista particular dos desafios do usuário
export const registrarDesafioDoUsuario = (uid, desafioId, nome) => setDoc(ref('usuarios', uid, 'desafios', desafioId), { nome });
export const removerDesafioDoUsuario = (uid, desafioId) => deleteDoc(ref('usuarios', uid, 'desafios', desafioId));
export const listarDesafiosDoUsuario = async (uid) => (await getDocs(col('usuarios', uid, 'desafios'))).docs.map(comId);
