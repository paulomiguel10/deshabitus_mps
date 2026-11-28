// Link de texto (Esqueci minha senha, ‹ Voltar, Encerrar jornada...). Alvo de toque >= 44 px (RNF09).
import { Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Texto from './Texto';
import { cores, fontes } from '../../theme/cores';

export default function Link({ texto, onPress, icone, alinhar = 'center', cor = cores.texto, sublinhado }) {
  const posicao = { left: 'flex-start', right: 'flex-end', center: 'center' }[alinhar];
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={texto}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.link, { alignSelf: posicao }, pressed && { opacity: 0.6 }]}
    >
      {icone ? <Ionicons name={icone} size={18} color={cor} /> : null}
      <Texto variante="rotulo" cor={cor} style={sublinhado && styles.sublinhado}>{texto}</Texto>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 2 },
  sublinhado: { textDecorationLine: 'underline', fontFamily: fontes.regular },
});
