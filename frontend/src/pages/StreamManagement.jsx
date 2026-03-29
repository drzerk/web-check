import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Broadcast, 
  Plus, 
  Trash, 
  Pencil,
  Play,
  Stop,
  Copy,
  Eye,
  Monitor
} from "@phosphor-icons/react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function StreamManagement() {
  const navigate = useNavigate();
  const [channels, setChannels] = useState([]);
  const [streams, setStreams] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Channel form
  const [channelDialogOpen, setChannelDialogOpen] = useState(false);
  const [channelForm, setChannelForm] = useState({
    name: "",
    description: "",
    avatar_url: ""
  });
  
  // Stream form
  const [streamDialogOpen, setStreamDialogOpen] = useState(false);
  const [streamForm, setStreamForm] = useState({
    title: "",
    description: "",
    channel_id: "",
    thumbnail_url: "",
    stream_url: ""
  });
  const [editingStream, setEditingStream] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [channelsRes, streamsRes] = await Promise.all([
        axios.get(`${API}/channels`),
        axios.get(`${API}/streams`)
      ]);
      setChannels(channelsRes.data);
      setStreams(streamsRes.data);
    } catch (error) {
      console.error("Failed to fetch data:", error);
      toast.error("Daten konnten nicht geladen werden");
    } finally {
      setLoading(false);
    }
  };

  // Channel functions
  const createChannel = async () => {
    if (!channelForm.name.trim()) {
      toast.error("Bitte gib einen Kanalnamen ein");
      return;
    }
    try {
      await axios.post(`${API}/channels`, channelForm);
      toast.success("Kanal erstellt!");
      setChannelDialogOpen(false);
      setChannelForm({ name: "", description: "", avatar_url: "" });
      fetchData();
    } catch (error) {
      console.error("Failed to create channel:", error);
      toast.error("Kanal konnte nicht erstellt werden");
    }
  };

  const deleteChannel = async (channelId) => {
    try {
      await axios.delete(`${API}/channels/${channelId}`);
      toast.success("Kanal gelöscht!");
      fetchData();
    } catch (error) {
      console.error("Failed to delete channel:", error);
      toast.error("Kanal konnte nicht gelöscht werden");
    }
  };

  // Stream functions
  const createOrUpdateStream = async () => {
    if (!streamForm.title.trim() || !streamForm.channel_id) {
      toast.error("Bitte fülle alle Pflichtfelder aus");
      return;
    }
    try {
      if (editingStream) {
        await axios.put(`${API}/streams/${editingStream.id}`, {
          title: streamForm.title,
          description: streamForm.description,
          thumbnail_url: streamForm.thumbnail_url,
          stream_url: streamForm.stream_url
        });
        toast.success("Stream aktualisiert!");
      } else {
        await axios.post(`${API}/streams`, streamForm);
        toast.success("Stream erstellt!");
      }
      setStreamDialogOpen(false);
      setStreamForm({ title: "", description: "", channel_id: "", thumbnail_url: "", stream_url: "" });
      setEditingStream(null);
      fetchData();
    } catch (error) {
      console.error("Failed to save stream:", error);
      toast.error("Stream konnte nicht gespeichert werden");
    }
  };

  const deleteStream = async (streamId) => {
    try {
      await axios.delete(`${API}/streams/${streamId}`);
      toast.success("Stream gelöscht!");
      fetchData();
    } catch (error) {
      console.error("Failed to delete stream:", error);
      toast.error("Stream konnte nicht gelöscht werden");
    }
  };

  const toggleLive = async (stream) => {
    try {
      if (stream.is_live) {
        await axios.post(`${API}/streams/${stream.id}/go-offline`);
        toast.success("Stream beendet!");
      } else {
        await axios.post(`${API}/streams/${stream.id}/go-live`);
        toast.success("Stream ist jetzt LIVE!");
      }
      fetchData();
    } catch (error) {
      console.error("Failed to toggle live status:", error);
      toast.error("Status konnte nicht geändert werden");
    }
  };

  const openEditDialog = (stream) => {
    setEditingStream(stream);
    setStreamForm({
      title: stream.title,
      description: stream.description || "",
      channel_id: stream.channel_id,
      thumbnail_url: stream.thumbnail_url || "",
      stream_url: stream.stream_url || ""
    });
    setStreamDialogOpen(true);
  };

  const copyStreamKey = (key) => {
    navigator.clipboard.writeText(key);
    toast.success("Stream-Key kopiert!");
  };

  const getChannelName = (channelId) => {
    const channel = channels.find(c => c.id === channelId);
    return channel?.name || "Unbekannt";
  };

  return (
    <div className="p-6 lg:p-8 space-y-8" data-testid="stream-management">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black font-['Outfit'] tracking-tight">
            Stream Management
          </h1>
          <p className="text-[#C0C0B8] mt-1">
            Verwalte deine Kanäle und Streams
          </p>
        </div>
      </div>

      <Tabs defaultValue="streams" className="space-y-6">
        <TabsList className="bg-[#1A1A1A] border border-#F0F0E8/5">
          <TabsTrigger 
            value="streams" 
            className="data-[state=active]:bg-[#B4FF00]/10 data-[state=active]:text-[#B4FF00]"
            data-testid="tab-streams"
          >
            <Broadcast weight="duotone" className="w-4 h-4 mr-2" />
            Streams
          </TabsTrigger>
          <TabsTrigger 
            value="channels" 
            className="data-[state=active]:bg-[#B4FF00]/10 data-[state=active]:text-[#B4FF00]"
            data-testid="tab-channels"
          >
            <Monitor weight="duotone" className="w-4 h-4 mr-2" />
            Kanäle
          </TabsTrigger>
        </TabsList>

        {/* Streams Tab */}
        <TabsContent value="streams" className="space-y-6">
          <div className="flex justify-end">
            <Dialog open={streamDialogOpen} onOpenChange={(open) => {
              setStreamDialogOpen(open);
              if (!open) {
                setEditingStream(null);
                setStreamForm({ title: "", description: "", channel_id: "", thumbnail_url: "", stream_url: "" });
              }
            }}>
              <DialogTrigger asChild>
                <Button 
                  className="bg-[#B4FF00] text-black font-bold hover:bg-[#B4FF00]/80 btn-glow"
                  data-testid="create-stream-btn"
                >
                  <Plus weight="bold" className="w-4 h-4 mr-2" />
                  Neuer Stream
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-[#1A1A1A] border-#F0F0E8/10">
                <DialogHeader>
                  <DialogTitle className="font-['Outfit']">
                    {editingStream ? "Stream bearbeiten" : "Neuen Stream erstellen"}
                  </DialogTitle>
                  <DialogDescription>
                    {editingStream ? "Aktualisiere die Stream-Details" : "Erstelle einen neuen Stream für deinen Kanal"}
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label>Titel *</Label>
                    <Input
                      value={streamForm.title}
                      onChange={(e) => setStreamForm({...streamForm, title: e.target.value})}
                      placeholder="Stream-Titel"
                      data-testid="stream-title-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Kanal *</Label>
                    <Select
                      value={streamForm.channel_id}
                      onValueChange={(value) => setStreamForm({...streamForm, channel_id: value})}
                      disabled={!!editingStream}
                    >
                      <SelectTrigger data-testid="stream-channel-select">
                        <SelectValue placeholder="Kanal auswählen" />
                      </SelectTrigger>
                      <SelectContent className="bg-[#252525] border-#F0F0E8/10">
                        {channels.map(channel => (
                          <SelectItem key={channel.id} value={channel.id}>
                            {channel.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Beschreibung</Label>
                    <Textarea
                      value={streamForm.description}
                      onChange={(e) => setStreamForm({...streamForm, description: e.target.value})}
                      placeholder="Stream-Beschreibung"
                      data-testid="stream-description-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Stream URL (RTMP/HLS)</Label>
                    <Input
                      value={streamForm.stream_url}
                      onChange={(e) => setStreamForm({...streamForm, stream_url: e.target.value})}
                      placeholder="rtmp://... oder https://..."
                      data-testid="stream-url-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Thumbnail URL</Label>
                    <Input
                      value={streamForm.thumbnail_url}
                      onChange={(e) => setStreamForm({...streamForm, thumbnail_url: e.target.value})}
                      placeholder="https://..."
                      data-testid="stream-thumbnail-input"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button 
                    variant="outline" 
                    onClick={() => setStreamDialogOpen(false)}
                    className="border-#F0F0E8/10"
                  >
                    Abbrechen
                  </Button>
                  <Button 
                    onClick={createOrUpdateStream}
                    className="bg-[#B4FF00] text-black font-bold hover:bg-[#B4FF00]/80"
                    data-testid="save-stream-btn"
                  >
                    {editingStream ? "Speichern" : "Erstellen"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          {channels.length === 0 ? (
            <Card className="bg-[#1A1A1A] border-#F0F0E8/5">
              <CardContent className="p-12 text-center">
                <div className="w-16 h-16 rounded-2xl bg-[#252525] flex items-center justify-center mx-auto mb-4">
                  <Monitor weight="duotone" className="w-8 h-8 text-[#808078]" />
                </div>
                <h3 className="text-lg font-semibold mb-2">Kein Kanal vorhanden</h3>
                <p className="text-[#808078] mb-4">
                  Erstelle zuerst einen Kanal, um Streams hinzuzufügen.
                </p>
              </CardContent>
            </Card>
          ) : streams.length === 0 ? (
            <Card className="bg-[#1A1A1A] border-#F0F0E8/5">
              <CardContent className="p-12 text-center">
                <div className="w-16 h-16 rounded-2xl bg-[#252525] flex items-center justify-center mx-auto mb-4">
                  <Broadcast weight="duotone" className="w-8 h-8 text-[#808078]" />
                </div>
                <h3 className="text-lg font-semibold mb-2">Keine Streams</h3>
                <p className="text-[#808078]">
                  Erstelle deinen ersten Stream!
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {streams.map((stream) => (
                <Card 
                  key={stream.id} 
                  className={`bg-[#1A1A1A] border-#F0F0E8/5 ${stream.is_live ? 'border-[#B4FF00]/30' : ''}`}
                  data-testid={`stream-card-${stream.id}`}
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <CardTitle className="font-['Outfit'] truncate">{stream.title}</CardTitle>
                          {stream.is_live && (
                            <div className="live-badge">
                              <span className="dot" />
                              LIVE
                            </div>
                          )}
                        </div>
                        <p className="text-sm text-[#C0C0B8] mt-1">
                          {getChannelName(stream.channel_id)}
                        </p>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {stream.description && (
                      <p className="text-sm text-[#808078] line-clamp-2">{stream.description}</p>
                    )}
                    
                    {/* Stream Key */}
                    {stream.stream_key && (
                      <div className="bg-[#080808] rounded-lg p-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-xs text-[#808078] mb-1">Stream Key</p>
                            <p className="font-mono text-sm">{stream.stream_key}</p>
                          </div>
                          <Button 
                            variant="ghost" 
                            size="icon"
                            onClick={() => copyStreamKey(stream.stream_key)}
                            data-testid={`copy-key-${stream.id}`}
                          >
                            <Copy weight="duotone" className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex items-center gap-2 pt-2">
                      <Button
                        onClick={() => toggleLive(stream)}
                        className={stream.is_live 
                          ? "bg-[#B4FF00] text-[#F0F0E8] hover:bg-[#B4FF00]/80" 
                          : "bg-[#B4FF00] text-black hover:bg-[#B4FF00]/80"
                        }
                        data-testid={`toggle-live-${stream.id}`}
                      >
                        {stream.is_live ? (
                          <>
                            <Stop weight="fill" className="w-4 h-4 mr-2" />
                            Beenden
                          </>
                        ) : (
                          <>
                            <Play weight="fill" className="w-4 h-4 mr-2" />
                            Live gehen
                          </>
                        )}
                      </Button>
                      
                      {stream.is_live && (
                        <Button
                          variant="outline"
                          onClick={() => navigate(`/stream/${stream.id}`)}
                          className="border-#F0F0E8/10"
                          data-testid={`view-stream-${stream.id}`}
                        >
                          <Eye weight="duotone" className="w-4 h-4 mr-2" />
                          Ansehen
                        </Button>
                      )}
                      
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEditDialog(stream)}
                        data-testid={`edit-stream-${stream.id}`}
                      >
                        <Pencil weight="duotone" className="w-4 h-4" />
                      </Button>
                      
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-red-500 hover:text-red-400 hover:bg-red-500/10"
                            data-testid={`delete-stream-${stream.id}`}
                          >
                            <Trash weight="duotone" className="w-4 h-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent className="bg-[#1A1A1A] border-#F0F0E8/10">
                          <AlertDialogHeader>
                            <AlertDialogTitle>Stream löschen?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Diese Aktion kann nicht rückgängig gemacht werden.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel className="border-#F0F0E8/10">Abbrechen</AlertDialogCancel>
                            <AlertDialogAction 
                              onClick={() => deleteStream(stream.id)}
                              className="bg-red-500 hover:bg-red-600"
                            >
                              Löschen
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Channels Tab */}
        <TabsContent value="channels" className="space-y-6">
          <div className="flex justify-end">
            <Dialog open={channelDialogOpen} onOpenChange={setChannelDialogOpen}>
              <DialogTrigger asChild>
                <Button 
                  className="bg-[#B4FF00] text-[#F0F0E8] font-bold hover:bg-[#B4FF00]/80 btn-glow-pink"
                  data-testid="create-channel-btn"
                >
                  <Plus weight="bold" className="w-4 h-4 mr-2" />
                  Neuer Kanal
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-[#1A1A1A] border-#F0F0E8/10">
                <DialogHeader>
                  <DialogTitle className="font-['Outfit']">Neuen Kanal erstellen</DialogTitle>
                  <DialogDescription>
                    Erstelle einen neuen Kanal für deine Streams
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label>Name *</Label>
                    <Input
                      value={channelForm.name}
                      onChange={(e) => setChannelForm({...channelForm, name: e.target.value})}
                      placeholder="Kanalname"
                      data-testid="channel-name-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Beschreibung</Label>
                    <Textarea
                      value={channelForm.description}
                      onChange={(e) => setChannelForm({...channelForm, description: e.target.value})}
                      placeholder="Kanalbeschreibung"
                      data-testid="channel-description-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Avatar URL</Label>
                    <Input
                      value={channelForm.avatar_url}
                      onChange={(e) => setChannelForm({...channelForm, avatar_url: e.target.value})}
                      placeholder="https://..."
                      data-testid="channel-avatar-input"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button 
                    variant="outline" 
                    onClick={() => setChannelDialogOpen(false)}
                    className="border-#F0F0E8/10"
                  >
                    Abbrechen
                  </Button>
                  <Button 
                    onClick={createChannel}
                    className="bg-[#B4FF00] text-[#F0F0E8] font-bold hover:bg-[#B4FF00]/80"
                    data-testid="save-channel-btn"
                  >
                    Erstellen
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          {channels.length === 0 ? (
            <Card className="bg-[#1A1A1A] border-#F0F0E8/5">
              <CardContent className="p-12 text-center">
                <div className="w-16 h-16 rounded-2xl bg-[#252525] flex items-center justify-center mx-auto mb-4">
                  <Monitor weight="duotone" className="w-8 h-8 text-[#808078]" />
                </div>
                <h3 className="text-lg font-semibold mb-2">Keine Kanäle</h3>
                <p className="text-[#808078]">
                  Erstelle deinen ersten Kanal!
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {channels.map((channel) => (
                <Card 
                  key={channel.id} 
                  className={`bg-[#1A1A1A] border-#F0F0E8/5 ${channel.is_live ? 'border-[#B4FF00]/30' : ''}`}
                  data-testid={`channel-card-${channel.id}`}
                >
                  <CardContent className="p-6">
                    <div className="flex items-center gap-4 mb-4">
                      <div className="w-16 h-16 rounded-full bg-[#252525] overflow-hidden flex-shrink-0">
                        {channel.avatar_url ? (
                          <img 
                            src={channel.avatar_url} 
                            alt={channel.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Monitor weight="duotone" className="w-8 h-8 text-[#808078]" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold font-['Outfit'] truncate">{channel.name}</h3>
                        {channel.is_live && (
                          <div className="live-badge mt-1">
                            <span className="dot" />
                            LIVE
                          </div>
                        )}
                      </div>
                    </div>
                    
                    {channel.description && (
                      <p className="text-sm text-[#808078] line-clamp-2 mb-4">{channel.description}</p>
                    )}
                    
                    <div className="flex justify-end">
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-500 hover:text-red-400 hover:bg-red-500/10"
                            data-testid={`delete-channel-${channel.id}`}
                          >
                            <Trash weight="duotone" className="w-4 h-4 mr-2" />
                            Löschen
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent className="bg-[#1A1A1A] border-#F0F0E8/10">
                          <AlertDialogHeader>
                            <AlertDialogTitle>Kanal löschen?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Diese Aktion kann nicht rückgängig gemacht werden. Alle zugehörigen Streams werden ebenfalls entfernt.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel className="border-#F0F0E8/10">Abbrechen</AlertDialogCancel>
                            <AlertDialogAction 
                              onClick={() => deleteChannel(channel.id)}
                              className="bg-red-500 hover:bg-red-600"
                            >
                              Löschen
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
