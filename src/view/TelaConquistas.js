// F-TelaConquistas — UC10 Consultar medalhas e conquistas (VCP08) — aba "Progresso"
// Marcos (5, 10, 20, 40, 60 dias consecutivos), medalhas (60, 90, 120, 150) e conquistas de manutenção (RN022, RN023).
// Medalhas já obtidas não somem após recaída (RN024). Modo cego: números de dias ocultos (RN09).
// Visual: telas "Conquistas" do Figma.
import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Tela from './components/Tela';
import Texto from './components/Texto';
import Card from './components/Card';
import BarraProgresso from './components/BarraProgresso';
import { ConsultarConquistas, TipoConquista } from '../controller/ConsultarConquistas';
import { obterModoExibicao } from '../strategies/modoExibicao';
import { useSessao } from './SessaoContext';
import { cores } from '../theme/cores';

// Cor de cada medalha (os nomes vêm de MEDALHAS em model/regras.js)
const COR_MEDALHA = { Bronze: '#B0713A', Prata: '#8C979C', Ouro: '#C9970C', Diamante: '#2E9CC4' };

function Marco({ dias, atingido }) {
  return (
    <View
      accessibilityLabel={`Marco de ${dias} dias ${atingido ? 'atingido' : 'ainda não atingido'}`}
      style={[styles.marco, !atingido && styles.marcoPendente]}
    >
      <Texto variante="rotulo" cor={atingido ? cores.teal : cores.inativo}>{dias}d</Texto>
      {atingido ? <Ionicons name="checkmark-circle" size={14} color={cores.teal} /> : null}
    </View>
  );
}

function LinhaMedalha({ nome, detalhe, cor, icone, obtida, direita, ultima }) {
  return (
    <View style={[styles.item, !ultima && styles.divisor, !obtida && styles.bloqueada]}>
      <View style={[styles.icone, { backgroundColor: cor }]}>
        <Ionicons name={icone} size={22} color={cores.branco} />
      </View>
      <View style={styles.flex}>
        <Texto variante="corpoForte">{nome}</Texto>
        <Texto variante="legenda">{detalhe}</Texto>
      </View>
      {obtida ? (
        <View style={styles.obtida}>
          <Ionicons name="checkmark" size={12} color={cores.teal} />
          <Texto variante="legenda" cor={cores.teal}>Obtida</Texto>
        </View>
      ) : direita ? (
        <Texto variante="legenda">{direita}</Texto>
      ) : null}
    </View>
  );
}

export default function TelaConquistas() {
  const { jornada } = useSessao();
  const [dados, setDados] = useState(null);

  useFocusEffect(
    useCallback(() => {
      let ativo = true;
      ConsultarConquistas.consultarConquistas(jornada)
        .then((d) => ativo && d && setDados(d))
        .catch((e) => console.warn('[conquistas]', e?.message ?? e));
      return () => { ativo = false; };
    }, [jornada])
  );

  if (!dados) {
    return (
      <Tela titulo="Conquistas">
        <ActivityIndicator color={cores.teal} />
      </Tela>
    );
  }
  const exibir = obterModoExibicao(dados.modo);
  const dias = dados.diasConsecutivos;
  const medalhasObtidas = new Set(dados.conquistas.filter((c) => c.tipo === TipoConquista.MEDALHA).map((c) => c.nome));
  const manutencoes = dados.conquistas.filter((c) => c.tipo === TipoConquista.MANUTENCAO);
  const ultimaMedalha = dados.medalhas.at(-1).diasNecessarios;

  return (
    <Tela titulo="Conquistas">
      <Card variante="teal" titulo="Sua contagem" extra={<Ionicons name="leaf" size={16} color={cores.lima} />} style={styles.contagem}>
        {exibir.mostraMetricas ? (
          <>
            <View style={styles.numero}>
              <Texto variante="numeroGrande" cor={cores.branco}>{dias}</Texto>
              <Texto variante="h3" cor={cores.brancoSuave}>{dias === 1 ? 'dia' : 'dias'}</Texto>
            </View>
            <BarraProgresso sobreEscuro fracao={dias / dados.proximoMarco} rotulo={exibir.progresso(dias, dados.proximoMarco)} />
            <View style={styles.rodapeContagem}>
              <Texto variante="rotulo" cor={cores.branco}>{exibir.progresso(dias, dados.proximoMarco)}</Texto>
              <Texto variante="legenda" cor={cores.brancoSuave}>até o próximo marco</Texto>
            </View>
          </>
        ) : (
          <>
            <Texto variante="h2" cor={cores.branco}>{exibir.dias(dias)}</Texto>
            <Texto cor={cores.brancoSuave}>{exibir.progresso(dias, dados.proximoMarco)}</Texto>
          </>
        )}
      </Card>

      {/* Meta pessoal do cadastro (UC02). Modo cego: sem números (RN09) */}
      {dados.metaDias ? (
        <Card titulo="Meta pessoal" icone="flag-outline">
          {dados.metaAlcancada ? (
            <Texto variante="corpoForte" cor={cores.teal}>Meta alcançada! Parabéns pelo caminho.</Texto>
          ) : exibir.mostraMetricas ? (
            <>
              <BarraProgresso fracao={Math.min(1, dias / dados.metaDias)} rotulo={`${dias} de ${dados.metaDias} dias`} />
              <Texto variante="legenda">{`${dias} de ${dados.metaDias} dias · faltam ${dados.metaDias - dias}`}</Texto>
            </>
          ) : (
            <Texto>Sua meta está em andamento. Continue, um dia de cada vez.</Texto>
          )}
        </Card>
      ) : null}

      {exibir.mostraMetricas ? (
        <Card titulo="Marcos">
          <View style={styles.marcos}>
            {dados.marcos.map((m) => <Marco key={m} dias={m} atingido={dias >= m} />)}
          </View>
        </Card>
      ) : null}

      <Card titulo="Medalhas e conquistas">
        {dados.medalhas.map((m) => {
          const obtida = medalhasObtidas.has(m.nome);
          if (!obtida && !exibir.mostraMetricas) return null; // modo cego: só as já obtidas
          return (
            <LinhaMedalha
              key={m.nome}
              nome={`Medalha ${m.nome}`}
              detalhe={exibir.mostraMetricas ? `Medalha · ${m.diasNecessarios} dias` : 'Medalha'}
              cor={COR_MEDALHA[m.nome] ?? cores.teal}
              icone="medal"
              obtida={obtida}
              direita={exibir.mostraMetricas ? `Faltam ${Math.max(0, m.diasNecessarios - dias)} dias` : undefined}
            />
          );
        })}
        {manutencoes.map((c) => (
          <LinhaMedalha key={c.id} nome={c.nome} detalhe="Conquista de manutenção" cor={cores.lima} icone="star" obtida />
        ))}
        {manutencoes.length === 0 && exibir.mostraMetricas ? (
          <LinhaMedalha
            nome="Conquista de manutenção"
            detalhe={`Manutenção · +${dados.intervaloManutencao} dias após ${ultimaMedalha}`}
            cor={cores.inativo}
            icone="star"
            direita={`A partir de ${ultimaMedalha + dados.intervaloManutencao}d`}
            ultima
          />
        ) : null}
        {medalhasObtidas.size === 0 && !exibir.mostraMetricas ? (
          <Texto>A primeira medalha chega com o tempo. Continue!</Texto>
        ) : null}
      </Card>
    </Tela>
  );
}

const styles = StyleSheet.create({
  contagem: { borderRadius: 32 },
  numero: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  rodapeContagem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  marcos: { flexDirection: 'row', gap: 8 },
  marco: {
    flex: 1,
    minHeight: 54,
    borderRadius: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    backgroundColor: cores.lima,
  },
  marcoPendente: { backgroundColor: cores.painel },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 8 },
  divisor: { borderBottomWidth: 1, borderBottomColor: cores.painel },
  bloqueada: { opacity: 0.45 },
  icone: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  obtida: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: cores.lima, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
});
