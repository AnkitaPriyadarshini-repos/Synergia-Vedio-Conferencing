import React, { useEffect, useRef, useState } from 'react';
import io from "socket.io-client";
import { Badge, IconButton, TextField, Button, Dialog, DialogTitle, DialogContent, DialogActions } from '@mui/material';
import VideocamIcon from '@mui/icons-material/Videocam';
import VideocamOffIcon from '@mui/icons-material/VideocamOff';
import CallEndIcon from '@mui/icons-material/CallEnd';
import MicIcon from '@mui/icons-material/Mic';
import MicOffIcon from '@mui/icons-material/MicOff';
import ScreenShareIcon from '@mui/icons-material/ScreenShare';
import StopScreenShareIcon from '@mui/icons-material/StopScreenShare';
import ChatIcon from '@mui/icons-material/Chat';
import PeopleIcon from '@mui/icons-material/People';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import PanToolIcon from '@mui/icons-material/PanTool';
import AutoAwesomeIcon from '@mui/awesome/AutoAwesome';
import SendIcon from '@mui/icons-material/Send';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import server from '../environment';
import { VideoStreamProcessor } from '../utils/aiBackground';
import '../styles/videoMeetCustom.css';

const server_url = server;

const peerConfigConnections = {
  "iceServers": [
    { "urls": "stun:stun.l.google.com:19302" },
    { "urls": "stun:stun1.l.google.com:19302" }
  ]
};

export default function VideoMeetComponent() {
  const socketRef = useRef();
  const socketIdRef = useRef();
  const localVideoref = useRef();
  const videoProcessorRef = useRef(new VideoStreamProcessor());

  const [videoAvailable, setVideoAvailable] = useState(true);
  const [audioAvailable, setAudioAvailable] = useState(true);
  const [video, setVideo] = useState(true);
  const [audio, setAudio] = useState(true);
  const [screen, setScreen] = useState(false);
  const [screenAvailable, setScreenAvailable] = useState(false);
  const [aiBlurEnabled, setAiBlurEnabled] = useState(false);
  const [handRaised, setHandRaised] = useState(false);

  const [askForUsername, setAskForUsername] = useState(true);
  const [username, setUsername] = useState(localStorage.getItem('second_brain_user_name') || '');

  const [activeTab, setActiveTab] = useState('chat'); // 'chat' | 'participants'
  const [showSidebar, setShowSidebar] = useState(false);
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState('');
  const [unreadMessages, setUnreadMessages] = useState(0);

  const [videos, setVideos] = useState([]);
  const [peerStates, setPeerStates] = useState({});
  const videoRef = useRef([]);

  const [callDuration, setCallDuration] = useState(0);
  const [copiedToast, setCopiedToast] = useState(false);
  const [floatingReaction, setFloatingReaction] = useState(null);

  // Call duration timer
  useEffect(() => {
    let timer;
    if (!askForUsername) {
      timer = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [askForUsername]);

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  useEffect(() => {
    getPermissions();
  }, []);

  const getPermissions = async () => {
    try {
      const userMediaStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      if (userMediaStream) {
        window.localStream = userMediaStream;
        if (localVideoref.current) {
          localVideoref.current.srcObject = userMediaStream;
        }
      }
      if (navigator.mediaDevices.getDisplayMedia) {
        setScreenAvailable(true);
      }
    } catch (error) {
      console.log('Permission error:', error);
    }
  };

  const connectToSocketServer = () => {
    socketRef.current = io.connect(server_url, { secure: false });

    socketRef.current.on('signal', gotMessageFromServer);

    socketRef.current.on('connect', () => {
      const roomPath = window.location.pathname || 'default-room';
      socketRef.current.emit('join-call', roomPath, username);
      socketIdRef.current = socketRef.current.id;

      socketRef.current.on('chat-message', addMessage);

      socketRef.current.on('user-left', (id) => {
        setVideos((prev) => prev.filter((v) => v.socketId !== id));
        setPeerStates((prev) => {
          const next = { ...prev };
          delete next[id];
          return next;
        });
      });

      socketRef.current.on('media-state-changed', (peerId, mediaState) => {
        setPeerStates((prev) => ({
          ...prev,
          [peerId]: mediaState
        }));
      });

      socketRef.current.on('peer-hand-raised', (peerId, isRaised) => {
        setPeerStates((prev) => ({
          ...prev,
          [peerId]: {
            ...prev[peerId],
            handRaised: isRaised
          }
        }));
      });

      socketRef.current.on('user-joined', (id, clients, mediaStates) => {
        if (mediaStates) {
          setPeerStates(mediaStates);
        }
        clients.forEach((socketListId) => {
          if (!window.connections) window.connections = {};
          window.connections[socketListId] = new RTCPeerConnection(peerConfigConnections);

          window.connections[socketListId].onicecandidate = function (event) {
            if (event.candidate != null) {
              socketRef.current.emit('signal', socketListId, JSON.stringify({ ice: event.candidate }));
            }
          };

          window.connections[socketListId].onaddstream = (event) => {
            let videoExists = videoRef.current.find((v) => v.socketId === socketListId);
            if (videoExists) {
              setVideos((prevVideos) => {
                const updated = prevVideos.map((v) =>
                  v.socketId === socketListId ? { ...v, stream: event.stream } : v
                );
                videoRef.current = updated;
                return updated;
              });
            } else {
              let newVideo = {
                socketId: socketListId,
                stream: event.stream,
                autoplay: true,
                playsinline: true
              };
              setVideos((prevVideos) => {
                const updated = [...prevVideos, newVideo];
                videoRef.current = updated;
                return updated;
              });
            }
          };

          if (window.localStream) {
            window.connections[socketListId].addStream(window.localStream);
          }
        });

        if (id === socketIdRef.current) {
          for (let id2 in window.connections) {
            if (id2 === socketIdRef.current) continue;
            try {
              window.connections[id2].addStream(window.localStream);
            } catch (e) {}

            window.connections[id2].createOffer().then((description) => {
              window.connections[id2].setLocalDescription(description).then(() => {
                socketRef.current.emit('signal', id2, JSON.stringify({ sdp: window.connections[id2].localDescription }));
              });
            });
          }
        }
      });
    });
  };

  const gotMessageFromServer = (fromId, messageStr) => {
    const signal = JSON.parse(messageStr);
    if (fromId !== socketIdRef.current && window.connections && window.connections[fromId]) {
      if (signal.sdp) {
        window.connections[fromId].setRemoteDescription(new RTCSessionDescription(signal.sdp)).then(() => {
          if (signal.sdp.type === 'offer') {
            window.connections[fromId].createAnswer().then((description) => {
              window.connections[fromId].setLocalDescription(description).then(() => {
                socketRef.current.emit('signal', fromId, JSON.stringify({ sdp: window.connections[fromId].localDescription }));
              });
            });
          }
        });
      }
      if (signal.ice) {
        window.connections[fromId].addIceCandidate(new RTCIceCandidate(signal.ice)).catch((e) => console.log(e));
      }
    }
  };

  const handleVideo = () => {
    if (window.localStream) {
      window.localStream.getVideoTracks().forEach((track) => (track.enabled = !video));
    }
    setVideo(!video);
    if (socketRef.current) {
      socketRef.current.emit('toggle-media', { videoMuted: video });
    }
  };

  const handleAudio = () => {
    if (window.localStream) {
      window.localStream.getAudioTracks().forEach((track) => (track.enabled = !audio));
    }
    setAudio(!audio);
    if (socketRef.current) {
      socketRef.current.emit('toggle-media', { audioMuted: audio });
    }
  };

  const handleScreenShare = () => {
    if (!screen) {
      if (navigator.mediaDevices.getDisplayMedia) {
        navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
          .then((displayStream) => {
            window.localStream = displayStream;
            if (localVideoref.current) {
              localVideoref.current.srcObject = displayStream;
            }
            setScreen(true);
            displayStream.getVideoTracks()[0].onended = () => {
              setScreen(false);
              getPermissions();
            };
          })
          .catch((e) => console.log(e));
      }
    } else {
      setScreen(false);
      getPermissions();
    }
  };

  const toggleAiBlur = () => {
    if (!aiBlurEnabled && localVideoref.current) {
      const processedStream = videoProcessorRef.current.processStream(localVideoref.current, 'blur');
      if (localVideoref.current) {
        localVideoref.current.srcObject = processedStream;
      }
      setAiBlurEnabled(true);
    } else {
      videoProcessorRef.current.stop();
      if (localVideoref.current && window.localStream) {
        localVideoref.current.srcObject = window.localStream;
      }
      setAiBlurEnabled(false);
    }
  };

  const toggleRaiseHand = () => {
    const nextState = !handRaised;
    setHandRaised(nextState);
    if (socketRef.current) {
      socketRef.current.emit('raise-hand', nextState);
    }
  };

  const triggerReaction = (emoji) => {
    setFloatingReaction(emoji);
    setTimeout(() => setFloatingReaction(null), 2500);
  };

  const handleEndCall = () => {
    try {
      if (window.localStream) {
        window.localStream.getTracks().forEach((track) => track.stop());
      }
    } catch (e) {}
    window.location.href = '/home';
  };

  const addMessage = (data, sender, socketIdSender, timestamp) => {
    setMessages((prev) => [
      ...prev,
      { sender: sender || 'Participant', data, timestamp: timestamp || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
    ]);
    if (socketIdSender !== socketIdRef.current) {
      setUnreadMessages((prev) => prev + 1);
    }
  };

  const sendMessage = () => {
    if (!message.trim()) return;
    socketRef.current.emit('chat-message', message, username || 'Guest');
    setMessage('');
  };

  const copyMeetingLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedToast(true);
    setTimeout(() => setCopiedToast(false), 3000);
  };

  const connect = () => {
    if (!username.trim()) {
      setUsername('Guest_' + Math.floor(Math.random() * 1000));
    }
    setAskForUsername(false);
    connectToSocketServer();
  };

  return (
    <div className="synergia-meet-root">
      {askForUsername ? (
        /* FAANG Pre-Call Lobby */
        <div className="lobby-overlay">
          <div className="lobby-card">
            <div className="lobby-header">
              <div className="synergia-brand-logo">
                <span className="brand-dot"></span> Synergia Meet
              </div>
              <p className="lobby-subtitle">Ready to join your WebRTC HD Video Conference?</p>
            </div>

            <div className="lobby-video-preview-wrapper">
              <video ref={localVideoref} autoPlay muted className="lobby-video-elem"></video>
              <div className="lobby-video-controls">
                <IconButton onClick={handleAudio} className={`lobby-btn ${!audio ? 'off' : ''}`}>
                  {audio ? <MicIcon /> : <MicOffIcon />}
                </IconButton>
                <IconButton onClick={handleVideo} className={`lobby-btn ${!video ? 'off' : ''}`}>
                  {video ? <VideocamIcon /> : <VideocamOffIcon />}
                </IconButton>
              </div>
            </div>

            <div className="lobby-form">
              <TextField
                fullWidth
                label="Your Name / Display Name"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                variant="outlined"
                className="lobby-input"
              />
              <Button variant="contained" className="lobby-join-btn" onClick={connect}>
                Join Meeting Now 🚀
              </Button>
            </div>
          </div>
        </div>
      ) : (
        /* Active Conference Studio */
        <div className="conference-studio-container">
          {/* Top Bar Header */}
          <header className="meet-top-bar">
            <div className="meet-bar-left">
              <span className="meet-live-badge">LIVE</span>
              <span className="meet-room-code">
                {window.location.pathname.replace('/', '') || 'synergia-room'}
              </span>
              <button className="copy-link-btn" onClick={copyMeetingLink}>
                {copiedToast ? <CheckCircleIcon style={{ color: '#10b981' }} /> : <ContentCopyIcon />}
                <span>{copiedToast ? 'Link Copied!' : 'Copy Invitation'}</span>
              </button>
            </div>

            <div className="meet-bar-center">
              <span className="timer-badge">⏱ {formatTime(callDuration)}</span>
            </div>

            <div className="meet-bar-right">
              <button className={`side-toggle-btn ${showSidebar && activeTab === 'participants' ? 'active' : ''}`} onClick={() => { setShowSidebar(true); setActiveTab('participants'); }}>
                <PeopleIcon />
                <span>{videos.length + 1}</span>
              </button>
              <button className={`side-toggle-btn ${showSidebar && activeTab === 'chat' ? 'active' : ''}`} onClick={() => { setShowSidebar(true); setActiveTab('chat'); setUnreadMessages(0); }}>
                <Badge badgeContent={unreadMessages} color="warning">
                  <ChatIcon />
                </Badge>
                <span>Chat</span>
              </button>
            </div>
          </header>

          {/* Main Layout Area */}
          <div className="meet-body-layout">
            {/* Grid Container for Video Streams */}
            <div className={`video-grid-canvas participants-count-${videos.length + 1}`}>
              {/* Local Participant Tile */}
              <div className="video-tile local-tile active-speaker">
                <video ref={localVideoref} autoPlay muted className="participant-video"></video>
                <div className="tile-user-info">
                  <span className="user-name-tag">{username} (You)</span>
                  <div className="tile-badges">
                    {!audio && <span className="badge-icon red"><MicOffIcon fontSize="small"/></span>}
                    {handRaised && <span className="badge-icon gold"><PanToolIcon fontSize="small"/></span>}
                  </div>
                </div>
              </div>

              {/* Remote Participants Video Tiles */}
              {videos.map((peerVideo) => {
                const peerInfo = peerStates[peerVideo.socketId] || {};
                return (
                  <div key={peerVideo.socketId} className={`video-tile ${peerInfo.handRaised ? 'hand-raised' : ''}`}>
                    <video
                      ref={(ref) => {
                        if (ref && peerVideo.stream) {
                          ref.srcObject = peerVideo.stream;
                        }
                      }}
                      autoPlay
                      className="participant-video"
                    ></video>
                    <div className="tile-user-info">
                      <span className="user-name-tag">{peerInfo.username || `Peer (${peerVideo.socketId.slice(0, 4)})`}</span>
                      <div className="tile-badges">
                        {peerInfo.audioMuted && <span className="badge-icon red"><MicOffIcon fontSize="small"/></span>}
                        {peerInfo.handRaised && <span className="badge-icon gold"><PanToolIcon fontSize="small"/></span>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Reaction Float Animation */}
            {floatingReaction && (
              <div className="floating-emoji-reaction">
                {floatingReaction}
              </div>
            )}

            {/* Right Drawer Sidebar */}
            {showSidebar && (
              <aside className="meet-sidebar-drawer">
                <div className="sidebar-header">
                  <div className="sidebar-tabs">
                    <button className={`tab-btn ${activeTab === 'chat' ? 'active' : ''}`} onClick={() => setActiveTab('chat')}>
                      Chat
                    </button>
                    <button className={`tab-btn ${activeTab === 'participants' ? 'active' : ''}`} onClick={() => setActiveTab('participants')}>
                      Participants ({videos.length + 1})
                    </button>
                  </div>
                  <button className="close-sidebar-btn" onClick={() => setShowSidebar(false)}>✕</button>
                </div>

                {activeTab === 'chat' ? (
                  <div className="sidebar-chat-panel">
                    <div className="chat-messages-scroll">
                      {messages.length === 0 ? (
                        <div className="empty-chat-state">
                          💬 No messages yet. Say hello to everyone in the room!
                        </div>
                      ) : (
                        messages.map((msg, idx) => (
                          <div key={idx} className={`chat-message-bubble ${msg.sender === username ? 'sent' : 'received'}`}>
                            <div className="chat-meta">
                              <span className="chat-sender">{msg.sender}</span>
                              <span className="chat-time">{msg.timestamp}</span>
                            </div>
                            <div className="chat-text">{msg.data}</div>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="chat-input-row">
                      <input
                        type="text"
                        placeholder="Type message..."
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                      />
                      <button onClick={sendMessage} className="send-btn">
                        <SendIcon fontSize="small"/>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="sidebar-participants-panel">
                    <div className="participant-item">
                      <div className="avatar-circle">
                        {username.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="participant-meta">
                        <span className="p-name">{username} (You)</span>
                        <span className="p-role">Host</span>
                      </div>
                      <div className="p-status">
                        {handRaised && <PanToolIcon style={{ color: '#f59e0b', fontSize: 18 }} />}
                        {!audio ? <MicOffIcon style={{ color: '#ef4444', fontSize: 18 }} /> : <MicIcon style={{ color: '#10b981', fontSize: 18 }} />}
                      </div>
                    </div>

                    {videos.map((peer) => {
                      const peerInfo = peerStates[peer.socketId] || {};
                      const pName = peerInfo.username || `Peer (${peer.socketId.slice(0, 4)})`;
                      return (
                        <div key={peer.socketId} className="participant-item">
                          <div className="avatar-circle">
                            {pName.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="participant-meta">
                            <span className="p-name">{pName}</span>
                            <span className="p-role">Participant</span>
                          </div>
                          <div className="p-status">
                            {peerInfo.handRaised && <PanToolIcon style={{ color: '#f59e0b', fontSize: 18 }} />}
                            {peerInfo.audioMuted ? <MicOffIcon style={{ color: '#ef4444', fontSize: 18 }} /> : <MicIcon style={{ color: '#10b981', fontSize: 18 }} />}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </aside>
            )}
          </div>

          {/* Floating Controls Bar */}
          <footer className="meet-controls-bar">
            <button className={`ctrl-btn ${!audio ? 'danger' : ''}`} onClick={handleAudio} title={audio ? 'Mute Mic' : 'Unmute Mic'}>
              {audio ? <MicIcon /> : <MicOffIcon />}
            </button>

            <button className={`ctrl-btn ${!video ? 'danger' : ''}`} onClick={handleVideo} title={video ? 'Turn Off Camera' : 'Turn On Camera'}>
              {video ? <VideocamIcon /> : <VideocamOffIcon />}
            </button>

            <button className={`ctrl-btn ${screen ? 'active' : ''}`} onClick={handleScreenShare} title="Share Screen">
              {screen ? <StopScreenShareIcon /> : <ScreenShareIcon />}
            </button>

            <button className={`ctrl-btn ${aiBlurEnabled ? 'active' : ''}`} onClick={toggleAiBlur} title="AI Background Blur">
              <AutoAwesomeIcon />
            </button>

            <button className={`ctrl-btn ${handRaised ? 'warning' : ''}`} onClick={toggleRaiseHand} title="Raise Hand">
              <PanToolIcon />
            </button>

            <div className="reaction-popover">
              {['👏', '❤️', '🚀', '👍', '🎉'].map((emoji) => (
                <button key={emoji} onClick={() => triggerReaction(emoji)} className="emoji-btn">
                  {emoji}
                </button>
              ))}
            </div>

            <button className="ctrl-btn hangup-btn" onClick={handleEndCall} title="End Call">
              <CallEndIcon />
            </button>
          </footer>
        </div>
      )}
    </div>
  );
}