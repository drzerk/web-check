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
      color: "#B4FF00" 
    },
    { 
      label: "Streams", 
      value: stats?.total_streams || 0, 
      icon: Broadcast, 
      color: "#B4FF00" 
    },
    { 
      label: "Live Jetzt", 
      value: stats?.live_streams || 0, 
      icon: VideoCamera, 
      color: "#B4FF00" 
    },
    { 
      label: "Aufnahmen", 
      value: stats?.total_recordings || 0, 
      icon: FolderSimple, 
      color: "#B4FF00" 
    },
  ];

  return (
    <div className="p-6 lg:p-8 space-y-8" data-testid="dashboard">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black font-['Outfit'] tracking-tight text-[#F0F0E8]">
            Dashboard
          </h1>
          <p className="text-[#C0C0B8] mt-1">
            Willkommen bei deiner Live-Streaming-Plattform
          </p>
        </div>
        <Link to="/manage">
          <Button 
            data-testid="new-stream-btn"
            className="bg-[#B4FF00] text-black font-bold hover:bg-[#B4FF00]/80 transition-all btn-glow"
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
              className="bg-[#1A1A1A] border-[#F0F0E8]/5 hover:border-[#F0F0E8]/10 transition-colors"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    {loading ? (
                      <>
                        <Skeleton className="h-8 w-16 bg-[#F0F0E8]/5" />
                        <Skeleton className="h-4 w-20 mt-2 bg-[#F0F0E8]/5" />
                      </>
                    ) : (
                      <>
                        <p 
                          className="text-3xl font-bold font-['Outfit']"
                          style={{ color: stat.color }}
                        >
                          {stat.value}
                        </p>
                        <p className="text-sm text-[#808078] mt-1">{stat.label}</p>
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
          <span className="text-[#808078] text-sm">
            {liveStreams.length} {liveStreams.length === 1 ? "Stream" : "Streams"} aktiv
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="bg-[#1A1A1A] border-[#F0F0E8]/5">
                <Skeleton className="aspect-video bg-[#F0F0E8]/5" />
                <CardContent className="p-4">
                  <Skeleton className="h-5 w-3/4 bg-[#F0F0E8]/5" />
                  <Skeleton className="h-4 w-1/2 mt-2 bg-[#F0F0E8]/5" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : liveStreams.length === 0 ? (
          <Card className="bg-[#1A1A1A] border-[#F0F0E8]/5">
            <CardContent className="p-12 text-center">
              <div className="w-16 h-16 rounded-2xl bg-[#252525] flex items-center justify-center mx-auto mb-4">
                <VideoCamera weight="duotone" className="w-8 h-8 text-[#808078]" />
              </div>
              <h3 className="text-lg font-semibold mb-2 text-[#F0F0E8]">Keine Live-Streams</h3>
              <p className="text-[#808078] mb-6">
                Es gibt derzeit keine aktiven Streams. Starte einen neuen Stream!
              </p>
              <Link to="/manage">
                <Button className="bg-[#B4FF00] text-black font-bold hover:bg-[#B4FF00]/80 btn-glow">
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
                <Card className="bg-[#1A1A1A] border-[#F0F0E8]/5 hover:border-[#B4FF00]/30 transition-all duration-300 overflow-hidden group">
                  <div className="relative aspect-video bg-[#252525]">
                    {stream.thumbnail_url ? (
                      <img 
                        src={stream.thumbnail_url} 
                        alt={stream.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <VideoCamera weight="duotone" className="w-12 h-12 text-[#808078]" />
                      </div>
                    )}
                    {/* Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                      <Button size="sm" className="bg-[#B4FF00] text-black font-bold">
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
                    <h3 className="font-semibold text-[#F0F0E8] truncate">{stream.title}</h3>
                    <p className="text-sm text-[#C0C0B8] mt-1">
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
        <Card className="bg-gradient-to-br from-[#B4FF00]/10 to-transparent border-[#B4FF00]/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-3 text-[#B4FF00]">
              <Broadcast weight="duotone" className="w-6 h-6" />
              Stream erstellen
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[#C0C0B8] mb-4">
              Erstelle einen neuen Stream und teile ihn mit deinen Zuschauern.
            </p>
            <Link to="/manage">
              <Button variant="outline" className="border-[#B4FF00]/50 text-[#B4FF00] hover:bg-[#B4FF00]/10 hover:text-[#B4FF00]">
                Stream verwalten
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-[#B4FF00]/10 to-transparent border-[#B4FF00]/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-3 text-[#B4FF00]">
              <FolderSimple weight="duotone" className="w-6 h-6" />
              Aufnahmen ansehen
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[#C0C0B8] mb-4">
              Sieh dir deine gespeicherten Stream-Aufnahmen an.
            </p>
            <Link to="/recordings">
              <Button variant="outline" className="border-[#B4FF00]/50 text-[#B4FF00] hover:bg-[#B4FF00]/10 hover:text-[#B4FF00]">
                Zu den Aufnahmen
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
