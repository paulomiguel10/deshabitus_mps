// Design system do Deshabitus — protótipo oficial do Figma (arquivo "deshabitus").
// Cabeçalho teal escuro + painel claro arredondado, cards brancos, fonte Inter.
// As telas NUNCA usam cor "solta": sempre um token daqui.

export const cores = {
  teal: '#1A434E',            // cabeçalhos, botões principais e texto principal
  texto: '#1A434E',
  textoSuave: '#526A72',      // legendas e textos secundários
  inativo: '#5A6E7A',         // abas inativas, placeholders (≥ 4,5:1 sobre painel – RNF09)
  lima: '#D0E52B',            // destaque: progresso, seleção, botão em fundo escuro
  folha: '#DFF1EE',           // botão secundário e bolhas de ícone
  painel: '#EEF2F2',          // painel claro abaixo do cabeçalho e fundo de campos
  branco: '#FFFFFF',
  borda: '#C7D3D5',
  coral: '#F29083',           // só para o SOS (texto teal ≥ 4,5:1 – RNF09)
  ceu: '#BFE3F2',             // cards de aviso (SOS, e-mail enviado)
  ceuClaro: '#E3F4FA',
  perigo: '#B93F35',          // excluir conta (≥ 4,5:1 sobre perigoClaro – RNF09)
  perigoClaro: '#FDECEC',
  vidroEscuro: 'rgba(255,255,255,0.10)', // card sobre o fundo teal (criar conta)
  bordaEscura: 'rgba(255,255,255,0.22)',
  brancoSuave: 'rgba(255,255,255,0.78)',
  desabilitado: '#D5DCDE',
  textoDesabilitado: '#6E7F85',
};

export const fontes = {
  regular: 'Inter_400Regular',
  medio: 'Inter_500Medium',
  semi: 'Inter_600SemiBold',
  negrito: 'Inter_700Bold',
  extra: 'Inter_800ExtraBold',
};

// Base de 4 px
export const espaco = { xs: 4, p: 8, m: 12, g: 16, xg: 20, xxg: 24, xxxg: 32 };

// Cantos: campos e botões de ação 16, cards 24–32, botão principal em pílula
export const raios = { p: 8, m: 12, g: 16, card: 24, cardGrande: 32, painel: 40, pilula: 28 };

export const sombra = {
  shadowColor: '#000000',
  shadowOpacity: 0.08,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 6 },
  elevation: 2,
};
