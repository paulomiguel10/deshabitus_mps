// F-TelaConfiguracoes — UC08 Configurar notificações motivacionais (VCP06) — aba "Ajustes"
// Pelo VCP06 esta tela se liga só ao C-ConfigurarNotificacoes.
// Os atalhos abaixo só navegam para as telas de outros casos de uso (não acessam entidades).
// Visual: telas "Ajustes" do Figma.
// TODO (UC08): ligar o interruptor ao C-ConfigurarNotificacoes (RN025).
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Tela from './components/Tela';
import Texto from './components/Texto';
import Card from './components/Card';
import ItemLista from './components/ItemLista';
import { cores } from '../theme/cores';

export default function TelaConfiguracoes({ navigation }) {
  return (
    <Tela titulo="Ajustes" subtitulo="Sua jornada, do seu jeito.">
      <Card titulo="Notificações motivacionais" icone="notifications-outline">
        <Texto>A implementar (UC08).</Texto>
        <Texto variante="legenda">Ativadas só com a sua autorização. Você poderá desligar a qualquer momento.</Texto>
      </Card>
      <ItemLista
        titulo="Modo de desabituação"
        descricao="Padrão ou cego"
        icone="eye-outline"
        onPress={() => navigation.navigate('TelaOpcoesJornada')}
      />
      <ItemLista
        titulo="Conta e perfil"
        descricao="Nome, e-mail e exclusão da conta"
        icone="person-outline"
        onPress={() => navigation.navigate('TelaConta')}
      />
      <View style={styles.aviso}>
        <Ionicons name="shield-checkmark-outline" size={18} color={cores.textoSuave} />
        <Texto variante="legenda" style={styles.flex}>Mensagens neutras, sem o nome do hábito. No modo cego, também sem números.</Texto>
      </View>
    </Tela>
  );
}

const styles = StyleSheet.create({
  aviso: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', paddingHorizontal: 4 },
  flex: { flex: 1 },
});
