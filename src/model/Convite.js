// E-Convite (DC-ENTIDADE) — Firestore
// Associações: E-Desafio gera (1 — 0..*) · E-Usuario convidado (1 — 0..*) · E-Usuario remetente (1 — 0..*)
// O convidado é guardado pelo e-mail da conta (não há lista pública de usuários — RN02).
import { StatusConvite } from './enums';
import { apagarConvite, atualizarConvite } from '../services/desafiosNuvem';

export class Convite {
  constructor({ id, desafioId, desafioNome = '', remetenteId, remetenteNome = '', convidadoEmail,
    status = StatusConvite.PENDENTE } = {}) {
    this.id = id;
    this.desafioId = desafioId;
    this.desafioNome = desafioNome;
    this.remetenteId = remetenteId;
    this.remetenteNome = remetenteNome;
    this.convidadoEmail = convidadoEmail;
    this.status = status; // StatusConvite
  }

  paraNuvem() {
    const { desafioId, desafioNome, remetenteId, remetenteNome, convidadoEmail, status } = this;
    return { desafioId, desafioNome, remetenteId, remetenteNome, convidadoEmail, status };
  }

  // + aceitar() : void
  async aceitar() {
    await atualizarConvite(this.id, { status: StatusConvite.ACEITO });
    this.status = StatusConvite.ACEITO;
  }

  // Recusar = apagar o convite (o StatusConvite do diagrama só tem PENDENTE e ACEITO)
  async recusar() {
    await apagarConvite(this.id);
  }
}
