// Erro de regra de negócio: a mensagem é mostrada direto para o usuário na tela.
export class ErroNegocio extends Error {
  // codigo: o código do Firebase, quando houver (ex.: 'auth/email-already-in-use'), para a tela oferecer
  // o próximo passo certo (entrar ou recuperar a senha)
  constructor(mensagem, codigo = null) {
    super(mensagem);
    this.name = 'ErroNegocio';
    this.codigo = codigo;
  }
}
