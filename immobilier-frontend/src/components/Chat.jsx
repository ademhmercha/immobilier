import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import chatService from '../services/chatService';
import authService from '../services/authService';
import './Chat.css';
import { Send, Image, Mic, X } from 'lucide-react';

const Chat = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const currentUser = authService.getCurrentUser();
  const token = currentUser?.token;

  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [audioFile, setAudioFile] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const messagesEndRef = useRef(null);

  // Scroll
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Load users
  useEffect(() => {
    if (token) {
      chatService.getUsers(token)
        .then(res => setUsers(res.data))
        .catch(console.error);
    }
  }, [token]);

  // Select user from URL
  useEffect(() => {
    const queryParams = new URLSearchParams(location.search);
    const userIdFromUrl = queryParams.get('userId');
    if (userIdFromUrl && users.length > 0) {
      const userToSelect = users.find(user => user._id === userIdFromUrl);
      setSelectedUser(userToSelect || users[0]);
    } else if (!selectedUser && users.length > 0) {
      setSelectedUser(users[0]);
    }
  }, [users, location.search, selectedUser]);

  // Load messages
  useEffect(() => {
    if (selectedUser && token) {
      chatService.getMessages(selectedUser._id, token)
        .then(res => {
          setMessages(res.data);
          scrollToBottom();
        })
        .catch(console.error);
    }
  }, [selectedUser, token]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() && !imageFile && !audioFile) return;

    const formData = new FormData();
    formData.append('receiver', selectedUser._id);
    if (newMessage.trim()) formData.append('text', newMessage);
    if (imageFile) formData.append('image', imageFile);
    if (audioFile) formData.append('audio', audioFile);

    try {
      const res = await chatService.sendMessage(formData, token);
      setMessages(prev => [...prev, res.data]);
      setNewMessage('');
      setImageFile(null);
      setAudioFile(null);
    } catch (err) {
      console.error(t('chat.error_send_message'), err);
    }
  };

  const handleImageChange = (e) => setImageFile(e.target.files[0]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = e => audioChunksRef.current.push(e.data);
      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        setAudioFile(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
    } catch (err) {
      console.error(t('chat.microphone_denied'));
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const cancelAudio = () => {
    setAudioFile(null);
    setIsRecording(false);
    if (mediaRecorderRef.current?.stream) {
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
  };

  const getUserInitials = (user) => {
    const name = user.name || user.email;
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  return (
    <div className="chat-container">
      <div className="user-list">
        <div className="user-list-header">
          <h4 className="user-list-title">{t('chat.messages')}</h4>
          <p className="user-list-subtitle">{users.length} {t('chat.contacts')}</p>
        </div>

        {users.map(user => (
          <div
            key={user._id}
            onClick={() => setSelectedUser(user)}
            className={`user-item ${selectedUser?._id === user._id ? 'selected' : ''}`}
          >
            <div className="user-avatar">{getUserInitials(user)}</div>
            <div className="user-info">
              <p className="user-name">{user.name || user.email}</p>
              <p className="user-status">Online</p>
            </div>
          </div>
        ))}
      </div>

      <div className="chat-section">
        {selectedUser ? (
          <>
            <div className="chat-header">
              <div className="chat-header-info">
                <div className="chat-header-avatar">{getUserInitials(selectedUser)}</div>
                <h3 className="chat-header-name">{selectedUser.name || selectedUser.email}</h3>
              </div>
            </div>

            <div className="messages-container">
              {messages.map(msg => {
                const isMine = msg.sender !== selectedUser._id;
                return (
                  <div key={msg._id} className={`message-row ${isMine ? 'sent' : 'received'}`}>
                    <div className={`message-bubble ${isMine ? 'sent' : 'received'}`}>
                      {msg.text && <p className="message-text">{msg.text}</p>}
                      {msg.imageUrl && (
                        <img src={`http://localhost:5000${msg.imageUrl}`} alt="img" className="message-image" />
                      )}
                      {msg.audioUrl && (
                        <audio controls className="message-audio">
                          <source src={`http://localhost:5000${msg.audioUrl}`} type="audio/webm" />
                          {t('chat.browser_audio_not_supported')}
                        </audio>
                      )}
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSend} className="input-zone">
              <input
                type="text"
                placeholder={t('chat.write_message')}
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                className="text-input"
              />

              <label htmlFor="image-upload" className="file-input-label">
                <Image />
                <input
                  id="image-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="file-input"
                  style={{ display: 'none' }}
                />
              </label>

              {isRecording ? (
                <button type="button" onClick={stopRecording} className="record-btn recording" title={t('chat.stop_recording')}>
                  <Mic />
                </button>
              ) : (
                <button type="button" onClick={startRecording} className="record-btn" title={t('chat.start_recording')}>
                  <Mic />
                </button>
              )}

              {(imageFile || audioFile) && (
                <div className="file-preview">
                  {imageFile && (
                    <span>{imageFile.name} <X onClick={() => setImageFile(null)} /></span>
                  )}
                  {audioFile && (
                    <span>{t('chat.recorded_audio')} <X onClick={cancelAudio} /></span>
                  )}
                </div>
              )}

              <button type="submit" className="send-btn" disabled={!newMessage && !imageFile && !audioFile}>
                <Send />
              </button>
            </form>
          </>
        ) : (
          <div className="empty-chat">
            <div className="empty-chat-icon">💬</div>
            <p className="empty-chat-text">{t('chat.select_user')}</p>
            <p className="empty-chat-subtext">{t('chat.choose_conversation')}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Chat;