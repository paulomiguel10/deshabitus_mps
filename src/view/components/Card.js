// Cards do protótipo. Variantes:
//   branco (padrão) · teal (escuro, texto branco — "Sua contagem") · info (azul-céu, avisos)
//   escuro (translúcido sobre o fundo teal — criar conta)
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Texto from './Texto';
import { cores, raios, sombra } from '../../theme/cores';

export function IconeBolha({ nome, tamanho = 40, fundo = cores.folha, cor = cores.teal, redondo }) {
  return (
    <View style={[styles.bolha, { width: tamanho, height: tamanho, borderRadius: redondo ? tamanho / 2 : 12, backgroundColor: fundo }]}>
      <Ionicons name={nome} size={tamanho * 0.5} color={cor} />
    </View>
  );
}

const VARIANTES = {
  branco: { fundo: cores.branco, titulo: cores.texto },
  teal: { fundo: cores.teal, titulo: cores.branco },
  info: { fundo: cores.ceuClaro, titulo: cores.texto, borda: cores.ceu },
  escuro: { fundo: cores.vidroEscuro, titulo: cores.branco, borda: cores.bordaEscura },
};

export default function Card({ titulo, icone, extra, variante = 'branco', style, children }) {
  const v = VARIANTES[variante] ?? VARIANTES.branco;
  return (
    <View
      style={[
        styles.card,
        variante !== 'escuro' && sombra,
        { backgroundColor: v.fundo },
        v.borda && { borderWidth: 1, borderColor: v.borda },
        style,
      ]}
    >
      {titulo || icone || extra ? (
        <View style={styles.cabecalho}>
          {icone ? <Ionicons name={icone} size={16} color={v.titulo} /> : null}
          {titulo ? <Texto variante="sobretitulo" cor={v.titulo} style={styles.titulo}>{titulo}</Texto> : null}
          {extra}
        </View>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: raios.card, padding: 24, gap: 14 },
  cabecalho: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  titulo: { flex: 1 },
  bolha: { alignItems: 'center', justifyContent: 'center' },
});
