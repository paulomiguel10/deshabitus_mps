// Consultas de apoio que NÃO são operações do DC-ENTIDADE (login e sincronização).
import { buscarTodos, buscarUm, deBoolean, emTransacao, executar, paraBoolean } from './banco';
import { Jornada } from '../model/Jornada';

// LACUNA NO DIAGRAMA: E-Usuario não tem operação para gravar um usuário novo.
// O cadastro (E-Usuario.cadastrar) e o 1º login num aparelho usam esta função.
// Se o usuário já existe no aparelho: atualiza nome e email; o aceite (RN03) só pode passar de
// "não" para "sim" (a sessão do Firebase às vezes grava o usuário antes do cadastro terminar).
// Notificações são mantidas. A senha nunca é gravada aqui (RNF04).
// Aparelho com mais de uma conta: se outra conta (id diferente) ainda guarda este e-mail aqui, ela perdeu o
// e-mail (foi excluída ou trocou de e-mail). O e-mail dela é marcado como antigo (UNIQUE no banco) e os dados
// dela ficam intactos; se ela entrar de novo, a sessão grava o e-mail atual.
export async function gravarUsuarioLocal(usuario) {
  await executar(
    "UPDATE usuario SET email = email || '#antigo-' || id WHERE email = ? AND id <> ?",
    usuario.email, usuario.id
  );
  return executar(
    `INSERT INTO usuario (id, nome, email, aceiteTermos, dataAceiteTermos, notificacoesAtivas)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       nome = excluded.nome,
       email = excluded.email,
       aceiteTermos = MAX(aceiteTermos, excluded.aceiteTermos),
       dataAceiteTermos = COALESCE(dataAceiteTermos, excluded.dataAceiteTermos)`,
    usuario.id, usuario.nome, usuario.email, deBoolean(usuario.aceiteTermos),
    usuario.dataAceiteTermos, deBoolean(usuario.notificacoesAtivas)
  );
}

// Aparelho novo: o aceite dos termos (RN03) vem do perfil salvo na nuvem. Só passa de "não" para "sim".
export function restaurarAceiteTermos(usuarioId, dataAceiteTermos) {
  return executar(
    'UPDATE usuario SET aceiteTermos = 1, dataAceiteTermos = COALESCE(dataAceiteTermos, ?) WHERE id = ?',
    dataAceiteTermos ?? null, usuarioId
  );
}

// O e-mail da conta é o do Firebase Auth: depois de confirmar a troca (verifyBeforeUpdateEmail),
// o aparelho passa a usar o novo. Sem isso, os convites de desafio iam para o e-mail antigo.
export async function atualizarEmailLocal(usuarioId, email) {
  await executar("UPDATE usuario SET email = email || '#antigo-' || id WHERE email = ? AND id <> ?", email, usuarioId);
  return executar('UPDATE usuario SET email = ? WHERE id = ?', email, usuarioId);
}

// ---------- Sincronização (ADR-008) ----------

export function carregarUsuarioLocal(usuarioId) {
  return buscarUm('SELECT id, nome, email, aceiteTermos, dataAceiteTermos, notificacoesAtivas FROM usuario WHERE id = ?', usuarioId);
}

// Todas as jornadas do usuário (ativa e encerradas), para enviar à nuvem
export async function carregarJornadasDoUsuario(usuarioId) {
  const linhas = await buscarTodos('SELECT * FROM jornada WHERE usuarioId = ?', usuarioId);
  return linhas.map((l) => new Jornada({ ...l, ativa: paraBoolean(l.ativa) }));
}

export async function possuiDadosLocais(usuarioId) {
  return (await buscarUm('SELECT 1 FROM jornada WHERE usuarioId = ? LIMIT 1', usuarioId)) !== null;
}

// Grava no SQLite a cópia baixada do Firestore (aparelho novo). INSERT OR IGNORE: nunca duplica.
// A ordem respeita as composições (jornada antes de hábito, registros, check-ins e conquistas).
export function importarDadosDaNuvem(usuarioId, dados) {
  return emTransacao(async () => {
    for (const j of dados.jornada) {
      await executar(
        'INSERT OR IGNORE INTO jornada (id, usuarioId, dataInicio, dataUltimoReinicio, metaDias, modo, ativa) VALUES (?, ?, ?, ?, ?, ?, ?)',
        j.id, usuarioId, j.dataInicio, j.dataUltimoReinicio ?? null, j.metaDias ?? null, j.modo, j.ativa ? 1 : 0
      );
    }
    for (const h of dados.habito) {
      await executar(
        'INSERT OR IGNORE INTO habito (id, jornadaId, nome, consumoDiario, custoUnitario, tempoMedioConsumo) VALUES (?, ?, ?, ?, ?, ?)',
        h.id, h.jornadaId, h.nome, h.consumoDiario, h.custoUnitario, h.tempoMedioConsumo
      );
    }
    for (const r of dados.registroTentacao) {
      await executar(
        `INSERT OR IGNORE INTO registroTentacao (id, jornadaId, gatilhoId, dataHora, resultado, motivoLivre, observacao, sincronizado)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
        r.id, r.jornadaId, r.gatilhoId ?? null, r.dataHora, r.resultado, r.motivoLivre ?? null, r.observacao ?? null
      );
    }
    for (const c of dados.checkInEsforco) {
      await executar(
        'INSERT OR IGNORE INTO checkInEsforco (id, jornadaId, data, nivel, observacao, sincronizado) VALUES (?, ?, ?, ?, ?, 1)',
        c.id, c.jornadaId, c.data, c.nivel, c.observacao ?? null
      );
    }
    for (const c of dados.conquista) {
      await executar(
        'INSERT OR IGNORE INTO conquista (id, jornadaId, tipo, nome, diasNecessarios) VALUES (?, ?, ?, ?, ?)',
        c.id, c.jornadaId, c.tipo, c.nome, c.diasNecessarios
      );
    }
  });
}
