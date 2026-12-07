// Confirmação de "Sair da conta", usada no Ajustes, no perfil e no cadastro do hábito.
// Fica na View: só mostra o aviso e chama o C-GerenciarConta.
import { Alert } from 'react-native';
import { GerenciarConta } from '../controller/GerenciarConta';

export function confirmarSaida(usuario) {
  Alert.alert(
    'Sair da conta',
    'Seus dados continuam guardados. Para entrar de novo, nesta ou em outra conta, você vai precisar de internet.',
    [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair',
        style: 'destructive',
        onPress: async () => {
          try {
            await GerenciarConta.sairDaConta(usuario); // a navegação volta sozinha para o login
          } catch (erro) {
            Alert.alert('Sair da conta', erro.message);
          }
        },
      },
    ]
  );
}
