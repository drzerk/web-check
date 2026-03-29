import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { 
  Eye, 
  PaperPlaneTilt, 
  ArrowLeft,
  ShareNetwork,
  Heart,
  DotsThree,
  User
} from "@phosphor-icons/react";
import axios from "axios";
import ReactPlayer from "react-player";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;
const WS_URL = BACKEND_URL.replace('https://', 'wss://').replace('http://', 'ws://');

export default function StreamView() {
  const { streamId } = useParams();
  const [stream, setStream] = useState(null);
  const [channel, setChannel] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [viewerCount, setViewerCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [username, setUsername] = useState(() => {
    return localStorage.getItem("stream_username") || `User${Math.floor(Math.random() * 10000)}`;
  });
  
  const wsRef = useRef(null);
  const messagesEndRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    localStorage.setItem("stream_username", username);
  }, [username]);

  const connectWebSocket = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const ws = new WebSocket(`${WS_URL}/ws/stream/${streamId}`);
    
    ws.onopen = () => {
      console.log("WebSocket connected");
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      if (data.type === "chat_message") {
        setMessages(prev => [...prev, data.data]);
      } else if (data.type === "viewer_count") {
        setViewerCount(data.count);
      }
    };

    ws.onclose = () => {
      console.log("WebSocket disconnected");
      // Reconnect after 3 seconds
      reconnectTimeoutRef.current = setTimeout(connectWebSocket, 3000);
    };

    ws.onerror = (error) => {
      console.error("WebSocket error:", error);
    };

    wsRef.current = ws;
  }, [streamId]);

  useEffect(() => {
    fetchStreamData();
    connectWebSocket();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, [streamId, connectWebSocket]);

  const fetchStreamData = async () => {
    try {
      const [streamRes, messagesRes] = await Promise.all([
        axios.get(`${API}/streams/${streamId}`),
        axios.get(`${API}/chat/${streamId}`)
      ]);
      
      setStream(streamRes.data);
      setMessages(messagesRes.data);
      setViewerCount(streamRes.data.viewer_count);

      if (streamRes.data.channel_id) {
        const channelRes = await axios.get(`${API}/channels/${streamRes.data.channel_id}`);
        setChannel(channelRes.data);
      }
    } catch (error) {
      console.error("Failed to fetch stream:", error);
      toast.error("Stream konnte nicht geladen werden");
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !wsRef.current) return;

    const messageData = {
      type: "chat",
      username: username,
      message: newMessage.trim(),
      avatar_url: ""
    };

    wsRef.current.send(JSON.stringify(messageData));
    setNewMessage("");
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success("Link kopiert!");
  };

  if (loading) {
    return (
      <div className="flex flex-col lg:flex-row h-screen" data-testid="stream-view-loading">
        <div className="flex-1 p-6">
          <Skeleton className="aspect-video w-full bg-#F0F0E8/5 rounded-2xl" />
          <div className="mt-6 space-y-4">
            <Skeleton className="h-8 w-3/4 bg-#F0F0E8/5" />
            <Skeleton className="h-4 w-1/2 bg-#F0F0E8/5" />
          </div>
        </div>
        <div className="w-full lg:w-[350px] border-l border-#F0F0E8/5">
          <Skeleton className="h-full bg-#F0F0E8/5" />
        </div>
      </div>
    );
  }

  if (!stream) {
    return (
      <div className="flex items-center justify-center h-screen" data-testid="stream-not-found">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Stream nicht gefunden</h2>
          <Link to="/">
            <Button>Zurück zum Dashboard</Button>
          </Link>
        </div>
      </div>
    );
  }

  // Demo video URL for testing
  const videoUrl = stream.stream_url || "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4";

  return (
    <div className="flex flex-col lg:flex-row min-h-screen" data-testid="stream-view">
      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Video Player */}
        <div className="p-4 lg:p-6">
          {/* Back Button */}
          <Link to="/" className="inline-flex items-center gap-2 text-[#C0C0B8] hover:text-[#F0F0E8] mb-4 transition-colors">
            <ArrowLeft weight="bold" className="w-4 h-4" />
            <span className="text-sm">Zurück</span>
          </Link>

          {/* Player Container */}
          <div className="stream-player-container" data-testid="video-player">
            <div className="relative aspect-video bg-black">
              <ReactPlayer
                url={videoUrl}
                width="100%"
                height="100%"
                playing={stream.is_live}
                controls
                config={{
                  file: {
                    attributes: {
                      controlsList: "nodownload"
                    }
                  }
                }}
              />
              
              {/* Overlay - Live Badge & Viewer Count */}
              {stream.is_live && (
                <div className="absolute top-4 left-4 right-4 flex items-center justify-between pointer-events-none">
                  <div className="live-badge">
                    <span className="dot" />
                    LIVE
                  </div>
                  <div className="viewer-count bg-black/60 backdrop-blur-sm px-3 py-1.5 rounded-lg">
                    <Eye weight="bold" className="w-4 h-4" />
                    <span className="font-medium">{viewerCount}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Stream Info */}
          <div className="mt-6">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div className="flex items-start gap-4">
                <Avatar className="w-12 h-12 border-2 border-[#B4FF00]/30">
                  <AvatarImage src={channel?.avatar_url} />
                  <AvatarFallback className="bg-[#252525] text-[#B4FF00]">
                    <User weight="duotone" className="w-6 h-6" />
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h1 className="text-xl lg:text-2xl font-bold font-['Outfit']" data-testid="stream-title">
                    {stream.title}
                  </h1>
                  <p className="text-[#C0C0B8] mt-1" data-testid="channel-name">
                    {channel?.name || "Unbekannter Kanal"}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <Button 
                  variant="outline" 
                  size="sm"
                  className="border-#F0F0E8/10 hover:bg-#F0F0E8/5 hover:text-[#F0F0E8]"
                  onClick={handleShare}
                  data-testid="share-btn"
                >
                  <ShareNetwork weight="duotone" className="w-4 h-4 mr-2" />
                  Teilen
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  className="border-#F0F0E8/10 hover:bg-[#B4FF00]/10 hover:text-[#B4FF00] hover:border-[#B4FF00]/30"
                  data-testid="like-btn"
                >
                  <Heart weight="duotone" className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {stream.description && (
              <p className="mt-4 text-[#C0C0B8] leading-relaxed" data-testid="stream-description">
                {stream.description}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Chat Panel */}
      <div className="w-full lg:w-[350px] bg-[#1A1A1A] border-t lg:border-t-0 lg:border-l border-#F0F0E8/5 flex flex-col h-[400px] lg:h-auto relative z-10">
        {/* Chat Header */}
        <div className="p-4 border-b border-#F0F0E8/5 flex items-center justify-between">
          <h3 className="font-semibold font-['Outfit']">Live Chat</h3>
          <div className="flex items-center gap-2 text-sm text-[#C0C0B8]">
            <div className="w-2 h-2 bg-[#B4FF00] rounded-full" />
            {viewerCount} Zuschauer
          </div>
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 p-4" data-testid="chat-messages">
          <div className="space-y-3">
            {messages.length === 0 ? (
              <p className="text-center text-[#808078] text-sm py-8">
                Sei der Erste, der eine Nachricht schreibt!
              </p>
            ) : (
              messages.map((msg, index) => (
                <div 
                  key={msg.id || index} 
                  className="chat-message"
                  data-testid={`chat-message-${index}`}
                >
                  <div className="flex items-center gap-2">
                    <span className="chat-username">{msg.username}</span>
                    <span className="text-[#808078] text-xs">
                      {new Date(msg.timestamp).toLocaleTimeString('de-DE', { 
                        hour: '2-digit', 
                        minute: '2-digit' 
                      })}
                    </span>
                  </div>
                  <p className="chat-text">{msg.message}</p>
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {/* Chat Input */}
        <form onSubmit={sendMessage} className="chat-input-container relative z-20">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs text-[#808078]">Als:</span>
            <Input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="h-7 text-xs bg-[#080808] border-#F0F0E8/10 w-32"
              placeholder="Dein Name"
              data-testid="username-input"
            />
          </div>
          <div className="flex gap-2">
            <Input
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Nachricht senden..."
              className="flex-1 bg-[#080808] border-#F0F0E8/10"
              data-testid="chat-input"
            />
            <Button 
              type="submit" 
              size="icon"
              className="bg-[#B4FF00] text-black hover:bg-[#B4FF00]/80"
              disabled={!newMessage.trim()}
              data-testid="send-message-btn"
            >
              <PaperPlaneTilt weight="fill" className="w-4 h-4" />
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
