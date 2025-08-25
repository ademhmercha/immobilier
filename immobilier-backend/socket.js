const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('./models/User');

let io;

function initSocket(server) {
  io = new Server(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    },
  });

  io.on('connection', (socket) => {
    console.log('🟢 Client connecté au Socket.IO:', socket.id);
    
    // Stocker les informations de l'utilisateur pour la déconnexion
    let userInfo = null;
    
    // Écouter l'authentification du socket
    socket.on('authenticate', async (token) => {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.userId);
        
        if (user) {
          userInfo = {
            id: user._id,
            email: user.email,
            role: user.role
          };
          
          // Associer l'ID de socket à l'utilisateur pour référence ultérieure
          socket.userId = user._id;
          
          console.log(`🔑 Socket authentifié pour l'utilisateur: ${user.email}`);
        }
      } catch (error) {
        console.error('Erreur d\'authentification du socket:', error);
      }
    });

    // Gérer la déconnexion
    socket.on('disconnect', async () => {
      console.log('🔴 Client déconnecté du Socket.IO:', socket.id);
      
      // Journaliser la déconnexion si l'utilisateur était authentifié
      if (userInfo) {
        const { logActivity } = require('./utils/logger');
        
        try {
          await logActivity({
            userId: userInfo.id,
            action: 'LOGOUT',
            details: {
              email: userInfo.email,
              role: userInfo.role,
              socketId: socket.id,
              reason: 'Déconnexion du socket'
            }
          });
          
          console.log(`📝 Journalisation de la déconnexion pour l'utilisateur: ${userInfo.email}`);
        } catch (error) {
          console.error('Erreur lors de la journalisation de la déconnexion:', error);
        }
      }
    });
  });

  return io;
}

function getIO() {
  if (!io) {
    throw new Error('Socket.io non initialisé. Appelez initSocket(server) d\'abord.');
  }
  return io;
}

module.exports = { initSocket, getIO };
