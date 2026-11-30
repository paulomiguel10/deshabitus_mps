// Ponto de entrada: carrega a fonte e abre o banco local (SQLite) -> sincronização -> sessão -> navegação
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
} from '@expo-google-fonts/inter';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { iniciarBanco } from './src/database/banco';
import { Gatilho } from './src/model/Gatilho';
import { firebaseConfigurado } from './src/services/firebase';
import { iniciarSincronizacao } from './src/services/sincronizacao';
import { GerenciarDesafios } from './src/controller/GerenciarDesafios';
import { SessaoProvider, useSessao } from './src/view/SessaoContext';
import Abertura from './src/view/components/Abertura';
import AppNavigator from './src/navigation/AppNavigator';
import { cores } from './src/theme/cores';

// A abertura nativa (app.json) fica na tela até o banco e a fonte carregarem;
// depois entra a <Abertura> (igual, com o gradiente do Figma) até a sessão ficar pronta.
SplashScreen.preventAutoHideAsync().catch(() => {});

const TEMPO_MINIMO_ABERTURA = 1500;        // ms na tela ao abrir o app
const TEMPO_FORA_PARA_REABRIR = 60 * 1000; // volta a mostrar a abertura depois de 1 min fora do app
const TEMPO_REABERTURA = 900;              // ms na tela ao voltar

function Raiz() {
  const { carregando } = useSessao();
  const [mostrar, setMostrar] = useState(true);
  const [tempoOk, setTempoOk] = useState(false);
  const saiuEm = useRef(null);

  const mostrarAbertura = useCallback((duracao) => {
    setMostrar(true);
    setTempoOk(false);
    setTimeout(() => setTempoOk(true), duracao);
  }, []);

  // Ao abrir: a abertura já começa visível; só falta contar o tempo mínimo
  useEffect(() => {
    const t = setTimeout(() => setTempoOk(true), TEMPO_MINIMO_ABERTURA);
    return () => clearTimeout(t);
  }, []);

  // "Reentrar": voltou para o app depois de um tempo em segundo plano
  useEffect(() => {
    const assinatura = AppState.addEventListener('change', (estado) => {
      if (estado === 'background') saiuEm.current = Date.now();
      if (estado === 'active' && saiuEm.current && Date.now() - saiuEm.current >= TEMPO_FORA_PARA_REABRIR) {
        mostrarAbertura(TEMPO_REABERTURA);
      }
      if (estado === 'active') saiuEm.current = null;
    });
    return () => assinatura.remove();
  }, [mostrarAbertura]);

  return (
    <View style={styles.raiz}>
      <NavigationContainer>
        <AppNavigator />
        <StatusBar style="light" />
      </NavigationContainer>
      {mostrar ? (
        <Abertura
          pronto={tempoOk && !carregando}
          aoAparecer={() => SplashScreen.hideAsync().catch(() => {})}
          aoTerminar={() => setMostrar(false)}
        />
      ) : null}
    </View>
  );
}

export default function App() {
  const [bancoPronto, setBancoPronto] = useState(false);
  const [erro, setErro] = useState(null);
  // Design system (Figma): fonte Inter. Se a fonte falhar, o app segue com a fonte do sistema.
  const [fonteCarregada, erroFonte] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });
  const fontePronta = fonteCarregada || !!erroFonte;

  useEffect(() => {
    (async () => {
      try {
        await iniciarBanco();
        // Verificação da Fase 1 (aparece no terminal do "npx expo start")
        const gatilhos = await Gatilho.listarGatilhos();
        console.log(`[Fase 1] SQLite OK: ${gatilhos.length} gatilhos | Firebase configurado: ${firebaseConfigurado}`);
        setBancoPronto(true);
      } catch (e) {
        console.error('[Fase 1] Erro ao iniciar o banco:', e);
        setErro(e.message);
      }
    })();
  }, []);

  // Fase 5: sincronização automática SQLite -> Firestore (ADR-008), ligada depois que o banco abre
  useEffect(() => (bancoPronto ? iniciarSincronizacao() : undefined), [bancoPronto]);

  // ADR-009: o módulo de desafios assina os eventos que mudam os dias de progresso
  useEffect(() => (bancoPronto ? GerenciarDesafios.acompanharEventos() : undefined), [bancoPronto]);

  // Erro ao abrir o banco: tira a abertura nativa para a mensagem aparecer
  useEffect(() => { if (erro) SplashScreen.hideAsync().catch(() => {}); }, [erro]);

  if (erro) {
    return (
      <View style={styles.carregando}>
        <Text style={{ color: cores.branco }}>Erro ao abrir o banco: {erro}</Text>
      </View>
    );
  }
  // Enquanto isso, a abertura nativa continua na tela
  if (!bancoPronto || !fontePronta) return null;

  return (
    <SafeAreaProvider>
      <SessaoProvider>
        <Raiz />
      </SessaoProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: cores.teal },
  carregando: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: cores.teal },
});
