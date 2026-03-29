import { useState, useEffect } from "react";
import { 
  FolderSimple, 
  Play, 
  Trash,
  Clock,
  VideoCamera,
  Plus
} from "@phosphor-icons/react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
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
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Recordings() {
  const [recordings, setRecordings] = useState([]);
  const [channels, setChannels] = useState([]);
  const [streams, setStreams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedRecording, setSelectedRecording] = useState(null);
  
  const [form, setForm] = useState({
    stream_id: "",
    channel_id: "",
    title: "",
    description: "",
    thumbnail_url: "",
    video_url: "",
    duration: 0
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [recordingsRes, channelsRes, streamsRes] = await Promise.all([
        axios.get(`${API}/recordings`),
        axios.get(`${API}/channels`),
        axios.get(`${API}/streams`)
      ]);
      setRecordings(recordingsRes.data);
      setChannels(channelsRes.data);
      setStreams(streamsRes.data);
    } catch (error) {
      console.error("Failed to fetch data:", error);
      toast.error("Daten konnten nicht geladen werden");
    } finally {
      setLoading(false);
    }
  };

  const createRecording = async () => {
    if (!form.title.trim() || !form.video_url.trim() || !form.channel_id) {
      toast.error("Bitte fülle alle Pflichtfelder aus");
      return;
    }
    try {
      await axios.post(`${API}/recordings`, form);
      toast.success("Aufnahme hinzugefügt!");
      setDialogOpen(false);
      setForm({
        stream_id: "",
        channel_id: "",
        title: "",
        description: "",
        thumbnail_url: "",
        video_url: "",
        duration: 0
      });
      fetchData();
    } catch (error) {
      console.error("Failed to create recording:", error);
      toast.error("Aufnahme konnte nicht erstellt werden");
    }
  };

  const deleteRecording = async (recordingId) => {
    try {
      await axios.delete(`${API}/recordings/${recordingId}`);
      toast.success("Aufnahme gelöscht!");
      fetchData();
    } catch (error) {
      console.error("Failed to delete recording:", error);
      toast.error("Aufnahme konnte nicht gelöscht werden");
    }
  };

  const formatDuration = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const getChannelName = (channelId) => {
    const channel = channels.find(c => c.id === channelId);
    return channel?.name || "Unbekannt";
  };

  const playRecording = (recording) => {
    setSelectedRecording(recording);
  };

  return (
    <div className="p-6 lg:p-8 space-y-8" data-testid="recordings-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black font-['Outfit'] tracking-tight">
            Aufnahmen
          </h1>
          <p className="text-[#C0C0B8] mt-1">
            Deine gespeicherten Stream-Aufnahmen
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button 
              className="bg-[#B4FF00] text-black font-bold hover:bg-[#B4FF00]/80"
              data-testid="add-recording-btn"
            >
              <Plus weight="bold" className="w-4 h-4 mr-2" />
              Aufnahme hinzufügen
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[#1A1A1A] border-#F0F0E8/10">
            <DialogHeader>
              <DialogTitle className="font-['Outfit']">Aufnahme hinzufügen</DialogTitle>
              <DialogDescription>
                Füge eine gespeicherte Stream-Aufnahme hinzu
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Titel *</Label>
                <Input
                  value={form.title}
                  onChange={(e) => setForm({...form, title: e.target.value})}
                  placeholder="Aufnahme-Titel"
                  data-testid="recording-title-input"
                />
              </div>
              <div className="space-y-2">
                <Label>Kanal *</Label>
                <Select
                  value={form.channel_id}
                  onValueChange={(value) => setForm({...form, channel_id: value})}
                >
                  <SelectTrigger data-testid="recording-channel-select">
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
                <Label>Video URL *</Label>
                <Input
                  value={form.video_url}
                  onChange={(e) => setForm({...form, video_url: e.target.value})}
                  placeholder="https://..."
                  data-testid="recording-video-url-input"
                />
              </div>
              <div className="space-y-2">
                <Label>Thumbnail URL</Label>
                <Input
                  value={form.thumbnail_url}
                  onChange={(e) => setForm({...form, thumbnail_url: e.target.value})}
                  placeholder="https://..."
                  data-testid="recording-thumbnail-input"
                />
              </div>
              <div className="space-y-2">
                <Label>Dauer (Sekunden)</Label>
                <Input
                  type="number"
                  value={form.duration}
                  onChange={(e) => setForm({...form, duration: parseInt(e.target.value) || 0})}
                  placeholder="0"
                  data-testid="recording-duration-input"
                />
              </div>
            </div>
            <DialogFooter>
              <Button 
                variant="outline" 
                onClick={() => setDialogOpen(false)}
                className="border-#F0F0E8/10"
              >
                Abbrechen
              </Button>
              <Button 
                onClick={createRecording}
                className="bg-[#B4FF00] text-black font-bold hover:bg-[#B4FF00]/80"
                data-testid="save-recording-btn"
              >
                Hinzufügen
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Video Player Modal */}
      {selectedRecording && (
        <Dialog open={!!selectedRecording} onOpenChange={() => setSelectedRecording(null)}>
          <DialogContent className="bg-[#1A1A1A] border-#F0F0E8/10 max-w-4xl">
            <DialogHeader>
              <DialogTitle className="font-['Outfit']">{selectedRecording.title}</DialogTitle>
            </DialogHeader>
            <div className="aspect-video bg-black rounded-lg overflow-hidden">
              <video 
                src={selectedRecording.video_url} 
                controls 
                autoPlay 
                className="w-full h-full"
              />
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Recordings Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="bg-[#1A1A1A] border-#F0F0E8/5">
              <Skeleton className="aspect-video bg-#F0F0E8/5" />
              <CardContent className="p-4">
                <Skeleton className="h-5 w-3/4 bg-#F0F0E8/5" />
                <Skeleton className="h-4 w-1/2 mt-2 bg-#F0F0E8/5" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : recordings.length === 0 ? (
        <Card className="bg-[#1A1A1A] border-#F0F0E8/5">
          <CardContent className="p-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-[#252525] flex items-center justify-center mx-auto mb-4">
              <FolderSimple weight="duotone" className="w-8 h-8 text-[#808078]" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Keine Aufnahmen</h3>
            <p className="text-[#808078] mb-6">
              Du hast noch keine Stream-Aufnahmen gespeichert.
            </p>
            <Button 
              onClick={() => setDialogOpen(true)}
              className="bg-[#B4FF00] text-black font-bold hover:bg-[#B4FF00]/80"
            >
              <Plus weight="bold" className="w-4 h-4 mr-2" />
              Erste Aufnahme hinzufügen
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {recordings.map((recording, index) => (
            <Card 
              key={recording.id}
              className="recording-card animate-slideIn"
              style={{ animationDelay: `${index * 50}ms` }}
              data-testid={`recording-card-${recording.id}`}
            >
              <div className="relative aspect-video bg-[#252525] group cursor-pointer" onClick={() => playRecording(recording)}>
                {recording.thumbnail_url ? (
                  <img 
                    src={recording.thumbnail_url} 
                    alt={recording.title}
                    className="recording-thumbnail"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <VideoCamera weight="duotone" className="w-12 h-12 text-[#808078]" />
                  </div>
                )}
                {/* Play Overlay */}
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <div className="w-16 h-16 rounded-full bg-[#B4FF00] flex items-center justify-center">
                    <Play weight="fill" className="w-8 h-8 text-black ml-1" />
                  </div>
                </div>
                {/* Duration Badge */}
                {recording.duration > 0 && (
                  <div className="absolute bottom-2 right-2 bg-black/80 backdrop-blur-sm px-2 py-1 rounded text-xs font-medium flex items-center gap-1">
                    <Clock weight="bold" className="w-3 h-3" />
                    {formatDuration(recording.duration)}
                  </div>
                )}
              </div>
              <div className="recording-info">
                <h3 className="font-semibold truncate">{recording.title}</h3>
                <p className="text-sm text-[#C0C0B8] mt-1">{getChannelName(recording.channel_id)}</p>
                <div className="flex items-center justify-between mt-3">
                  <p className="text-xs text-[#808078]">
                    {new Date(recording.created_at).toLocaleDateString('de-DE')}
                  </p>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-500 hover:text-red-400 hover:bg-red-500/10 h-8 px-2"
                        data-testid={`delete-recording-${recording.id}`}
                      >
                        <Trash weight="duotone" className="w-4 h-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="bg-[#1A1A1A] border-#F0F0E8/10">
                      <AlertDialogHeader>
                        <AlertDialogTitle>Aufnahme löschen?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Diese Aktion kann nicht rückgängig gemacht werden.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel className="border-#F0F0E8/10">Abbrechen</AlertDialogCancel>
                        <AlertDialogAction 
                          onClick={() => deleteRecording(recording.id)}
                          className="bg-red-500 hover:bg-red-600"
                        >
                          Löschen
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
