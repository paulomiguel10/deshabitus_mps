// Estado compartilhado pelas telas (F-): quem está logado e qual é a jornada ativa.
// Não é uma classe do diagrama: é a "cola" da camada View do React.
// Segue o MVC: fala só com o C-GerenciarConta (nada de banco, Firebase ou serviços direto).
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { GerenciarConta } from '../controller/GerenciarConta';

const SessaoContext = createContext(null);

export function SessaoProvider({ children }) {
  // Sem Firebase configurado não há sessão para esperar
  const [carregando, setCarregando] = useState(GerenciarConta.nuvemConfigurada);
  const [usuario, setUsuario] = useState(null);   // E-Usuario ou null
  const [jornada, setJornada] = useState(null);   // E-Jornada ativa ou null
  const usuarioAtual = useRef(null);              // para os eventos lerem sempre a conta logada
  useEffect(() => { usuarioAtual.current = usuario; }, [usuario]);

  const recarregarJornada = useCallback(async (u = usuario) => {
    setJornada(await GerenciarConta.obterJornadaAtiva(u));
  }, [usuario]);

  // Relê o usuário logado (depois do cadastro ou de alterar o perfil)
  const recarregarUsuario = useCallback(async () => {
    const u = await GerenciarConta.carregarUsuarioLogado();
    setUsuario(u);
    return u;
  }, []);

  useEffect(
    () =>
      GerenciarConta.observarSessao(async (u) => {
        usuarioAtual.current = u;
        const j = await GerenciarConta.obterJornadaAtiva(u); // jornada lida antes de trocar a tela
        setUsuario(u);
        setJornada(j);
        setCarregando(false);
      }),
    []
  );

  // Qualquer mudança na jornada (registro, recomeço, modo...) relê a jornada: as telas abertas
  // recebem os dados novos sozinhas (economia, progresso, gráfico de gatilhos).
  useEffect(
    () =>
      GerenciarConta.acompanharJornada(async () => {
        const u = usuarioAtual.current;
        if (u) setJornada(await GerenciarConta.obterJornadaAtiva(u));
      }),
    []
  );

  return (
    <SessaoContext.Provider value={{ carregando, usuario, recarregarUsuario, jornada, recarregarJornada }}>
      {children}
    </SessaoContext.Provider>
  );
}

export const useSessao = () => useContext(SessaoContext);
