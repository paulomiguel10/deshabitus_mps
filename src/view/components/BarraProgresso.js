// Barra de progresso verde-limão (só no modo padrão: no modo cego não há números).
import { StyleSheet, View } from 'react-native';
import { cores } from '../../theme/cores';

export default function BarraProgresso({ fracao, rotulo, sobreEscuro, fina }) {
  const pct = Math.max(0, Math.min(1, fracao || 0));
  return (
    <View
      style={[styles.trilho, fina && styles.fina, { backgroundColor: sobreEscuro ? 'rgba(255,255,255,0.15)' : cores.painel }]}
      accessibilityRole="progressbar"
      accessibilityLabel={rotulo}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }}
    >
      <View style={[styles.preenchido, { width: `${pct * 100}%` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  trilho: { height: 12, borderRadius: 999, overflow: 'hidden' },
  fina: { height: 6 },
  preenchido: { height: '100%', borderRadius: 999, backgroundColor: cores.lima },
});
