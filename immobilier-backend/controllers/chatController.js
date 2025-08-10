const Message = require('../models/Message');
const User = require('../models/User');

class ChatController {
  
  async getUsers(req, res) {
    try {
      const users = await User.find({ _id: { $ne: req.user.id } }).select('name email');
      res.json(users);
    } catch (err) {
      console.error('Erreur lors de la récupération des utilisateurs:', err);
      res.status(500).json({ message: 'Erreur serveur' });
    }
  }


  
  async sendMessage(req, res) {
    try {
      const { receiver, text } = req.body;
      const sender = req.user.id;

      const imageFile = req.files?.image?.[0];
      const audioFile = req.files?.audio?.[0];

      const imageUrl = imageFile ? `/uploads/${imageFile.filename}` : null;
      const audioUrl = audioFile ? `/uploads/${audioFile.filename}` : null;

      const message = new Message({ 
        sender, 
        receiver, 
        text, 
        imageUrl, 
        audioUrl 
      });
      
      await message.save();

      res.status(201).json(message);
    } catch (err) {
      console.error('Erreur lors de l\'envoi du message:', err);
      res.status(500).json({ message: 'Erreur envoi message' });
    }
  }

  async getMessages(req, res) {
    try {
      const currentUserId = req.user.id;
      const otherUserId = req.params.userId;

      const messages = await Message.find({
        $or: [
          { sender: currentUserId, receiver: otherUserId },
          { sender: otherUserId, receiver: currentUserId },
        ]
      }).sort('createdAt');

      res.json(messages);
    } catch (err) {
      console.error('Erreur lors de la récupération des messages:', err);
      res.status(500).json({ message: 'Erreur serveur' });
    }
  }
}

module.exports = new ChatController();