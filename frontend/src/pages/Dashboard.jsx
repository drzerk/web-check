import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { 
  Broadcast, 
  Users, 
  VideoCamera, 
  FolderSimple,
  Play,
  Eye
} from "@phosphor-icons/react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [liveStreams, setLiveStreams] = useState([]);
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchLiveStreams, 10000);
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      const [statsRes, liveRes, channelsRes] = await Promise.all([
        axios.get(`${API}/stats`),
        axios.get(`${API}/streams/live`),
        axios.get(`${API}/channels`)
      ]);
      setStats(statsRes.data);
      setLiveStreams(liveRes.data);
      setChannels(channelsRes.data);
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchLiveStreams = async () => {
    try {
      const response = await axios.get(`${API}/streams/live`);
      setLiveStreams(response.data);
    } catch (error) {
      console.error("Failed to fetch live streams:", error);
    }
  };

  const getChannelName = (channelId) => {
    const channel = channels.find(c => c.id === channelId);
    return channel?.name || "Unbekannt";
  };

  const statCards = [
    { 
      label: "Kanäle", 
      value: stats?.total_channels || 0, 
      icon: Users, 
      color: "#00E5FF" 
    },
    { 
      label: "Streams", 
      value: stats?.total_streams || 0, 
      icon: Broadcast, 
      color: "#FF007F" 
    },
    { 
      label: "Live Jetzt", 
      value: stats?.live_streams || 0, 
      icon: VideoCamera, 
      color: "#39FF14" 
    },
    { 
      label: "Aufnahmen", 
      value: stats?.total_recordings || 0, 
      icon: FolderSimple, 
      color: "#FFD600" 
    },
  ];

  return (
    <div className="p-6 lg:p-8 space-y-8" data-testid="dashboard">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black font-['Outfit'] tracking-tight">
            Dashboard
          </h1>
          <p className="text-[#A1A1AA] mt-1">
            Willkommen bei deiner Live-Streaming-Plattform
          </p>
        </div>
        <Link to="/manage">
          <Button 
            data-testid="new-stream-btn"
            className="bg-[#00E5FF] text-black font-bold hover:bg-[#00E5FF]/80 transition-all btn-glow"
          >
            <Broadcast weight="duotone" className="w-5 h-5 mr-2" />
            Neuer Stream
          </Button>
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <Card 
              key={stat.label}
              data-testid={`stat-${stat.label.toLowerCase().replace(/\s+/g, '-')}`}
              className="bg-[#0F0F13] border-white/5 hover:border-white/10 transition-colors"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    {loading ? (
                      <>
                        <Skeleton className="h-8 w-16 bg-white/5" />
                        <Skeleton className="h-4 w-20 mt-2 bg-white/5" />
                      </>
                    ) : (
                      <>
                        <p 
                          className="text-3xl font-bold font-['Outfit']"
                          style={{ color: stat.color }}
                        >
                          {stat.value}
                        </p>
                        <p className="text-sm text-[#71717A] mt-1">{stat.label}</p>
                      </>
                    )}
                  </div>
                  <div 
                    className="w-12 h-12 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: `${stat.color}15` }}
                  >
                    <Icon weight="duotone" className="w-6 h-6" style={{ color: stat.color }} />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Live Streams Section */}
      <div>
        <div className="flex items-center gap-3 mb-6">
          <div className="live-badge">
            <span className="dot" />
            LIVE JETZT
          </div>
          <span className="text-[#71717A] text-sm">
            {liveStreams.length} {liveStreams.length === 1 ? "Stream" : "Streams"} aktiv
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="bg-[#0F0F13] border-white/5">
                <Skeleton className="aspect-video bg-white/5" />
                <CardContent className="p-4">
                  <Skeleton className="h-5 w-3/4 bg-white/5" />
                  <Skeleton className="h-4 w-1/2 mt-2 bg-white/5" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : liveStreams.length === 0 ? (
          <Card className="bg-[#0F0F13] border-white/5">
            <CardContent className="p-12 text-center">
              <div className="w-16 h-16 rounded-2xl bg-[#18181C] flex items-center justify-center mx-auto mb-4">
                <VideoCamera weight="duotone" className="w-8 h-8 text-[#71717A]" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Keine Live-Streams</h3>
              <p className="text-[#71717A] mb-6">
                Es gibt derzeit keine aktiven Streams. Starte einen neuen Stream!
              </p>
              <Link to="/manage">
                <Button className="bg-[#FF007F] text-white font-bold hover:bg-[#FF007F]/80 btn-glow-pink">
                  <Play weight="fill" className="w-4 h-4 mr-2" />
                  Stream starten
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {liveStreams.map((stream, index) => (
              <Link 
                key={stream.id} 
                to={`/stream/${stream.id}`}
                data-testid={`live-stream-${stream.id}`}
                className="block animate-slideIn"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <Card className="bg-[#0F0F13] border-white/5 hover:border-[#FF007F]/30 transition-all duration-300 overflow-hidden group">
                  <div className="relative aspect-video bg-[#18181C]">
                    {stream.thumbnail_url ? (
                      <img 
                        src={stream.thumbnail_url} 
                        alt={stream.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <VideoCamera weight="duotone" className="w-12 h-12 text-[#71717A]" />
                      </div>
                    )}
                    {/* Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                      <Button size="sm" className="bg-[#FF007F] text-white font-bold">
                        <Play weight="fill" className="w-4 h-4 mr-1" />
                        Ansehen
                      </Button>
                    </div>
                    {/* Live Badge */}
                    <div className="absolute top-3 left-3 live-badge">
                      <span className="dot" />
                      LIVE
                    </div>
                    {/* Viewer Count */}
                    <div className="absolute top-3 right-3 viewer-count bg-black/50 backdrop-blur-sm px-2 py-1 rounded-md">
                      <Eye weight="bold" className="w-4 h-4" />
                      <span>{stream.viewer_count}</span>
                    </div>
                  </div>
                  <CardContent className="p-4">
                    <h3 className="font-semibold text-white truncate">{stream.title}</h3>
                    <p className="text-sm text-[#A1A1AA] mt-1">
                      {getChannelName(stream.channel_id)}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-gradient-to-br from-[#00E5FF]/10 to-transparent border-[#00E5FF]/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-3 text-[#00E5FF]">
              <Broadcast weight="duotone" className="w-6 h-6" />
              Stream erstellen
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[#A1A1AA] mb-4">
              Erstelle einen neuen Stream und teile ihn mit deinen Zuschauern.
            </p>
            <Link to="/manage">
              <Button variant="outline" className="border-[#00E5FF]/50 text-[#00E5FF] hover:bg-[#00E5FF]/10 hover:text-[#00E5FF]">
                Stream verwalten
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-[#FF007F]/10 to-transparent border-[#FF007F]/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-3 text-[#FF007F]">
              <FolderSimple weight="duotone" className="w-6 h-6" />
              Aufnahmen ansehen
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[#A1A1AA] mb-4">
              Sieh dir deine gespeicherten Stream-Aufnahmen an.
            </p>
            <Link to="/recordings">
              <Button variant="outline" className="border-[#FF007F]/50 text-[#FF007F] hover:bg-[#FF007F]/10 hover:text-[#FF007F]">
                Zu den Aufnahmen
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
