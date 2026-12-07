// F-TelaRegistroGatilhos — UC06 Registrar gatilho e recaída (VCP11)
// Em até 3 toques (RNF02): motivo, resultado, salvar. Data e hora automáticas, editáveis, nunca futuras (RN015).
// Gatilho, motivo livre e observação são opcionais (RN016). Recaída pode recomeçar a contagem (RN019).
import { useCallback, useState } from 'react';
import { Alert, Platform, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import DateTimePicker from '@react-native-community/datetimepicker';
import Tela from './components/Tela';
import Texto from './components/Texto';
import Campo, { CampoData } from './components/Campo';
import Card from './components/Card';
import Botao from './components/Botao';
import Opcoes from './components/Opcoes';
import Interruptor from './components/Interruptor';
import Link from './components/Link';
import { RegistrarGatilho, Resultado } from '../controller/RegistrarGatilho';
import { cores, fontes } from '../theme/cores';
import { useSessao } from './SessaoContext';
import { obterModoExibicao } from '../strategies/modoExibicao';

const OUTRO = 'Outro (escrever)';
const RESULTADOS = { Resisti: Resultado.RESISTIU, 'Recaí': Resultado.RECAIU };
const formatarDataHora = (ms) =>
  new Date(ms).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function TelaRegistroGatilhos({ navigation, route }) {
  const { usuario, jornada, recarregarJornada } = useSessao();
  const [gatilhos, setGatilhos] = useState([]);
  const [grafico, setGrafico] = useState(null); // RF06: contagem por gatilho
  const [dataHora, setDataHora] = useState(() => Date.now());
  const [seletor, setSeletor] = useState(null); // 'date' | 'time' | null
  const [escolha, setEscolha] = useState(null);
  const [motivoLivre, setMotivoLivre] = useState('');
  const [observacao, setObservacao] = useState('');
  const [resultado, setResultado] = useState(route.params?.resultado ?? null);
  const [recomecar, setRecomecar] = useState(true);
  const [ocupado, setOcupado] = useState(false);

  // O formulário começa ao abrir a tela (RN015: data e hora de agora)
  useFocusEffect(
    useCallback(() => {
      let ativo = true;
      RegistrarGatilho.iniciarRegistro(route.params?.resultado ?? null).then((inicio) => {
        if (!ativo) return;
        setGatilhos(inicio.gatilhos);
        setDataHora(inicio.dataHora);
      });
      return () => { ativo = false; };
    }, [route.params?.resultado])
  );

  // O gráfico acompanha a jornada (atualiza sozinho depois de cada registro). Separado do formulário
  // para um registro novo não apagar o que a pessoa está preenchendo.
  useFocusEffect(
    useCallback(() => {
      let ativo = true;
      if (jornada) {
        RegistrarGatilho.obterContagemGatilhos(jornada).then((g) => ativo && setGrafico(g)).catch(() => {});
      }
      return () => { ativo = false; };
    }, [jornada])
  );

  const aoEscolherData = (_evento, escolhida) => {
    const proximo = seletor === 'date' && Platform.OS === 'android' ? 'time' : null;
    setSeletor(Platform.OS === 'ios' ? seletor : proximo);
    if (!escolhida) return;
    const nova = new Date(dataHora);
    if (seletor === 'date') nova.setFullYear(escolhida.getFullYear(), escolhida.getMonth(), escolhida.getDate());
    else nova.setHours(escolhida.getHours(), escolhida.getMinutes());
    setDataHora(nova.getTime());
  };

  const salvar = async () => {
    setOcupado(true);
    try {
      const gatilho = gatilhos.find((g) => g.descricao === escolha) ?? null;
      RegistrarGatilho.alterarDataHora(dataHora);
      RegistrarGatilho.informarMotivo(gatilho, escolha === OUTRO ? motivoLivre : null, observacao);
      RegistrarGatilho.informarResultado(resultado);
      await RegistrarGatilho.salvarRegistro(jornada);
      if (resultado === Resultado.RECAIU && recomecar) {
        await RegistrarGatilho.recomecarJornada(jornada);
        await recarregarJornada(usuario);
      }
      Alert.alert(
        'Registro salvo',
        resultado === Resultado.RESISTIU
          ? 'Muito bem! Cada vez que você resiste conta.' // RN018
          : `Tudo bem. O importante é continuar.\n\n${recomecar
            ? 'A contagem de dias recomeçou; suas medalhas continuam (RN019, RN024). '
            : ''}O dia de hoje não entra na economia (RN013).`
      );
      navigation.goBack();
    } catch (erro) {
      Alert.alert('Registro', erro.message);
    } finally {
      setOcupado(false);
    }
  };

  return (
    <Tela comLogo titulo="O que aconteceu?" subtitulo="Registrar ajuda a entender seus gatilhos." centralizar>
      {/* RF06: gráfico dos gatilhos. RN020: destaque só com 3 ou mais registros */}
      {grafico?.total ? <GraficoGatilhos dados={grafico} /> : null}

      <Card titulo="Quando foi">
        <CampoData
          iconeEsquerda="time-outline"
          valor={formatarDataHora(dataHora)}
          onPress={() => setSeletor('date')}
          accessibilityLabel={`Data e hora: ${formatarDataHora(dataHora)}. Toque para alterar`}
        />
        <Link texto="Alterar data ou hora" onPress={() => setSeletor('date')} />
        {seletor ? (
          <DateTimePicker
            value={new Date(dataHora)}
            mode={seletor}
            maximumDate={new Date()} // RN015: nunca no futuro
            onValueChange={aoEscolherData}
            onDismiss={() => setSeletor(null)}
          />
        ) : null}
      </Card>

      <View style={styles.secao}>
        <Texto variante="h3" style={styles.flex}>O que motivou? (Gatilhos)</Texto>
        <Texto variante="sobretitulo" cor={cores.textoSuave}>Opcional</Texto>
      </View>
      <Opcoes opcoes={[...gatilhos.map((g) => g.descricao), OUTRO]} valor={escolha} onChange={(v) => setEscolha(v === escolha ? null : v)} colunas={2} />
      {escolha === OUTRO ? <Campo rotulo="Qual foi o motivo?" value={motivoLivre} onChangeText={setMotivoLivre} /> : null}
      <Campo
        value={observacao}
        onChangeText={setObservacao}
        multiline
        placeholder="Observação (opcional): o que estava acontecendo?"
        accessibilityLabel="Observação (opcional)"
      />

      <Card titulo="Resultado">
        <Opcoes
          opcoes={Object.keys(RESULTADOS)}
          valor={Object.keys(RESULTADOS).find((k) => RESULTADOS[k] === resultado) ?? null}
          onChange={(k) => setResultado(RESULTADOS[k])}
          colunas={2}
        />
        {resultado === Resultado.RECAIU ? (
          <Interruptor
            rotulo="Recomeçar a contagem de dias (seu histórico e suas medalhas continuam)."
            valor={recomecar}
            onChange={setRecomecar}
          />
        ) : null}
      </Card>

      <Botao titulo={ocupado ? 'Salvando...' : 'Salvar'} onPress={salvar} desabilitado={ocupado || !resultado} />
    </Tela>
  );
}

// Gráfico de barras horizontais (RF06). No modo cego (RN09) as barras ficam, os números não.
function GraficoGatilhos({ dados }) {
  const exibir = obterModoExibicao(dados.modo);
  const maior = dados.itens[0]?.total || 1;
  const visiveis = dados.itens.slice(0, 5);
  return (
    <Card titulo="Seus gatilhos">
      {dados.maisFrequente ? (
        <Texto variante="corpo" style={styles.graficoResumo}>
          O mais frequente é <Texto variante="corpo" style={styles.graficoNegrito}>{dados.maisFrequente}</Texto>.
        </Texto>
      ) : (
        <Texto variante="legenda" style={styles.graficoResumo}>
          Com 3 registros mostramos qual gatilho aparece mais.
        </Texto>
      )}
      {visiveis.map((g, i) => {
        const destaque = i === 0 && !!dados.maisFrequente;
        return (
          <View
            key={g.id ?? 'outro'}
            style={styles.graficoLinha}
            accessible
            accessibilityLabel={exibir.mostraMetricas ? `${g.descricao}: ${g.total} ${g.total === 1 ? 'registro' : 'registros'}` : g.descricao}
          >
            <View style={styles.graficoTopo}>
              <Texto variante="corpo" style={destaque && styles.graficoNegrito} numberOfLines={1}>{g.descricao}</Texto>
              {exibir.mostraMetricas ? <Texto variante="corpoForte">{g.total}</Texto> : null}
            </View>
            <View style={styles.graficoTrilho}>
              <View
                style={[
                  styles.graficoBarra,
                  { width: `${Math.max(8, (g.total / maior) * 100)}%`, backgroundColor: destaque ? cores.lima : cores.ceu },
                ]}
              />
            </View>
          </View>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  graficoResumo: { marginBottom: 12, color: cores.textoSuave },
  graficoNegrito: { fontFamily: fontes.negrito, color: cores.teal },
  graficoLinha: { marginBottom: 12 },
  graficoTopo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, gap: 8 },
  graficoTrilho: { height: 12, borderRadius: 999, backgroundColor: cores.painel, overflow: 'hidden' },
  graficoBarra: { height: '100%', borderRadius: 999 },
  secao: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  flex: { flex: 1 },
});
