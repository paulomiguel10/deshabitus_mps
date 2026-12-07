// F-TelaSOS — UC10 Acionar modo de emergência SOS (VCP09)
// Respiração guiada, frase de foco e cronômetro. Funciona sem internet (RN027).
// Ao final pergunta se o usuário resistiu e leva ao registro de tentação (RN028).
// Visual: tela "SOS — Respire com calma" do Figma (fundo teal, círculo que cresce e diminui).
import { useEffect, useState } from 'react';
import { Alert, Animated, BackHandler, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import Tela from './components/Tela';
import Texto from './components/Texto';
import Botao from './components/Botao';
import Link from './components/Link';
import Logo from './components/Logo';
import { AcionarSOS, Resultado } from '../controller/AcionarSOS';
import { cores, fontes } from '../theme/cores';

export default function TelaSOS({ navigation }) {
  const [sos] = useState(() => AcionarSOS.acionarSOS());
  const [restante, setRestante] = useState(sos.tempoEspera);
  const [escala] = useState(() => new Animated.Value(1));
  const [fase, setFase] = useState('Inspire');

  // Cronômetro de espera — conta pelo relógio, para não parar se o celular bloquear a tela
  useEffect(() => {
    const fimEm = Date.now() + sos.tempoEspera * 1000;
    const t = setInterval(() => setRestante(Math.max(0, Math.ceil((fimEm - Date.now()) / 1000))), 1000);
    return () => clearInterval(t);
  }, [sos.tempoEspera]);

  // Respiração guiada: inspira 4 s, segura 4 s, solta 6 s
  useEffect(() => {
    const ciclo = Animated.loop(
      Animated.sequence([
        Animated.timing(escala, { toValue: 1.5, duration: 4000, useNativeDriver: true }),
        Animated.delay(4000),
        Animated.timing(escala, { toValue: 1, duration: 6000, useNativeDriver: true }),
      ])
    );
    ciclo.start();
    let passo = 0;
    const tempos = [4000, 4000, 6000];
    const nomes = ['Inspire', 'Segure', 'Solte'];
    let timer;
    const avancar = () => {
      setFase(nomes.at(passo % 3));
      timer = setTimeout(() => { passo += 1; avancar(); }, tempos.at(passo % 3));
    };
    avancar();
    return () => {
      ciclo.stop();
      clearTimeout(timer);
    };
  }, [escala]);

  const finalizar = (resultado) => {
    const r = AcionarSOS.confirmarRegistro(resultado);
    navigation.replace('TelaRegistroGatilhos', { resultado: r }); // RN028
  };

  // Fluxo alternativo: saiu antes do fim do cronômetro -> ainda oferece registrar o momento
  const sair = () =>
    Alert.alert('Sair do SOS', 'Quer registrar este momento?', [
      { text: 'Não', style: 'cancel', onPress: () => { AcionarSOS.encerrarSOS(); navigation.goBack(); } },
      { text: 'Registrar', onPress: () => { AcionarSOS.encerrarSOS(); navigation.replace('TelaRegistroGatilhos'); } },
    ]);

  // Botão "voltar" do Android também pergunta se quer registrar (RN028), como o "Sair"
  useEffect(() => {
    const assinatura = BackHandler.addEventListener('hardwareBackPress', () => { sair(); return true; });
    return () => assinatura.remove();
  });

  const mm = String(Math.floor(restante / 60)).padStart(2, '0');
  const ss = String(restante % 60).padStart(2, '0');

  const acabou = restante === 0;

  return (
    <Tela
      escura
      topo={(
        <View style={styles.topo}>
          <Link texto="Sair" icone="close" alinhar="left" cor={cores.branco} onPress={sair} />
          <Logo tamanho={14} />
        </View>
      )}
      titulo="Respire com calma"
      centralizar
    >
      <View style={styles.centro}>
        <Animated.View style={{ transform: [{ scale: escala }] }}>
          <CirculoRespiracao />
        </Animated.View>
        <Texto variante="h2" cor={cores.branco} style={styles.fase} accessibilityLiveRegion="polite">{fase.toUpperCase()}</Texto>
      </View>
      <View style={styles.cardFrase}>
        <Texto variante="corpoForte" alinhar="center">{sos.frase}</Texto>
        <Texto variante="numeroGrande" alinhar="center" accessibilityLabel={`Faltam ${mm} minutos e ${ss} segundos`}>{mm}:{ss}</Texto>
        <Texto variante="legenda" alinhar="center">{acabou ? 'Você resistiu à vontade?' : 'Fique aqui até o tempo acabar.'}</Texto>
      </View>
      <Botao titulo="Resisti" variante="destaque" iconeDireita="checkmark" onPress={() => finalizar(Resultado.RESISTIU)} />
      <Botao titulo="Recaí" variante="contornoClaro" onPress={() => finalizar(Resultado.RECAIU)} />
    </Tela>
  );
}

// Círculo translúcido da respiração guiada (anéis claros sobre o fundo teal)
function CirculoRespiracao() {
  return (
    <Svg width={150} height={150} viewBox="0 0 100 100">
      <Defs>
        <RadialGradient id="respira" cx="50%" cy="45%" r="60%">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.10" />
          <Stop offset="1" stopColor="#BFE3F2" stopOpacity="0.30" />
        </RadialGradient>
      </Defs>
      <Circle cx="50" cy="50" r="48" fill="url(#respira)" stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={1} />
      <Circle cx="50" cy="50" r="38" fill="#FFFFFF" fillOpacity={0.06} stroke="#FFFFFF" strokeOpacity={0.25} strokeWidth={1} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  topo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  // espaço para o círculo crescer até 1,5x sem cobrir o texto
  centro: { alignItems: 'center', gap: 48, paddingTop: 44, paddingBottom: 8 },
  fase: { letterSpacing: 4, fontFamily: fontes.regular },
  cardFrase: { backgroundColor: cores.ceu, borderRadius: 24, padding: 24, gap: 10 },
});
