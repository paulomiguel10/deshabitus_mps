// Tela de abertura (Splash do Figma): gradiente teal com a marca "deshabitus".
// Aparece ao abrir o app e ao voltar para ele depois de um tempo fora (como apps de banco),
// cobrindo o carregamento do banco e da sessão. Some com um fade quando tudo está pronto.
import { useEffect, useState } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const LOGO = require('../../../assets/logo-deshabitus.png');
const GRADIENTE = ['#1A434E', '#2E798D']; // cores da "Tela Splash" do Figma

export default function Abertura({ pronto, aoTerminar, aoAparecer }) {
  const [opacidade] = useState(() => new Animated.Value(1));
  const [entrada] = useState(() => new Animated.Value(0.92));

  useEffect(() => {
    Animated.timing(entrada, { toValue: 1, duration: 600, useNativeDriver: true }).start();
  }, [entrada]);

  useEffect(() => {
    if (!pronto) return;
    Animated.timing(opacidade, { toValue: 0, duration: 350, useNativeDriver: true }).start(({ finished }) => {
      if (finished) aoTerminar?.();
    });
  }, [pronto, opacidade, aoTerminar]);

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, { opacity: opacidade }]}
      pointerEvents={pronto ? 'none' : 'auto'}
      onLayout={aoAparecer}
      accessible
      accessibilityLabel="Deshabitus, carregando"
    >
      <LinearGradient colors={GRADIENTE} style={styles.fundo}>
        <Animated.Image
          source={LOGO}
          resizeMode="contain"
          style={[styles.logo, { transform: [{ scale: entrada }] }]}
        />
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fundo: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  logo: { width: 240, height: 240 * (233 / 1266) },
});

