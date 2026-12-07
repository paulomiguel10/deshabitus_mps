// E-Habito (DC-ENTIDADE) — parte da E-Jornada: acompanha (Jornada 1 ◆ 1 Habito)

export class Habito {
  constructor({ id, jornadaId, nome, consumoDiario, custoUnitario, tempoMedioConsumo } = {}) {
    this.id = id;
    this.jornadaId = jornadaId;                 // composição: o hábito pertence à jornada
    this.nome = nome;                           // char
    this.consumoDiario = consumoDiario;         // int
    this.custoUnitario = custoUnitario;         // double
    this.tempoMedioConsumo = tempoMedioConsumo; // int (minutos)
  }

  // + possuiDadosCompletos() : boolean  (RN06)
  // RN06: consumo diário e custo unitário obrigatórios · RN08: tempo médio obrigatório
  // (custo 0 é aceito: hábitos como redes sociais não custam dinheiro)
  possuiDadosCompletos() {
    const inteiroPositivo = (v) => Number.isInteger(v) && v > 0;
    return Boolean(this.nome?.trim())
      && inteiroPositivo(this.consumoDiario)
      && typeof this.custoUnitario === 'number' && Number.isFinite(this.custoUnitario) && this.custoUnitario >= 0
      && inteiroPositivo(this.tempoMedioConsumo);
  }
  // Consumo evitado = consumo previsto pela frequência diária (só vezes inteiras) menos as recaídas,
  // porque cada recaída é um consumo que aconteceu (RN013). Ex.: 10 por dia, ao meio-dia = 5 previstos;
  // com 1 recaída, 4 evitados.
  consumoEvitado(dias, recaidas = 0) {
    const previsto = Math.floor(Math.max(0, dias) * this.consumoDiario + 1e-9);
    return Math.max(0, previsto - Math.max(0, recaidas));
  }
  // + calcularEconomia(dias : double, recaidas : int) : double  (RN013)
  // custo unitário × consumo evitado, em reais com 2 casas
  calcularEconomia(dias, recaidas = 0) {
    return Math.round(this.consumoEvitado(dias, recaidas) * this.custoUnitario * 100) / 100;
  }
  // + calcularTempoPoupado(dias : double, recaidas : int) : int  (RN014)
  // tempo médio × consumo evitado, em minutos
  calcularTempoPoupado(dias, recaidas = 0) {
    return this.consumoEvitado(dias, recaidas) * this.tempoMedioConsumo;
  }
  // + obterNome() : char
  obterNome() { return this.nome; }
}
