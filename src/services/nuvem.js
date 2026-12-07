// Operações no Cloud Firestore usadas pelas entidades e pela sincronização (ADR-003, ADR-004).
// Estrutura: usuarios/{uid} (perfil) e usuarios/{uid}/{tabela}/{id} — o id é o UUID gerado no
// aparelho, então reenviar o mesmo registro não duplica (RN029). Só o dono lê e grava (RN02).
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';
import { firestore } from './firebase';

// No DC-ENTIDADE só E-RegistroTentacao e E-CheckInEsforco têm o atributo "sincronizado" (RN029).
export const TABELAS_COM_PENDENTES = ['registroTentacao', 'checkInEsforco'];
// Estas vão inteiras a cada sincronização (poucos registros por usuário).
export const TABELAS_ESTADO = ['jornada', 'habito', 'conquista'];

// O Firestore não aceita undefined; o campo "sincronizado" é só do aparelho
const limpar = (dados) =>
  Object.fromEntries(Object.entries(dados).filter(([k, v]) => v !== undefined && k !== 'sincronizado'));

export function enviarDocumento(uid, tabela, id, dados) {
  return setDoc(doc(firestore, 'usuarios', uid, tabela, id), limpar(dados), { merge: true });
}

export function enviarPerfil(uid, dados) {
  return setDoc(doc(firestore, 'usuarios', uid), limpar(dados), { merge: true });
}

// Perfil salvo na nuvem (usuarios/{uid}): usado em aparelho novo para não perder o aceite dos termos (RN03)
export async function baixarPerfil(uid) {
  const documento = await getDoc(doc(firestore, 'usuarios', uid));
  return documento.exists() ? documento.data() : null;
}

export async function baixarColecao(uid, tabela) {
  const documentos = await getDocs(collection(firestore, 'usuarios', uid, tabela));
  return documentos.docs.map((d) => ({ ...d.data(), id: d.id }));
}

// RN04: apaga a cópia na nuvem de todos os dados do usuário (usuarios/{uid}/...)
export async function apagarDadosDoUsuario(uid) {
  for (const tabela of [...TABELAS_COM_PENDENTES, ...TABELAS_ESTADO, 'desafios']) {
    const documentos = await getDocs(collection(firestore, 'usuarios', uid, tabela));
    await Promise.all(documentos.docs.map((d) => deleteDoc(d.ref)));
  }
  await deleteDoc(doc(firestore, 'usuarios', uid));
}
