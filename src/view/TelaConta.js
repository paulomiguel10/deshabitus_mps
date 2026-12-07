// F-TelaConta — UC01 Gerenciar conta e perfil (VCP01)
// Sem usuário logado: entrar, criar conta (US01) e recuperar senha.
// Com usuário logado: perfil (alterar dados e excluir conta).
// Visual: protótipo do Figma (tela login, Criar conta, Recuperar senha). A lógica fica no C-GerenciarConta.
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import Tela from './components/Tela';
import Texto from './components/Texto';
import Campo from './components/Campo';
import Botao from './components/Botao';
import Card, { IconeBolha } from './components/Card';
import Link from './components/Link';
import Interruptor from './components/Interruptor';
import { GerenciarConta } from '../controller/GerenciarConta';
import { useSessao } from './SessaoContext';
import { confirmarSaida } from './confirmarSaida';
import { cores } from '../theme/cores';

// Executa uma ação do controller mostrando "aguarde" e o erro, se houver
function useAcao() {
  const [ocupado, setOcupado] = useState(false);
  // tratar(erro): devolve true quando a tela já mostrou um aviso próprio (com o próximo passo)
  const executar = async (acao, tituloErro, tratar) => {
    setOcupado(true);
    try {
      return await acao();
    } catch (erro) {
      if (!tratar?.(erro)) Alert.alert(tituloErro, erro.message);
      return undefined;
    } finally {
      setOcupado(false);
    }
  };
  return [ocupado, executar];
}

function AvisoFirebase() {
  if (GerenciarConta.nuvemConfigurada) return null;
  return (
    <Card variante="info" icone="warning-outline" titulo="Configuração">
      <Texto cor={cores.perigo}>Firebase não configurado: preencha o arquivo .env (TUTORIAL.md, seção 4).</Texto>
    </Card>
  );
}

function Entrar({ irPara, emailInicial }) {
  const [email, setEmail] = useState(emailInicial ?? '');
  const [senha, setSenha] = useState('');
  const { recarregarJornada } = useSessao();
  const [ocupado, executar] = useAcao();
  // Depois do login o Firebase avisa a sessão (onAuthStateChanged) e a navegação muda sozinha.
  // Em aparelho novo o histórico é baixado da nuvem; por isso a jornada é relida no fim.
  const entrar = () =>
    executar(async () => {
      const usuario = await GerenciarConta.fazerLogin(email, senha);
      await recarregarJornada(usuario);
    }, 'Não foi possível entrar', (erro) => {
      if (!['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found'].includes(erro.codigo)) return false;
      Alert.alert('Não foi possível entrar', erro.message, [
        { text: 'Tentar de novo', style: 'cancel' },
        { text: 'Esqueci minha senha', onPress: () => irPara('recuperar', email) },
      ]);
      return true;
    });

  return (
    <>
      <AvisoFirebase />
      <Campo icone="mail-outline" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="E-mail" accessibilityLabel="E-mail" />
      <Campo icone="lock-closed-outline" value={senha} onChangeText={setSenha} secureTextEntry autoComplete="password" placeholder="Senha" accessibilityLabel="Senha" />
      <Link texto="Esqueci minha senha" alinhar="right" cor={cores.textoSuave} onPress={() => irPara('recuperar', email)} />
      <View style={styles.acoes}>
        <Botao titulo={ocupado ? 'Entrando...' : 'Entrar'} onPress={entrar} desabilitado={ocupado} />
        <Botao titulo="Criar conta" variante="contorno" onPress={() => irPara('cadastro')} />
      </View>
    </>
  );
}

function Cadastrar({ irPara, emailInicial }) {
  const { recarregarUsuario } = useSessao();
  const [f, setF] = useState({ nome: '', email: emailInicial ?? '', senha: '', confirmacao: '', aceiteTermos: false });
  const set = (campo) => (valor) => setF((atual) => ({ ...atual, [campo]: valor }));
  const [ocupado, executar] = useAcao();

  const cadastrar = () =>
    executar(async () => {
      if (f.senha !== f.confirmacao) throw new Error('As senhas não conferem.');
      await GerenciarConta.cadastrarConta(f.nome, f.email, f.senha, f.aceiteTermos);
      await recarregarUsuario();
    }, 'Cadastro', (erro) => {
      if (erro.codigo !== 'auth/email-already-in-use') return false;
      Alert.alert('Este e-mail já tem uma conta', 'Entre com ele ou crie uma nova senha pelo link que enviamos ao e-mail.', [
        { text: 'Entrar', onPress: () => irPara('entrar', f.email) },
        { text: 'Esqueci minha senha', onPress: () => irPara('recuperar', f.email) },
      ]);
      return true;
    });

  const senhasDiferentes = f.confirmacao.length > 0 && f.senha !== f.confirmacao;

  return (
    <>
      <AvisoFirebase />
      <Card variante="escuro">
        <Campo escuro rotulo="Nome" value={f.nome} onChangeText={set('nome')} autoComplete="name" />
        <Campo escuro rotulo="E-mail" value={f.email} onChangeText={set('email')} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="seu@email.com" />
        <Campo escuro rotulo="Senha" ajuda="Use pelo menos 6 caracteres." value={f.senha} onChangeText={set('senha')} secureTextEntry />
        <Campo
          escuro
          rotulo="Confirmar senha"
          value={f.confirmacao}
          onChangeText={set('confirmacao')}
          secureTextEntry
          erro={senhasDiferentes ? 'As senhas não conferem.' : undefined}
        />
      </Card>
      {/* RN03: aceite obrigatório antes de criar a conta */}
      <Interruptor
        rotulo="Aceito os termos de uso e o tratamento dos meus dados de saúde, conforme a LGPD."
        valor={f.aceiteTermos}
        onChange={set('aceiteTermos')}
        escuro
      />
      <Botao titulo={ocupado ? 'Criando conta...' : 'Criar conta'} variante="destaque" onPress={cadastrar} desabilitado={ocupado || !f.aceiteTermos} />
      <Link texto="Já tenho conta" cor={cores.lima} onPress={() => irPara('entrar')} />
    </>
  );
}

function Recuperar({ irPara, emailInicial }) {
  const [email, setEmail] = useState(emailInicial ?? '');
  const [enviado, setEnviado] = useState(false);
  const [ocupado, executar] = useAcao();
  const enviar = async () => {
    const ok = await executar(async () => {
      await GerenciarConta.recuperarSenha(email);
      return true;
    }, 'Recuperar senha');
    if (ok) setEnviado(true);
  };

  if (enviado) {
    return (
      <>
        <Card variante="info" style={styles.enviado}>
          <IconeBolha nome="mail-open-outline" tamanho={48} fundo={cores.ceu} redondo />
          <Texto variante="h3" alinhar="center">Confira sua caixa de entrada</Texto>
          <Texto alinhar="center" cor={cores.textoSuave}>
            Se {email.trim().toLowerCase()} tiver conta no Deshabitus, o link para criar uma nova senha chega em alguns minutos.
            Confira também o Spam e as abas Promoções e Atualizações.
          </Texto>
          <Texto variante="legenda" alinhar="center">
            Não chegou? Confira se o e-mail está certo: se ele não tiver conta, nenhum link é enviado, e você pode criar a conta com ele.
          </Texto>
        </Card>
        <Botao titulo={ocupado ? 'Enviando...' : 'Reenviar link'} variante="contorno" onPress={enviar} desabilitado={ocupado} />
        <Link texto="Criar conta com este e-mail" onPress={() => irPara('cadastro', email)} />
        <View style={styles.empurrar} />
        <Botao titulo="Voltar para o login" variante="destaque" iconeDireita="log-in-outline" onPress={() => irPara('entrar')} />
      </>
    );
  }

  return (
    <>
      <AvisoFirebase />
      <Card variante="escuro">
        <Campo escuro rotulo="E-mail" icone="mail-outline" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="seu@email.com" />
      </Card>
      <Botao titulo={ocupado ? 'Enviando...' : 'Enviar link'} variante="destaque" onPress={enviar} desabilitado={ocupado} />
    </>
  );
}

function Perfil() {
  const { usuario, recarregarUsuario } = useSessao();
  const [nome, setNome] = useState(usuario.nome);
  const [email, setEmail] = useState(usuario.email);
  const [senhaExclusao, setSenhaExclusao] = useState('');
  const [ocupado, executar] = useAcao();

  const salvar = async () => {
    const ok = await executar(async () => {
      await GerenciarConta.atualizarPerfil(usuario, nome, email);
      await recarregarUsuario();
      return true;
    }, 'Perfil');
    if (ok) {
      const trocouEmail = email.trim().toLowerCase() !== usuario.email;
      Alert.alert('Perfil', trocouEmail
        ? 'Dados salvos. Confirme o novo e-mail pelo link que enviamos; até lá, continua valendo o e-mail atual.'
        : 'Dados salvos.');
    }
  };

  // RN04: confirmação antes de excluir
  const excluir = () =>
    Alert.alert('Excluir conta', 'Todos os seus dados serão apagados do aparelho e da nuvem. Essa ação não pode ser desfeita.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => executar(() => GerenciarConta.excluirConta(usuario, senhaExclusao), 'Excluir conta') },
    ]);

  return (
    <>
      <Card>
        <View style={styles.tituloPerfil}>
          <IconeBolha nome="person-outline" tamanho={36} />
          <Texto variante="h3">Meu perfil</Texto>
        </View>
        <Campo rotulo="Nome" icone="person-outline" value={nome} onChangeText={setNome} />
        <Campo rotulo="E-mail" icone="mail-outline" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
        <Botao titulo={ocupado ? 'Salvando...' : 'Salvar alterações'} icone="checkmark" onPress={salvar} desabilitado={ocupado} />
      </Card>
      <Botao titulo="Sair da conta" variante="contorno" icone="log-out-outline" onPress={() => confirmarSaida(usuario)} desabilitado={ocupado} />
      <View style={styles.zonaPerigo}>
        <Texto variante="legenda" alinhar="center">Excluir a conta apaga seus dados do aparelho e da nuvem. Depois, o mesmo e-mail pode ser usado numa conta nova.</Texto>
        <Campo rotulo="Senha atual (para confirmar)" icone="lock-closed-outline" value={senhaExclusao} onChangeText={setSenhaExclusao} secureTextEntry autoComplete="password" />
        <Botao titulo="Excluir conta" variante="perigo" icone="trash-outline" onPress={excluir} desabilitado={ocupado || !senhaExclusao} />
      </View>
    </>
  );
}

// Cabeçalho de cada modo (Figma): login = logo + frase sobre o painel claro;
// criar conta e recuperar senha = tela toda teal ("escura").
const CABECALHOS = {
  entrar: { comLogo: true, subtitulo: 'Entre para continuar a sua jornada.', centralizar: true },
  cadastro: { comLogo: true, titulo: 'Criar conta', subtitulo: 'Preencha seus dados para começar.', centralizar: true, escura: true },
  recuperar: { titulo: 'Recuperar senha', subtitulo: 'Informe o e-mail da sua conta para receber o link de nova senha.', escura: true },
};

export default function TelaConta() {
  const { usuario } = useSessao();
  const [modo, setModo] = useState('entrar'); // 'entrar' | 'cadastro' | 'recuperar'
  const [emailSugerido, setEmailSugerido] = useState(''); // passa o e-mail de um modo para o outro
  const irPara = (novo, email) => { if (email !== undefined) setEmailSugerido(email); setModo(novo); };

  if (usuario) {
    return (
      <Tela comLogo titulo="Conta e perfil" subtitulo="Nome, e-mail e exclusão da conta." centralizar>
        <Perfil />
      </Tela>
    );
  }

  const voltar = modo !== 'entrar'
    ? <Link texto="Voltar" icone="chevron-back" alinhar="left" cor={cores.branco} onPress={() => setModo('entrar')} />
    : <View style={styles.espacoTopo} />;
  return (
    <Tela topo={voltar} {...CABECALHOS[modo]}>
      {modo === 'entrar' ? <Entrar key={`e-${emailSugerido}`} irPara={irPara} emailInicial={emailSugerido} /> : null}
      {modo === 'cadastro' ? <Cadastrar key={`c-${emailSugerido}`} irPara={irPara} emailInicial={emailSugerido} /> : null}
      {modo === 'recuperar' ? <Recuperar key={`r-${emailSugerido}`} irPara={irPara} emailInicial={emailSugerido} /> : null}
    </Tela>
  );
}

const styles = StyleSheet.create({
  acoes: { gap: 14, marginTop: 8 },
  enviado: { alignItems: 'center', paddingVertical: 28 },
  empurrar: { flexGrow: 1, minHeight: 40 },
  tituloPerfil: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  zonaPerigo: { marginTop: 16, gap: 10 },
  espacoTopo: { height: 40 },
});
