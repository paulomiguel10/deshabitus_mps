// Linha de menu (Ajustes): ícone em quadrado verde-claro, título, descrição e seta.
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Texto from './Texto';
import { IconeBolha } from './Card';
import { cores, raios, sombra } from '../../theme/cores';

export default function ItemLista({ titulo, descricao, icone, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={descricao ? `${titulo}. ${descricao}` : titulo}
      onPress={onPress}
      style={({ pressed }) => [styles.item, sombra, pressed && { opacity: 0.85 }]}
    >
      {icone ? <IconeBolha nome={icone} /> : null}
      <View style={{ flex: 1, gap: 2 }}>
        <Texto variante="corpoForte">{titulo}</Texto>
        {descricao ? <Texto variante="legenda">{descricao}</Texto> : null}
      </View>
      <Ionicons name="chevron-forward" size={20} color={cores.texto} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 72,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: raios.card,
    backgroundColor: cores.branco,
  },
});
