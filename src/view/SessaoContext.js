// Estado compartilhado pelas telas (F-): quem está logado e qual é a jornada ativa.
// Não é uma classe do diagrama: é a "cola" da camada View do React.
// Segue o MVC: fala só com o C-GerenciarConta (nada de banco, Firebase ou serviços direto).
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { GerenciarConta } from '../controller/GerenciarConta';

const SessaoContext = createContext(null);

export function SessaoProvider({ children }) {
  // Sem Firebase configurado não há sessão para esperar
  const [carregando, setCarregando] = useState(GerenciarConta.nuvemConfigurada);
  const [usuario, setUsuario] = useState(null);   // E-Usuario ou null
  const [jornada, setJornada] = useState(null);   // E-Jornada ativa ou null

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
        setUsuario(u);
        setJornada(await GerenciarConta.obterJornadaAtiva(u));
        setCarregando(false);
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
