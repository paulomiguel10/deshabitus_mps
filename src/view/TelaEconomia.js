// F-TelaEconomia — UC05 Consultar economia e tempo poupado (VCP05)
// Economia acumulada, valores do dia e do mês, tempo poupado e gráfico de evolução.
// Modo cego: valores ocultos e aviso de que o modo está ativado (RN09). Tudo offline (ADR-006).
// Visual: tela "Calculadora de Economia Financeira" do Figma.
import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LineChart } from 'react-native-gifted-charts';
import { Ionicons } from '@expo/vector-icons';
import Tela from './components/Tela';
import Texto from './components/Texto';
import Card, { IconeBolha } from './components/Card';
import Botao from './components/Botao';
import { ConsultarEconomia } from '../controller/ConsultarEconomia';
import { obterModoExibicao } from '../strategies/modoExibicao';
import { useSessao } from './SessaoContext';
import { cores, fontes } from '../theme/cores';

const LARGURA_EIXO_Y = 54;
const ATUALIZAR_A_CADA = 60 * 1000; // a economia de hoje cresce ao longo do dia
const estiloEixo = { color: cores.textoSuave, fontSize: 11, fontFamily: fontes.regular };

export default function TelaEconomia({ navigation }) {
  const { jornada } = useSessao();
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState(null);
  const [larguraGrafico, setLarguraGrafico] = useState(0);

  // Recalcula ao abrir a tela, quando a jornada muda (registro, recomeço, troca de modo) e a cada minuto
  useFocusEffect(
    useCallback(() => {
      let ativo = true;
      const carregar = () =>
        ConsultarEconomia.consultarEconomia(jornada)
          .then((d) => { if (ativo) { setDados(d); setErro(null); } })
          .catch((e) => ativo && setErro(e.message));
      carregar();
      const relogio = setInterval(carregar, ATUALIZAR_A_CADA);
      return () => { ativo = false; clearInterval(relogio); };
    }, [jornada])
  );

  if (erro) {
    return (
      <Tela comLogo titulo="Economia acumulada" centralizar>
        <Card variante="info" icone="warning-outline">
          <Texto cor={cores.perigo}>{erro}</Texto>
        </Card>
      </Tela>
    );
  }
  if (!dados) {
    return (
      <Tela comLogo titulo="Economia acumulada" centralizar>
        <ActivityIndicator color={cores.teal} />
      </Tela>
    );
  }

  const exibir = obterModoExibicao(dados.modo);

  const valor = (v, variante) => (
    <Texto variante={exibir.mostraMetricas ? variante : 'corpoForte'}>{exibir.dinheiro(v)}</Texto>
  );

  return (
    <Tela
      comLogo
      titulo="Economia acumulada"
      subtitulo="Veja o quanto você já poupou ao transformar seus hábitos diários."
      centralizar
    >
      {!exibir.mostraMetricas ? (
        <Card variante="info">
          <View style={styles.linhaIcone}>
            <Ionicons name="eye-off-outline" size={20} color={cores.teal} />
            <Texto variante="sobretitulo">Modo cego ativado</Texto>
          </View>
          <Texto variante="legenda" cor={cores.texto}>Os valores estão ocultos para reduzir a ansiedade. Seus dados continuam sendo registrados.</Texto>
          <View style={styles.botaoPequeno}>
            <Botao titulo="Mudar o modo" variante="contorno" onPress={() => navigation.navigate('TelaOpcoesJornada')} />
          </View>
        </Card>
      ) : null}

      <Texto variante="h3" alinhar="center">Total economizado</Texto>
      <Card style={styles.total}>
        <Texto variante={exibir.mostraMetricas ? 'numero' : 'corpoForte'} alinhar="center">{exibir.dinheiro(dados.total)}</Texto>
      </Card>

      {exibir.mostraMetricas ? (
        <Card style={styles.grafico}>
          <Texto variante="h3" alinhar="center">Crescimento da poupança</Texto>
          <View onLayout={(e) => setLarguraGrafico(e.nativeEvent.layout.width)}>
            {larguraGrafico > 0 ? (
              <LineChart
                data={dados.evolucao.map((p) => ({ value: p.valor, label: String(p.dia).slice(6, 8) }))}
                width={larguraGrafico - LARGURA_EIXO_Y - 8}
                adjustToWidth
                yAxisLabelWidth={LARGURA_EIXO_Y}
                height={150}
                initialSpacing={10}
                endSpacing={22}
                thickness={3}
                color={cores.teal}
                dataPointsColor={cores.lima}
                dataPointsRadius={5}
                areaChart
                startFillColor={cores.folha}
                endFillColor={cores.branco}
                startOpacity={0.9}
                endOpacity={0.1}
                noOfSections={4}
                yAxisLabelPrefix="R$ "
                yAxisColor="transparent"
                xAxisColor={cores.borda}
                yAxisTextStyle={estiloEixo}
                xAxisLabelTextStyle={estiloEixo}
                hideRules
              />
            ) : null}
          </View>
        </Card>
      ) : null}

      <Card style={styles.linhaValor}>
        <IconeBolha nome="checkmark" redondo />
        <Texto variante="corpoForte" style={styles.flex}>Economia hoje</Texto>
        {valor(dados.dia, 'h3')}
      </Card>
      <Card style={styles.linhaValor}>
        <IconeBolha nome="calendar-outline" redondo fundo={cores.painel} />
        <Texto variante="corpoForte" style={styles.flex}>Economia no mês</Texto>
        {valor(dados.mes, 'h3')}
      </Card>

      {exibir.mostraMetricas && dados.recaidas > 0 ? (
        <Card style={styles.linhaValor}>
          <IconeBolha nome="refresh-outline" redondo fundo={cores.painel} />
          <View style={styles.flex}>
            <Texto variante="corpoForte">
              {dados.recaidas === 1 ? '1 recaída descontada' : `${dados.recaidas} recaídas descontadas`}
            </Texto>
            <Texto variante="legenda">Cada recaída registrada conta como um consumo feito (valor e tempo).</Texto>
          </View>
        </Card>
      ) : null}

      <Card>
        <Texto variante="h3">Tempo poupado</Texto>
        <Texto variante={exibir.mostraMetricas ? 'h2' : 'corpoForte'}>{exibir.tempo(dados.tempoPoupado)}</Texto>
        <Texto variante="legenda">Estimativa: tempo médio por consumo × quantidade evitada (já sem as recaídas).</Texto>
      </Card>
      <Texto variante="legenda" alinhar="center">
        Atualiza sozinho ao longo do dia · {new Date(dados.atualizadoEm).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
      </Texto>
    </Tela>
  );
}

const styles = StyleSheet.create({
  linhaIcone: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  botaoPequeno: { alignSelf: 'flex-start' },
  total: { borderRadius: 32, paddingVertical: 32, borderWidth: 4, borderColor: cores.painel },
  grafico: { borderRadius: 32 },
  linhaValor: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 18 },
  flex: { flex: 1 },
});
