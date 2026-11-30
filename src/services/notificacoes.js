// Notificações locais (ADR-004): agendadas no próprio aparelho, sem servidor de envio.
// Funcionam sem internet (RNF010) e no Expo Go (só as notificações remotas/push saíram do Expo Go).
import { Linking, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

const CANAL = 'motivacao';
let canalCriado = false;
let canalTentado = false; // tenta (e avisa) uma vez só

// Como mostrar a notificação se o app estiver aberto
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

// Canal próprio no Android. Se o aparelho (ou o Expo Go) recusar, as notificações usam o canal
// padrão do Expo: o canal é só um "nome" nas configurações do celular, não muda o que aparece.
// Só passa opções simples: valor vazio aqui derruba a função nativa (NullPointerException).
async function prepararCanal() {
  if (Platform.OS !== 'android' || canalTentado) return;
  canalTentado = true;
  try {
    // eslint-disable-next-line import/namespace
    const importancia = Notifications.AndroidImportance?.DEFAULT ?? 5;
    await Notifications.setNotificationChannelAsync(CANAL, { name: 'Mensagens motivacionais', importance: importancia });
    canalCriado = true;
  } catch {
    // Acontece no Expo Go: as notificações continuam funcionando pelo canal padrão
    console.log('[notificações] usando o canal padrão do Expo Go');
  }
}

// RN025: só com a autorização do usuário. Retorna true se ficou autorizado.
export async function pedirPermissao() {
  await prepararCanal();
  const atual = await Notifications.getPermissionsAsync();
  if (atual.granted) return true;
  if (!atual.canAskAgain) return false;
  const resposta = await Notifications.requestPermissionsAsync();
  return resposta.granted;
}

export async function possuiPermissao() {
  return (await Notifications.getPermissionsAsync()).granted;
}

// Agenda uma notificação semanal (dia 1 = domingo ... 7 = sábado) que se repete sozinha
export async function agendarSemanal(titulo, texto, diaSemana, hora, minuto) {
  return Notifications.scheduleNotificationAsync({
    content: { title: titulo, body: texto },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
      weekday: diaSemana,
      hour: hora,
      minute: minuto,
      ...(canalCriado ? { channelId: CANAL } : {}),
    },
  });
}

// Mostra agora (usada pela F-Notificacao)
export async function mostrarAgora(titulo, texto) {
  await prepararCanal();
  return Notifications.scheduleNotificationAsync({ content: { title: titulo, body: texto }, trigger: null });
}

export function cancelarTodas() {
  return Notifications.cancelAllScheduledNotificationsAsync();
}

export function abrirConfiguracoesDoCelular() {
  return Linking.openSettings();
}
