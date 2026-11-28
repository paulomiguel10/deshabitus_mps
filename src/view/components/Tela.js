// Moldura de todas as telas (Figma): cabeçalho teal com título branco e,
// abaixo, o painel claro com cantos de 40 px onde fica o conteúdo.
// escura = tela toda teal, sem painel (criar conta, recuperar senha, SOS).
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Texto from './Texto';
import Logo from './Logo';
import { cores, espaco, raios } from '../../theme/cores';

export default function Tela({ sobretitulo, titulo, subtitulo, topo, comLogo, centralizar, escura, children }) {
  const alinhar = centralizar ? 'center' : undefined;
  const temCabecalho = topo || comLogo || sobretitulo || titulo || subtitulo;
  return (
    <SafeAreaView style={styles.raiz} edges={['top', 'left', 'right']}>
      <ScrollView
        style={styles.raiz}
        contentContainerStyle={styles.rolagem}
        keyboardShouldPersistTaps="handled"
        overScrollMode="never"
      >
        {temCabecalho ? (
          <View style={styles.cabecalho}>
            {topo}
            {comLogo ? <View style={styles.logo}><Logo tamanho={titulo ? 24 : 40} soLima={!!titulo} /></View> : null}
            {sobretitulo ? <Texto variante="sobretitulo" cor={cores.lima} alinhar={alinhar}>{sobretitulo}</Texto> : null}
            {titulo ? <Texto variante="h1" cor={cores.branco} alinhar={alinhar} accessibilityRole="header">{titulo}</Texto> : null}
            {subtitulo ? <Texto cor={cores.brancoSuave} alinhar={alinhar}>{subtitulo}</Texto> : null}
          </View>
        ) : null}
        <View style={escura ? styles.conteudoEscuro : styles.painel}>{children}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: cores.teal },
  rolagem: { flexGrow: 1 },
  cabecalho: { paddingHorizontal: espaco.xxg, paddingTop: espaco.p, paddingBottom: espaco.xxxg, gap: 6 },
  logo: { alignItems: 'center', marginBottom: espaco.g },
  painel: {
    flexGrow: 1,
    backgroundColor: cores.painel,
    borderTopLeftRadius: raios.painel,
    borderTopRightRadius: raios.painel,
    paddingHorizontal: espaco.xxg,
    paddingTop: espaco.xxxg,
    paddingBottom: espaco.xxxg + espaco.g,
    gap: espaco.g,
  },
  conteudoEscuro: { flexGrow: 1, paddingHorizontal: espaco.xxg, paddingBottom: espaco.xxxg + espaco.g, gap: espaco.g },
});
