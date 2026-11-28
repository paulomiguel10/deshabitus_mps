// Botões do protótipo (Figma).
// Variantes: primario (teal) · destaque (lima, para fundo escuro) · secundario (verde-claro)
//            contorno (branco com borda teal) · contornoClaro (borda branca, fundo escuro)
//            sos (coral) · perigo (excluir conta)
// forma="acao": linha de ação do Início (ícone + texto à esquerda, cantos 16).
// Alvo de toque >= 44 px (RNF09).
import { Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Texto from './Texto';
import { cores, raios } from '../../theme/cores';

const VARIANTES = {
  primario: { fundo: cores.teal, texto: cores.branco },
  destaque: { fundo: cores.lima, texto: cores.teal },
  secundario: { fundo: cores.folha, texto: cores.teal },
  contorno: { fundo: cores.branco, borda: cores.teal, texto: cores.teal },
  contornoClaro: { fundo: 'transparent', borda: cores.bordaEscura, texto: cores.branco },
  sos: { fundo: cores.coral, texto: cores.teal },
  perigo: { fundo: cores.perigoClaro, borda: '#F2B8B2', texto: cores.perigo },
};

export default function Botao({ titulo, onPress, variante = 'primario', desabilitado, icone, iconeDireita, forma, accessibilityHint }) {
  const v = VARIANTES[variante] ?? VARIANTES.primario;
  const acao = forma === 'acao';
  const corTexto = desabilitado ? cores.textoDesabilitado : v.texto;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titulo}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!desabilitado }}
      disabled={desabilitado}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        acao ? styles.acao : styles.pilula,
        variante === 'sos' && styles.sos,
        { backgroundColor: desabilitado ? cores.desabilitado : v.fundo },
        v.borda && !desabilitado && { borderWidth: 1.5, borderColor: v.borda },
        pressed && styles.pressionado,
      ]}
    >
      {icone ? <Ionicons name={icone} size={22} color={corTexto} /> : null}
      <Texto
        variante={acao ? 'rotulo' : 'botao'}
        cor={corTexto}
        style={acao && styles.textoAcao}
      >
        {titulo}
      </Texto>
      {iconeDireita ? <Ionicons name={iconeDireita} size={20} color={corTexto} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20 },
  pilula: { borderRadius: raios.pilula, justifyContent: 'center' },
  acao: { borderRadius: raios.g, justifyContent: 'flex-start', paddingHorizontal: 16, gap: 12 },
  sos: { borderRadius: 18, minHeight: 64 },
  textoAcao: { flex: 1 },
  pressionado: { opacity: 0.85, transform: [{ scale: 0.99 }] },
});
