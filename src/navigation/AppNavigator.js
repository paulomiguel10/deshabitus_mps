// Rotas: 3 abas (Início, Progresso, Ajustes — protótipo do Figma) + telas que abrem por cima.
// Economia e Desafios abrem pelos atalhos do Início.
// Os nomes das rotas são os nomes das classes de fronteira (F-) do Astah.
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cores, fontes } from '../theme/cores';
import { useSessao } from '../view/SessaoContext';
import Texto from '../view/components/Texto';

import TelaJornada from '../view/TelaJornada';
import TelaEconomia from '../view/TelaEconomia';
import TelaConquistas from '../view/TelaConquistas';
import TelaDesafios from '../view/TelaDesafios';
import TelaConfiguracoes from '../view/TelaConfiguracoes';
import TelaConta from '../view/TelaConta';
import TelaEscolhaHabito from '../view/TelaEscolhaHabito';
import TelaOpcoesJornada from '../view/TelaOpcoesJornada';
import TelaSOS from '../view/TelaSOS';
import TelaRegistroGatilhos from '../view/TelaRegistroGatilhos';
import TelaPercepcaoEsforco from '../view/TelaPercepcaoEsforco';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const ICONES = {
  TelaJornada: 'home-outline',
  TelaConquistas: 'trending-up-outline',
  TelaConfiguracoes: 'options-outline',
};

function Abas() {
  const insets = useSafeAreaInsets();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        sceneStyle: { backgroundColor: cores.teal },
        tabBarActiveTintColor: cores.teal,
        tabBarInactiveTintColor: cores.inativo,
        tabBarStyle: {
          height: 68 + insets.bottom,
          paddingTop: 10,
          backgroundColor: cores.branco,
          borderTopColor: cores.borda,
        },
        tabBarLabelStyle: { fontFamily: fontes.semi, fontSize: 11, marginTop: 2 },
        tabBarIcon: ({ color }) => <Ionicons name={ICONES[route.name]} size={22} color={color} />,
      })}
    >
      <Tab.Screen name="TelaJornada" component={TelaJornada} options={{ title: 'Início' }} />
      <Tab.Screen name="TelaConquistas" component={TelaConquistas} options={{ title: 'Progresso' }} />
      <Tab.Screen name="TelaConfiguracoes" component={TelaConfiguracoes} options={{ title: 'Ajustes' }} />
    </Tab.Navigator>
  );
}

// Indicador "PASSO X DE 2" no cabeçalho do cadastro do hábito (UC02)
const Passo1 = () => <Texto variante="sobretitulo" cor={cores.lima}>Passo 1 de 2</Texto>;
const Passo2 = () => <Texto variante="sobretitulo" cor={cores.lima}>Passo 2 de 2</Texto>;

export default function AppNavigator() {
  const { carregando, usuario, jornada } = useSessao();

  if (carregando) {
    return (
      <View style={styles.carregando}>
        <ActivityIndicator size="large" color={cores.lima} />
      </View>
    );
  }

  // Navegação condicional (Fase 1.3):
  //   sem usuário            -> F-TelaConta (UC01)
  //   usuário sem jornada    -> F-TelaEscolhaHabito / F-TelaOpcoesJornada (UC02 / UC03)
  //   usuário com jornada    -> abas + telas por cima
  return (
    <Stack.Navigator
      screenOptions={{
        // Cabeçalho teal sem título: só a seta de voltar (o título fica na tela, como no Figma)
        title: '',
        headerTintColor: cores.branco,
        headerBackTitle: 'Voltar',
        headerShadowVisible: false,
        headerStyle: { backgroundColor: cores.teal },
        contentStyle: { backgroundColor: cores.teal },
      }}
    >
      {/* navigationKey: telas com o mesmo nome em grupos diferentes são recriadas quando o grupo muda.
          Sem isso, ao criar a jornada o app ficava preso na TelaOpcoesJornada (erro GO_BACK). */}
      {!usuario ? (
        <Stack.Screen name="TelaConta" component={TelaConta} options={{ headerShown: false }} navigationKey="sem-usuario" />
      ) : !jornada ? (
        <Stack.Group navigationKey="sem-jornada">
          <Stack.Screen name="TelaEscolhaHabito" component={TelaEscolhaHabito} options={{ headerRight: Passo1 }} />
          <Stack.Screen name="TelaOpcoesJornada" component={TelaOpcoesJornada} options={{ headerRight: Passo2 }} />
          <Stack.Screen name="TelaConta" component={TelaConta} />
        </Stack.Group>
      ) : (
        <Stack.Group navigationKey="com-jornada">
          <Stack.Screen name="Abas" component={Abas} options={{ headerShown: false }} />
          <Stack.Screen name="TelaSOS" component={TelaSOS} options={{ headerShown: false, presentation: 'fullScreenModal' }} />
          <Stack.Screen name="TelaEconomia" component={TelaEconomia} />
          <Stack.Screen name="TelaDesafios" component={TelaDesafios} />
          <Stack.Screen name="TelaRegistroGatilhos" component={TelaRegistroGatilhos} />
          <Stack.Screen name="TelaPercepcaoEsforco" component={TelaPercepcaoEsforco} />
          <Stack.Screen name="TelaOpcoesJornada" component={TelaOpcoesJornada} />
          <Stack.Screen name="TelaConta" component={TelaConta} />
        </Stack.Group>
      )}
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  carregando: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: cores.teal },
});
