// E-Mensagem (DC-ENTIDADE) — Firestore
// Associações: E-Desafio contem (1 — 0..*) · E-Usuario autor (1 — 0..*)
// autorNome e dataHora não estão no diagrama: servem para mostrar o mural em ordem, com o nome.
export class Mensagem {
  constructor({ id, desafioId, autorId, autorNome = '', texto, dataHora = null } = {}) {
    this.id = id;
    this.desafioId = desafioId;
    this.autorId = autorId;
    this.autorNome = autorNome;
    this.texto = texto;       // char
    this.dataHora = dataHora; // int (ms)
  }
}
