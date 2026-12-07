// F-TelaDesafios — UC04 Gerenciar desafios em grupo (VCP04) — US02. Aberta pelo atalho do Início.
// Três modos na mesma tela: lista (convites + meus desafios), criar e grupo (participantes + mural).
// Exige internet: sem conexão mostra o aviso e nada mais (RNF010, ADR-008).
// Visual: telas "Desafios" do Figma.
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, BackHandler, Pressable, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Tela from './components/Tela';
import Texto from './components/Texto';
import Card from './components/Card';
import Campo from './components/Campo';
import Botao from './components/Botao';
import Link from './components/Link';
import BarraProgresso from './components/BarraProgresso';
import { GerenciarDesafios } from '../controller/GerenciarDesafios';
import { obterModoExibicao } from '../strategies/modoExibicao';
import { useSessao } from './SessaoContext';
import { cores, raios } from '../theme/cores';

const AVISO_CONVITE = 'A entrada em um desafio acontece apenas por convite de um participante.'; // RN011

function SemInternet({ aoTentar }) {
  return (
    <>
      <Card variante="info">
        <View style={styles.linhaIcone}>
          <Ionicons name="cloud-offline-outline" size={22} color={cores.teal} />
          <Texto variante="h3">Sem internet</Texto>
        </View>
        <Texto>Os desafios precisam de internet. Conecte-se para continuar. O resto do app funciona normalmente.</Texto>
      </Card>
      <Botao titulo="Tentar de novo" variante="contorno" icone="refresh" onPress={aoTentar} />
    </>
  );
}

// ---------- Lista: convites recebidos e meus desafios ----------
function Lista({ usuario, abrir, irParaCriar, aoSemInternet }) {
  const [dados, setDados] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  const carregar = useCallback(async () => {
    try {
      setDados(await GerenciarDesafios.acessarDesafios(usuario));
    } catch (erro) {
      if (!(await GerenciarDesafios.verificarConexao())) aoSemInternet();
      else Alert.alert('Desafios', erro.message);
      setDados({ convites: [], desafios: [] });
    }
  }, [usuario, aoSemInternet]);

  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));

  // Convites em tempo real: aparecem sem precisar sair e voltar da tela
  useEffect(
    () => GerenciarDesafios.acompanharConvites(usuario, (convites) =>
      setDados((atual) => (atual ? { ...atual, convites } : atual))),
    [usuario]
  );

  const responder = async (acao, convite) => {
    setOcupado(true);
    try {
      if (acao === 'aceitar') {
        const desafio = await GerenciarDesafios.aceitarConvite(usuario, convite);
        abrir(desafio);
      } else {
        await GerenciarDesafios.recusarConvite(usuario, convite);
        await carregar();
      }
    } catch (erro) {
      Alert.alert('Convite', erro.message);
    } finally {
      setOcupado(false);
    }
  };

  if (!dados) return <ActivityIndicator color={cores.teal} />;

  return (
    <>
      {dados.convites.length > 0 ? (
        <Card
          titulo="Convites"
          extra={<View style={styles.contador}><Texto variante="legenda" cor={cores.teal}>{dados.convites.length}</Texto></View>}
        >
          {dados.convites.map((c) => (
            <View key={c.id} style={styles.convite}>
              <Texto variante="h3">{c.desafioNome}</Texto>
              <Texto variante="legenda">{c.remetenteNome || 'Um participante'} convidou você</Texto>
              <View style={styles.linhaBotoes}>
                <View style={styles.flex}><Botao titulo="Aceitar" variante="destaque" onPress={() => responder('aceitar', c)} desabilitado={ocupado} /></View>
                <View style={styles.flex}><Botao titulo="Recusar" variante="contorno" onPress={() => responder('recusar', c)} desabilitado={ocupado} /></View>
              </View>
            </View>
          ))}
        </Card>
      ) : null}

      <Card titulo="Meus desafios">
        {dados.desafios.length === 0 ? (
          <Texto cor={cores.textoSuave}>Você ainda não participa de nenhum desafio.</Texto>
        ) : (
          dados.desafios.map(({ desafio, participantes }) => (
            <Pressable
              key={desafio.id}
              accessibilityRole="button"
              accessibilityLabel={`Abrir o desafio ${desafio.nome}`}
              onPress={() => abrir(desafio)}
              style={({ pressed }) => [styles.itemDesafio, pressed && { opacity: 0.8 }]}
            >
              <View style={styles.flex}>
                <Texto variante="corpoForte">{desafio.nome}</Texto>
                {participantes !== null ? (
                  <Texto variante="legenda">{participantes} {participantes === 1 ? 'participante' : 'participantes'}</Texto>
                ) : null}
              </View>
              <Ionicons name="chevron-forward" size={20} color={cores.teal} />
            </Pressable>
          ))
        )}
      </Card>

      <Botao titulo="Criar desafio" variante="destaque" icone="add" onPress={irParaCriar} />
      <Link texto="Atualizar" icone="refresh" onPress={carregar} />
      <Texto variante="legenda" alinhar="center">{AVISO_CONVITE}</Texto>
    </>
  );
}

// ---------- Criar desafio ----------
function Criar({ usuario, abrir }) {
  const [nome, setNome] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const criar = async () => {
    setOcupado(true);
    try {
      abrir(await GerenciarDesafios.criarDesafio(usuario, nome));
    } catch (erro) {
      Alert.alert('Criar desafio', erro.message);
    } finally {
      setOcupado(false);
    }
  };
  return (
    <>
      <Card>
        <Campo rotulo="Nome do desafio" value={nome} onChangeText={setNome} placeholder="Ex.: Um dia de cada vez" maxLength={60} />
        <Texto variante="legenda">Depois de criar, convide as pessoas pelo e-mail da conta delas no Deshabitus.</Texto>
      </Card>
      <Botao titulo={ocupado ? 'Criando...' : 'Criar desafio'} onPress={criar} desabilitado={ocupado} />
    </>
  );
}

// ---------- Grupo: participantes, convidar e mural ----------
function Avatar({ nome, destaque }) {
  const iniciais = (nome || '?').split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
  return (
    <View style={[styles.avatar, destaque && { backgroundColor: cores.lima }]}>
      <Texto variante="rotulo" cor={cores.teal}>{iniciais}</Texto>
    </View>
  );
}

function Grupo({ usuario, desafio }) {
  const [grupo, setGrupo] = useState(null);
  const [erro, setErro] = useState(null);
  const [email, setEmail] = useState('');
  const [texto, setTexto] = useState('');
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    let parar = null;
    let ativo = true;
    GerenciarDesafios.consultarGrupo(usuario, desafio, (g) => ativo && setGrupo(g), (e) => ativo && setErro(e.message))
      .then((f) => { if (ativo) parar = f; else f(); })
      .catch((e) => ativo && setErro(e.message));
    return () => { ativo = false; parar?.(); };
  }, [usuario, desafio]);

  const convidar = async () => {
    setOcupado(true);
    try {
      await GerenciarDesafios.convidarParticipante(usuario, desafio, email);
      setEmail('');
      Alert.alert('Convite enviado', 'A pessoa vai ver o convite na tela de desafios dela.');
    } catch (e) {
      Alert.alert('Convidar', e.message);
    } finally {
      setOcupado(false);
    }
  };

  const [enviando, setEnviando] = useState(false);
  const enviar = async () => {
    if (enviando || !texto.trim()) return; // evita mensagem vazia ou enviada duas vezes
    setEnviando(true);
    try {
      await GerenciarDesafios.enviarMensagem(usuario, desafio, texto);
      setTexto('');
    } catch (e) {
      Alert.alert('Mural', e.message);
    } finally {
      setEnviando(false);
    }
  };

  if (erro) {
    return (
      <Card variante="info" icone="warning-outline">
        <Texto>{erro}</Texto>
      </Card>
    );
  }
  if (!grupo) return <ActivityIndicator color={cores.teal} />;

  const exibir = obterModoExibicao(grupo.modo);
  const maior = Math.max(1, ...grupo.participantes.map((p) => p.diasProgresso));

  return (
    <>
      <Card titulo="Participantes" extra={<Texto variante="legenda">{grupo.participantes.length}</Texto>}>
        {grupo.participantes.map((p) => {
          const oculto = p.souEu && !exibir.mostraMetricas; // RN09: o próprio número some no modo cego
          return (
            <View key={p.id} style={styles.participante}>
              <Avatar nome={p.nome} destaque={p.souEu} />
              <View style={styles.flex}>
                <View style={styles.linhaNome}>
                  <Texto variante="corpoForte" style={styles.flex}>{p.souEu ? 'Você' : p.nome}</Texto>
                  <Texto variante="rotulo" cor={cores.textoSuave}>{oculto ? 'Oculto no modo cego' : `${p.diasProgresso} ${p.diasProgresso === 1 ? 'dia' : 'dias'}`}</Texto>
                </View>
                {oculto ? null : <BarraProgresso fina fracao={p.diasProgresso / maior} rotulo={`${p.diasProgresso} dias`} />}
              </View>
            </View>
          );
        })}
        <Texto variante="legenda">O grupo vê só os dias de progresso de cada um. Gatilhos, recaídas e check-ins são só seus.</Texto>
      </Card>

      <Card titulo="Convidar pessoas" icone="person-add-outline">
        <Campo
          value={email}
          onChangeText={setEmail}
          placeholder="E-mail da pessoa"
          accessibilityLabel="E-mail de quem você quer convidar"
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <Botao titulo={ocupado ? 'Enviando...' : 'Enviar convite'} variante="contorno" onPress={convidar} desabilitado={ocupado} />
      </Card>

      <Card titulo="Mural de apoio" icone="chatbubbles-outline">
        {grupo.mensagens.length === 0 ? (
          <Texto cor={cores.textoSuave}>Nenhuma mensagem ainda. Que tal mandar a primeira?</Texto>
        ) : (
          grupo.mensagens.map((m) => (
            <View key={m.id} style={[styles.balao, m.minha ? styles.balaoMeu : styles.balaoOutro]}>
              {m.minha ? null : <Texto variante="legenda" cor={cores.teal}>{m.autorNome}</Texto>}
              <Texto>{m.texto}</Texto>
              <Texto variante="legenda" alinhar="right">{new Date(m.dataHora).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</Texto>
            </View>
          ))
        )}
        <View style={styles.linhaEnvio}>
          <View style={styles.flex}>
            <Campo value={texto} onChangeText={setTexto} placeholder="Mensagem de apoio" accessibilityLabel="Mensagem de apoio" maxLength={500} />
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Enviar mensagem" accessibilityState={{ disabled: enviando }} onPress={enviar} style={({ pressed }) => [styles.enviar, (pressed || enviando) && { opacity: 0.6 }]}>
            <Ionicons name="send" size={20} color={cores.teal} />
          </Pressable>
        </View>
      </Card>
    </>
  );
}

// ---------- Tela ----------
export default function TelaDesafios() {
  const { usuario } = useSessao();
  const [modo, setModo] = useState('lista'); // 'lista' | 'criar' | 'grupo' | 'offline'
  const [desafio, setDesafio] = useState(null);

  const abrir = useCallback((d) => { setDesafio(d); setModo('grupo'); }, []);
  const aoSemInternet = useCallback(() => setModo('offline'), []);

  // Botão "voltar" do Android: dentro de um desafio (ou criando), volta para a lista em vez de sair da tela
  useFocusEffect(
    useCallback(() => {
      const assinatura = BackHandler.addEventListener('hardwareBackPress', () => {
        if (modo === 'criar' || modo === 'grupo') {
          setModo('lista');
          return true;
        }
        return false;
      });
      return () => assinatura.remove();
    }, [modo])
  );
  const voltar = <Link texto="Meus desafios" icone="chevron-back" alinhar="left" cor={cores.branco} onPress={() => setModo('lista')} />;

  if (modo === 'offline') {
    return (
      <Tela titulo="Desafios em grupo" subtitulo="Apoio de outras pessoas na mesma situação.">
        <SemInternet aoTentar={() => setModo('lista')} />
      </Tela>
    );
  }
  if (modo === 'criar') {
    return (
      <Tela topo={voltar} titulo="Criar desafio" subtitulo="Dê um nome e depois convide quem você quiser.">
        <Criar usuario={usuario} abrir={abrir} />
      </Tela>
    );
  }
  if (modo === 'grupo' && desafio) {
    return (
      <Tela topo={voltar} sobretitulo="Desafio em grupo" titulo={desafio.nome}>
        <Grupo usuario={usuario} desafio={desafio} />
      </Tela>
    );
  }
  return (
    <Tela titulo="Desafios em grupo" subtitulo="Apoio de outras pessoas na mesma situação.">
      <Lista usuario={usuario} abrir={abrir} irParaCriar={() => setModo('criar')} aoSemInternet={aoSemInternet} />
    </Tela>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  linhaIcone: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  contador: { backgroundColor: cores.lima, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 1 },
  convite: { gap: 6, paddingBottom: 4 },
  linhaBotoes: { flexDirection: 'row', gap: 10, marginTop: 6 },
  itemDesafio: {
    flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 64,
    backgroundColor: cores.painel, borderRadius: raios.g, paddingHorizontal: 16, paddingVertical: 12,
  },
  participante: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 },
  linhaNome: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: cores.folha, alignItems: 'center', justifyContent: 'center' },
  balao: { borderRadius: raios.g, padding: 12, gap: 4, maxWidth: '88%' },
  balaoMeu: { alignSelf: 'flex-end', backgroundColor: cores.folha },
  balaoOutro: { alignSelf: 'flex-start', backgroundColor: cores.painel },
  linhaEnvio: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  enviar: { width: 52, height: 52, borderRadius: 26, backgroundColor: cores.lima, alignItems: 'center', justifyContent: 'center' },
});
