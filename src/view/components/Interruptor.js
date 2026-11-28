// Linha com texto + interruptor (aceite dos termos, recomeçar contagem, notificações).
// Ligado = trilho verde-limão. escuro = texto branco (sobre o fundo teal).
import { Pressable, StyleSheet, Switch } from 'react-native';
import Texto from './Texto';
import { cores } from '../../theme/cores';

export default function Interruptor({ rotulo, valor, onChange, escuro, forte }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={rotulo}
      accessibilityState={{ checked: !!valor }}
      onPress={() => onChange(!valor)}
      style={styles.linha}
    >
      <Texto variante={forte ? 'corpoForte' : 'corpo'} cor={escuro ? cores.branco : cores.texto} style={styles.texto}>{rotulo}</Texto>
      <Switch
        value={!!valor}
        onValueChange={onChange}
        trackColor={{ false: cores.borda, true: cores.lima }}
        thumbColor={cores.branco}
        ios_backgroundColor={cores.borda}
        accessible={false}
        importantForAccessibility="no"
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  texto: { flex: 1 },
});
