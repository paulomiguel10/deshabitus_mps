// F-TelaConfiguracoes — UC08 Configurar notificações motivacionais (VCP06) — aba "Ajustes"
// Pelo VCP06 esta tela se liga só ao C-ConfigurarNotificacoes.
// Os atalhos abaixo só navegam para as telas de outros casos de uso (não acessam entidades).
// Visual: telas "Ajustes" do Figma (desligadas, ligadas com prévia e permissão negada).
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Tela from './components/Tela';
import Texto from './components/Texto';
import Card from './components/Card';
import Botao from './components/Botao';
import Link from './components/Link';
import Interruptor from './components/Interruptor';
import ItemLista from './components/ItemLista';
import { ConfigurarNotificacoes } from '../controller/ConfigurarNotificacoes';
import { useSessao } from './SessaoContext';
import { confirmarSaida } from './confirmarSaida';
import { cores, raios } from '../theme/cores';

function Previa() {
  return (
    <View style={styles.previa} accessible accessibilityLabel="Prévia da notificação na tela bloqueada">
      <Texto variante="sobretitulo" cor={cores.brancoSuave}>Prévia · tela bloqueada</Texto>
      <View style={styles.previaNotificacao}>
        <Texto>
          <Texto variante="corpoForte">Deshabitus</Texto> · {ConfigurarNotificacoes.textoNeutro(0)}
        </Texto>
      </View>
    </View>
  );
}

export default function TelaConfiguracoes({ navigation }) {
  const { usuario, recarregarUsuario } = useSessao();
  const [ativas, setAtivas] = useState(Boolean(usuario?.notificacoesAtivas));
  const [permissaoNegada, setPermissaoNegada] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  // Se a pessoa tirou a permissão nas configurações do celular, a tela mostra o aviso
  useFocusEffect(
    useCallback(() => {
      let ativo = true;
      if (usuario?.notificacoesAtivas) {
        ConfigurarNotificacoes.possuiPermissao().then((ok) => ativo && setPermissaoNegada(!ok));
      }
      return () => { ativo = false; };
    }, [usuario])
  );

  const alterar = async (valor) => {
    setOcupado(true);
    try {
      const resultado = await ConfigurarNotificacoes.alterarNotificacoes(usuario, valor);
      setAtivas(resultado.ativas);
      setPermissaoNegada(resultado.permissaoNegada);
      await recarregarUsuario();
    } catch (erro) {
      Alert.alert('Notificações', erro.message);
    } finally {
      setOcupado(false);
    }
  };

  const testar = async () => {
    const enviou = await ConfigurarNotificacoes.enviarNotificacao();
    if (!enviou) setPermissaoNegada(true);
  };

  return (
    <Tela titulo="Ajustes" subtitulo="Sua jornada, do seu jeito.">
      <Card titulo="Notificações motivacionais" icone="notifications-outline">
        <Interruptor
          forte
          rotulo="Receber notificações motivacionais"
          valor={ativas && !permissaoNegada}
          onChange={(v) => !ocupado && alterar(v)}
        />
        <Texto variante="legenda">Ativadas com sua autorização. Você pode desligar a qualquer momento.</Texto>

        {permissaoNegada ? (
          <Card variante="info">
            <View style={styles.linhaIcone}>
              <Ionicons name="notifications-off-outline" size={20} color={cores.teal} />
              <Texto variante="corpoForte">Permissão negada</Texto>
            </View>
            <Texto variante="legenda" cor={cores.texto}>
              O celular não está deixando o Deshabitus mostrar notificações. Libere nas configurações e volte aqui.
            </Texto>
            <Botao titulo="Abrir configurações do celular" variante="contorno" onPress={ConfigurarNotificacoes.abrirConfiguracoesDoCelular} />
          </Card>
        ) : null}

        {ativas && !permissaoNegada ? (
          <>
            <Previa />
            <Link texto="Mostrar uma agora" icone="paper-plane-outline" onPress={testar} />
          </>
        ) : null}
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
      <ItemLista
        titulo="Sair da conta"
        descricao="Voltar ao login ou entrar com outra conta"
        icone="log-out-outline"
        onPress={() => confirmarSaida(usuario)}
      />
      <View style={styles.aviso}>
        <Ionicons name="shield-checkmark-outline" size={18} color={cores.textoSuave} />
        <View style={styles.flex}>
          <Texto variante="legenda">Mensagens neutras, sem o nome do hábito. No modo cego, também sem números.</Texto>
          <Texto variante="legenda" cor={cores.texto}>Notificações locais: funcionam sem internet.</Texto>
        </View>
      </View>
    </Tela>
  );
}

const styles = StyleSheet.create({
  linhaIcone: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  previa: { backgroundColor: cores.teal, borderRadius: raios.g, padding: 14, gap: 10 },
  previaNotificacao: { backgroundColor: cores.branco, borderRadius: raios.m, padding: 14 },
  aviso: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', paddingHorizontal: 4 },
  flex: { flex: 1, gap: 4 },
});
