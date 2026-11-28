// Cartão de escolha única (radio) — escolha do modo de desabituação.
// Selecionado = fundo teal, texto branco e círculo verde-limão com ✓ (Figma).
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Texto from './Texto';
import { cores, raios } from '../../theme/cores';

export default function CartaoOpcao({ titulo, texto, icone, tag, selecionado, onPress }) {
  const corTexto = selecionado ? cores.branco : cores.texto;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: !!selecionado }}
      accessibilityLabel={`${titulo}. ${texto}`}
      onPress={onPress}
      style={({ pressed }) => [styles.cartao, selecionado && styles.selecionado, pressed && { opacity: 0.9 }]}
    >
      <View style={styles.topo}>
        {icone ? <Ionicons name={icone} size={22} color={corTexto} /> : null}
        <Texto variante="h3" cor={corTexto} style={{ flex: 1 }}>{titulo}</Texto>
        <View style={[styles.radio, selecionado && styles.radioMarcado]}>
          {selecionado ? <Ionicons name="checkmark" size={16} color={cores.teal} /> : null}
        </View>
      </View>
      {tag ? (
        <View style={styles.tag}>
          <Texto variante="sobretitulo" cor={cores.teal}>{tag}</Texto>
        </View>
      ) : null}
      <Texto cor={selecionado ? cores.brancoSuave : cores.textoSuave} style={styles.descricao}>{texto}</Texto>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cartao: { backgroundColor: cores.branco, borderRadius: raios.g, borderWidth: 1.5, borderColor: cores.borda, padding: 18, gap: 8 },
  selecionado: { backgroundColor: cores.teal, borderColor: cores.lima, borderWidth: 2 },
  topo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  descricao: { paddingLeft: 32 },
  tag: { alignSelf: 'flex-start', marginLeft: 32, backgroundColor: cores.lima, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 },
  radio: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: cores.textoSuave, alignItems: 'center', justifyContent: 'center' },
  radioMarcado: { backgroundColor: cores.lima, borderColor: cores.lima },
});
