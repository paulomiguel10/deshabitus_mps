// F-TelaPercepcaoEsforco — UC08 Registrar check-in de esforço (VCP07)
// Nível de 1 a 5 e observação opcional; um check-in por dia (RN021).
import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { Alert, StyleSheet, View } from 'react-native';
import Tela from './components/Tela';
import { obterModoExibicao } from '../strategies/modoExibicao';
import Texto from './components/Texto';
import Card from './components/Card';
import Campo from './components/Campo';
import Botao from './components/Botao';
import Opcoes from './components/Opcoes';
import { RegistrarCheckIn } from '../controller/RegistrarCheckIn';
import { cores } from '../theme/cores';
import { useSessao } from './SessaoContext';

export default function TelaPercepcaoEsforco({ navigation }) {
  const { jornada } = useSessao();
  const [nivel, setNivel] = useState(null);
  const [observacao, setObservacao] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [semana, setSemana] = useState({ feitoHoje: false, semana: [] });

  useFocusEffect(
    useCallback(() => {
      let ativo = true;
      RegistrarCheckIn.consultarSemana(jornada).then((s) => ativo && setSemana(s)).catch(() => {});
      return () => { ativo = false; };
    }, [jornada])
  );

  const salvar = async () => {
    setOcupado(true);
    try {
      const resumo = await RegistrarCheckIn.registrarCheckIn(jornada, nivel, observacao);
      const exibir = obterModoExibicao(resumo.modo);
      Alert.alert(
        'Check-in registrado',
        exibir.mostraMetricas // RN09: no modo cego, sem valores
          ? `Até agora você economizou ${exibir.dinheiro(resumo.economia)} e poupou ${exibir.tempo(resumo.tempoPoupado)}.`
          : 'Check-in de hoje registrado. Seu progresso continua sendo registrado.'
      );
      navigation.goBack();
    } catch (erro) {
      Alert.alert('Check-in', erro.message);
    } finally {
      setOcupado(false);
    }
  };

  return (
    <Tela comLogo titulo="Como foi o seu dia?" subtitulo="Um check-in por dia, para acompanhar o seu esforço." centralizar>
      {semana.feitoHoje ? (
        <Card variante="info" icone="checkmark-circle-outline" titulo="Check-in de hoje feito">
          <Texto>Você já registrou o esforço de hoje (um por dia). Volte amanhã!</Texto>
        </Card>
      ) : null}
      {semana.semana.length > 0 ? (
        <Card titulo="Sua semana">
          <View style={styles.semana}>
            {semana.semana.map((c) => (
              <View key={c.data} style={styles.dia} accessible accessibilityLabel={`Dia ${String(c.data).slice(6, 8)}: esforço ${c.nivel}`}>
                <Texto variante="rotulo" cor={cores.teal}>{c.nivel}</Texto>
                <Texto variante="legenda">{`${String(c.data).slice(6, 8)}/${String(c.data).slice(4, 6)}`}</Texto>
              </View>
            ))}
          </View>
        </Card>
      ) : null}
      <Card titulo="Nível de esforço" extra={<Texto variante="sobretitulo" cor={cores.textoSuave}>Escala 1-5</Texto>}>
        <Opcoes opcoes={[1, 2, 3, 4, 5]} valor={nivel} onChange={setNivel} compacto />
        <View style={styles.escala}>
          <Texto variante="legenda">1 = foi tranquilo</Texto>
          <Texto variante="legenda">5 = foi muito difícil</Texto>
        </View>
      </Card>
      <Card>
        <Texto variante="h3">Observação (opcional)</Texto>
        <Campo value={observacao} onChangeText={setObservacao} multiline placeholder="Ex.: senti vontade depois do almoço" accessibilityLabel="Observação (opcional)" />
        <Texto variante="legenda">Privado: não aparece em desafios.</Texto>
      </Card>
      <Botao titulo={ocupado ? 'Salvando...' : 'Salvar check-in'} onPress={salvar} desabilitado={ocupado || !nivel || semana.feitoHoje} />
      <Texto variante="legenda" alinhar="center">Salvo no aparelho — funciona sem internet.</Texto>
    </Tela>
  );
}

const styles = StyleSheet.create({
  escala: { flexDirection: 'row', justifyContent: 'space-between' },
  semana: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  dia: { minWidth: 52, minHeight: 52, borderRadius: 12, backgroundColor: cores.folha, alignItems: 'center', justifyContent: 'center' },
});
