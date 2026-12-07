// Campo de texto do protótipo: fundo branco, borda teal de 1,5 px, cantos 12.
// escuro = sobre o fundo teal (rótulo branco). Senha ganha o botão de mostrar/ocultar.
// CampoData: mesmo visual, abre o calendário/relógio ao tocar.
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Texto from './Texto';
import { cores, fontes, raios } from '../../theme/cores';

function Ajuda({ ajuda, erro, escuro }) {
  if (erro) return <Texto variante="legenda" cor={escuro ? '#FFB4AA' : cores.perigo}>{erro}</Texto>;
  if (ajuda) return <Texto variante="legenda" cor={escuro ? cores.brancoSuave : cores.textoSuave}>{ajuda}</Texto>;
  return null;
}

export default function Campo({ rotulo, ajuda, erro, icone, escuro, onFocus, onBlur, multiline, secureTextEntry, ...props }) {
  const [foco, setFoco] = useState(false);
  const [mostrarSenha, setMostrarSenha] = useState(false);
  return (
    <View style={styles.grupo}>
      {rotulo ? <Texto variante="rotulo" cor={escuro ? cores.branco : cores.texto}>{rotulo}</Texto> : null}
      <View style={[styles.caixa, escuro && styles.caixaEscura, multiline && styles.multilinha, foco && styles.foco, erro && styles.comErro]}>
        {icone ? <Ionicons name={icone} size={20} color={cores.teal} /> : null}
        <TextInput
          accessibilityLabel={rotulo ?? props.placeholder}
          accessibilityHint={ajuda}
          placeholderTextColor={cores.inativo}
          multiline={multiline}
          secureTextEntry={secureTextEntry && !mostrarSenha}
          style={[styles.input, multiline && styles.inputMultilinha]}
          onFocus={(e) => { setFoco(true); onFocus?.(e); }}
          onBlur={(e) => { setFoco(false); onBlur?.(e); }}
          {...props}
        />
        {secureTextEntry ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
            onPress={() => setMostrarSenha((m) => !m)}
            hitSlop={12} // ícone 22 + 2×12 = 46 px ≥ 44 (RNF09)
          >
            <Ionicons name={mostrarSenha ? 'eye-off-outline' : 'eye-outline'} size={22} color={cores.teal} />
          </Pressable>
        ) : null}
      </View>
      <Ajuda ajuda={ajuda} erro={erro} escuro={escuro} />
    </View>
  );
}

export function CampoData({ rotulo, valor, onPress, ajuda, icone = 'calendar-outline', iconeEsquerda, accessibilityLabel }) {
  return (
    <View style={styles.grupo}>
      {rotulo ? <Texto variante="rotulo">{rotulo}</Texto> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? `${rotulo}: ${valor}. Toque para alterar`}
        onPress={onPress}
        style={({ pressed }) => [styles.caixa, pressed && styles.foco]}
      >
        {iconeEsquerda ? <Ionicons name={iconeEsquerda} size={20} color={cores.teal} /> : null}
        <Texto style={styles.valorData}>{valor}</Texto>
        {iconeEsquerda ? null : <Ionicons name={icone} size={20} color={cores.teal} />}
      </Pressable>
      <Ajuda ajuda={ajuda} />
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: { gap: 8 },
  caixa: {
    minHeight: 52,
    borderRadius: raios.m,
    borderWidth: 1.5,
    borderColor: cores.teal,
    backgroundColor: cores.branco,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  caixaEscura: { borderColor: cores.branco },
  multilinha: { alignItems: 'flex-start', paddingVertical: 10, borderColor: cores.borda },
  foco: { borderColor: cores.lima, borderWidth: 2, paddingHorizontal: 13.5 },
  comErro: { borderColor: cores.perigo },
  input: { flex: 1, minHeight: 48, fontFamily: fontes.regular, fontSize: 15, color: cores.texto },
  inputMultilinha: { minHeight: 84, textAlignVertical: 'top' },
  valorData: { flex: 1 },
});
