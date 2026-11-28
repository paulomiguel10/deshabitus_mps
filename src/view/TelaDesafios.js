// F-TelaDesafios — UC04: Desafios em grupo (exige internet). Aberta pelo atalho do Início.
// Visual: telas "Desafios" do Figma.
import Tela from './components/Tela';
import Texto from './components/Texto';
import Card from './components/Card';

export default function TelaDesafios() {
  // TODO: implementar conforme o protótipo do Figma e o VCP correspondente (UC04)
  return (
    <Tela titulo="Desafios em grupo" subtitulo="Apoio de outras pessoas na mesma situação.">
      <Card variante="info" titulo="Em construção" icone="construct-outline">
        <Texto>F-TelaDesafios (UC04). Esta parte do app vai precisar de internet.</Texto>
      </Card>
      <Texto variante="legenda" alinhar="center">A entrada em um desafio acontece apenas por convite de um participante.</Texto>
    </Tela>
  );
}
