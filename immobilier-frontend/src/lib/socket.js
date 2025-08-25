import { io } from 'socket.io-client';

// Base URL of backend socket server
const SOCKET_URL = 'http://localhost:5000';

let socket;

export function getSocket() {
  if (!socket) {
    socket = io(SOCKET_URL, {
      transports: ['websocket'],
      autoConnect: true,
    });

    socket.on('connect', () => {
      // eslint-disable-next-line no-console
      console.log('🔌 Connecté au serveur temps réel:', socket.id);
    });
    socket.on('disconnect', () => {
      // eslint-disable-next-line no-console
      console.log('🔌 Déconnecté du serveur temps réel');
    });
  }
  return socket;
}

export default getSocket;
