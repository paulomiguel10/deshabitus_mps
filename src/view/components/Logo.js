// Marca "deshabitus": "des" em verde-limão + "habitus" (branco no fundo teal, teal no fundo claro).
// Feita em texto para ficar nítida em qualquer tela. Para usar a imagem oficial do Figma,
// exporte a logo em PNG 3x para assets/ e troque este componente por um <Image>.
import { Text } from 'react-native';
import { cores, fontes } from '../../theme/cores';

export default function Logo({ tamanho = 28, sobreClaro = false, soLima = false }) {
  const corResto = soLima ? cores.lima : sobreClaro ? cores.teal : cores.branco;
  return (
    <Text
      accessibilityRole="header"
      accessibilityLabel="Deshabitus"
      style={{ fontFamily: fontes.extra, fontSize: tamanho, lineHeight: tamanho * 1.25, letterSpacing: -0.5 }}
    >
      <Text style={{ color: cores.lima }}>des</Text>
      <Text style={{ color: corResto }}>habitus</Text>
    </Text>
  );
}
