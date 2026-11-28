// Chips de escolha única (hábitos, gatilhos, resultado, nível de esforço).
// Pílula branca com borda teal; selecionado = teal com ✓ (Figma "Jogos selecionado").
// compacto = círculos numerados (check-in): selecionado em verde-limão.
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Texto from './Texto';
import { cores } from '../../theme/cores';

const ESPACO = 10;

export default function Opcoes({ opcoes, valor, onChange, colunas, compacto }) {
  const [largura, setLargura] = useState(0);
  const larguraItem = colunas && largura ? (largura - ESPACO * (colunas - 1)) / colunas : undefined;
  // círculos do check-in: até 52 px, encolhendo para caber todos numa linha
  const diametro = largura ? Math.min(52, (largura - ESPACO * (opcoes.length - 1)) / opcoes.length) : 52;

  return (
    <View style={styles.linha} onLayout={(e) => setLargura(e.nativeEvent.layout.width)} accessibilityRole="radiogroup">
      {opcoes.map((op) => {
        const ativo = op === valor;
        return (
          <Pressable
            key={String(op)}
            accessibilityRole="radio"
            accessibilityState={{ checked: ativo }}
            accessibilityLabel={String(op)}
            onPress={() => onChange(op)}
            style={({ pressed }) => [
              compacto ? styles.circulo : styles.chip,
              larguraItem && !compacto && { width: larguraItem },
              compacto && { width: diametro, height: diametro, borderRadius: diametro / 2 },
              ativo && (compacto ? styles.circuloAtivo : styles.chipAtivo),
              pressed && { opacity: 0.85 },
            ]}
          >
            {ativo && !compacto ? <Ionicons name="checkmark" size={16} color={cores.branco} /> : null}
            <Texto
              variante={compacto ? 'h3' : 'corpoForte'}
              cor={ativo && !compacto ? cores.branco : cores.texto}
              alinhar="center"
              style={styles.texto}
            >
              {op}
            </Texto>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  linha: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACO, justifyContent: 'space-between' },
  chip: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 24,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: cores.teal,
    backgroundColor: cores.branco,
  },
  chipAtivo: { backgroundColor: cores.teal },
  circulo: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: cores.painel },
  circuloAtivo: { backgroundColor: cores.lima },
  texto: { flexShrink: 1 },
});
