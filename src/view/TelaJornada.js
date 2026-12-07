// F-TelaJornada — tela inicial (VCP10: C-EncerrarJornada)
// SOS em 1 toque (RNF02, RN027), atalhos para registro e check-in, e encerrar jornada (UC11, RN030).
// Pelo VCP10 esta tela só se liga ao C-EncerrarJornada; os atalhos apenas navegam.
// Visual: tela "Início — Jornada ativa" do Figma.
import { Alert, StyleSheet, View } from 'react-native';
import Tela from './components/Tela';
import Texto from './components/Texto';
import Botao from './components/Botao';
import Card from './components/Card';
import Link from './components/Link';
import { EncerrarJornada } from '../controller/EncerrarJornada';
import { useSessao } from './SessaoContext';
import { cores } from '../theme/cores';

export default function TelaJornada({ navigation }) {
  const { usuario, jornada, recarregarJornada } = useSessao();

  // UC11: confirmação antes de encerrar
  const encerrar = () =>
    Alert.alert(
      'Encerrar jornada',
      'Seu histórico, seus registros e suas conquistas serão mantidos, e você poderá cadastrar um novo hábito.',
      [
        { text: 'Cancelar', style: 'cancel' }, // fluxo alternativo: a jornada continua ativa
        {
          text: 'Encerrar',
          style: 'destructive',
          onPress: async () => {
            try {
              await EncerrarJornada.encerrarJornada(jornada);
              await recarregarJornada(usuario); // sem jornada ativa, o app volta para o cadastro de hábito
            } catch (erro) {
              Alert.alert('Encerrar jornada', erro.message);
            }
          },
        },
      ]
    );

  return (
    <Tela comLogo titulo={`Olá, ${usuario?.nome?.split(' ')[0] || 'tudo bem'}!`} subtitulo="Um passo de cada vez.">
      {/* SOS em 1 toque, sempre no topo (RNF02, RN027) */}
      <Card style={styles.cardGrande}>
        <Texto variante="h2">Bateu a vontade?</Texto>
        <Texto>Respiração guiada e alguns minutos de foco, mesmo sem internet.</Texto>
        <Botao titulo="SOS · preciso de apoio" variante="sos" icone="heart-outline" onPress={() => navigation.navigate('TelaSOS')} />
      </Card>

      {/* Atalhos: só navegam para as telas de cada caso de uso */}
      <Card titulo="Seu próximo passo" style={styles.cardGrande}>
        <Botao forma="acao" variante="secundario" titulo="Registrar gatilho ou recaída" icone="create-outline" onPress={() => navigation.navigate('TelaRegistroGatilhos')} />
        <Botao forma="acao" variante="contorno" titulo="Check-in de esforço do dia" icone="happy-outline" onPress={() => navigation.navigate('TelaPercepcaoEsforco')} />
        <Botao forma="acao" variante="contorno" titulo="Calculadora financeira" icone="wallet-outline" onPress={() => navigation.navigate('TelaEconomia')} />
        <Botao forma="acao" variante="contorno" titulo="Desafio em grupo" icone="people-outline" onPress={() => navigation.navigate('TelaDesafios')} />
      </Card>

      <View style={styles.rodape}>
        <Link texto="Encerrar jornada" cor={cores.textoSuave} sublinhado onPress={encerrar} />
      </View>
    </Tela>
  );
}

const styles = StyleSheet.create({
  cardGrande: { borderRadius: 32 },
  rodape: { marginTop: 8 },
});
