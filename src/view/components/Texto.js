// Tipografia do design system (Inter). Toda tela usa <Texto> em vez de <Text>,
// porque a fonte precisa ser informada em cada texto (o React Native não herda fonte).
import { Text } from 'react-native';
import { cores, fontes } from '../../theme/cores';

const VARIANTES = {
  h1: { fontFamily: fontes.negrito, fontSize: 26, lineHeight: 34, color: cores.texto },
  h2: { fontFamily: fontes.negrito, fontSize: 22, lineHeight: 30, color: cores.texto },
  h3: { fontFamily: fontes.negrito, fontSize: 18, lineHeight: 24, color: cores.texto },
  corpo: { fontFamily: fontes.regular, fontSize: 15, lineHeight: 23, color: cores.texto },
  corpoForte: { fontFamily: fontes.semi, fontSize: 15, lineHeight: 22, color: cores.texto },
  rotulo: { fontFamily: fontes.semi, fontSize: 14, lineHeight: 20, color: cores.texto },
  legenda: { fontFamily: fontes.regular, fontSize: 12, lineHeight: 18, color: cores.textoSuave },
  sobretitulo: { fontFamily: fontes.negrito, fontSize: 12, lineHeight: 18, letterSpacing: 1.2, textTransform: 'uppercase', color: cores.texto },
  numero: { fontFamily: fontes.negrito, fontSize: 40, lineHeight: 48, color: cores.texto },
  numeroGrande: { fontFamily: fontes.negrito, fontSize: 64, lineHeight: 68, letterSpacing: -2.5, color: cores.texto },
  botao: { fontFamily: fontes.negrito, fontSize: 16, lineHeight: 22, color: cores.texto },
};

export default function Texto({ variante = 'corpo', cor, alinhar, style, children, ...props }) {
  return (
    <Text style={[VARIANTES[variante], cor && { color: cor }, alinhar && { textAlign: alinhar }, style]} {...props}>
      {children}
    </Text>
  );
}
