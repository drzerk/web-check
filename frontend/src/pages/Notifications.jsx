import { useState, useEffect } from "react";
import { 
  Bell, 
  BellRinging,
  Check,
  CheckCircle,
  Broadcast
} from "@phosphor-icons/react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      const response = await axios.get(`${API}/notifications`);
      setNotifications(response.data);
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
      toast.error("Benachrichtigungen konnten nicht geladen werden");
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notificationId) => {
    try {
      await axios.post(`${API}/notifications/${notificationId}/read`);
      setNotifications(prev => 
        prev.map(n => n.id === notificationId ? {...n, read: true} : n)
      );
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
    }
  };

  const markAllAsRead = async () => {
    try {
      await axios.post(`${API}/notifications/read-all`);
      setNotifications(prev => prev.map(n => ({...n, read: true})));
      toast.success("Alle Benachrichtigungen als gelesen markiert");
    } catch (error) {
      console.error("Failed to mark all as read:", error);
      toast.error("Fehler beim Markieren");
    }
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 1) return "Gerade eben";
    if (minutes < 60) return `vor ${minutes} Min.`;
    if (hours < 24) return `vor ${hours} Std.`;
    if (days < 7) return `vor ${days} Tagen`;
    return date.toLocaleDateString('de-DE');
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="p-6 lg:p-8 space-y-8" data-testid="notifications-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black font-['Outfit'] tracking-tight flex items-center gap-3">
            Benachrichtigungen
            {unreadCount > 0 && (
              <span className="text-base bg-[#FF007F] text-white px-2 py-0.5 rounded-full font-medium">
                {unreadCount} neu
              </span>
            )}
          </h1>
          <p className="text-[#A1A1AA] mt-1">
            Bleib auf dem Laufenden über Live-Streams
          </p>
        </div>
        {notifications.some(n => !n.read) && (
          <Button 
            variant="outline"
            onClick={markAllAsRead}
            className="border-white/10 hover:bg-white/5 hover:text-white"
            data-testid="mark-all-read-btn"
          >
            <CheckCircle weight="duotone" className="w-4 h-4 mr-2" />
            Alle als gelesen markieren
          </Button>
        )}
      </div>

      {/* Notifications List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Card key={i} className="bg-[#0F0F13] border-white/5">
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  <Skeleton className="w-12 h-12 rounded-full bg-white/5" />
                  <div className="flex-1">
                    <Skeleton className="h-5 w-3/4 bg-white/5" />
                    <Skeleton className="h-4 w-1/2 mt-2 bg-white/5" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <Card className="bg-[#0F0F13] border-white/5">
          <CardContent className="p-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-[#18181C] flex items-center justify-center mx-auto mb-4">
              <Bell weight="duotone" className="w-8 h-8 text-[#71717A]" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Keine Benachrichtigungen</h3>
            <p className="text-[#71717A]">
              Wenn ein Kanal live geht, wirst du hier benachrichtigt.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {notifications.map((notification, index) => (
            <Card 
              key={notification.id}
              className={`bg-[#0F0F13] border-white/5 transition-all cursor-pointer hover:border-white/10 animate-slideIn ${
                !notification.read ? 'bg-[#00E5FF]/5 border-[#00E5FF]/20' : ''
              }`}
              style={{ animationDelay: `${index * 50}ms` }}
              onClick={() => !notification.read && markAsRead(notification.id)}
              data-testid={`notification-${notification.id}`}
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 ${
                    !notification.read 
                      ? 'bg-[#FF007F]/20' 
                      : 'bg-[#18181C]'
                  }`}>
                    {!notification.read ? (
                      <BellRinging weight="duotone" className="w-6 h-6 text-[#FF007F]" />
                    ) : (
                      <Broadcast weight="duotone" className="w-6 h-6 text-[#71717A]" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className={`font-medium ${!notification.read ? 'text-white' : 'text-[#A1A1AA]'}`}>
                          {notification.message}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-sm text-[#00E5FF]">{notification.channel_name}</span>
                          <span className="text-[#71717A]">•</span>
                          <span className="text-sm text-[#71717A]">{formatTime(notification.created_at)}</span>
                        </div>
                      </div>
                      {!notification.read && (
                        <div className="w-2 h-2 rounded-full bg-[#00E5FF] flex-shrink-0 mt-2" />
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Info Card */}
      <Card className="bg-gradient-to-br from-[#00E5FF]/10 to-transparent border-[#00E5FF]/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-3 text-[#00E5FF] text-lg">
            <BellRinging weight="duotone" className="w-5 h-5" />
            Über Benachrichtigungen
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-[#A1A1AA] text-sm">
            Du erhältst automatisch eine Benachrichtigung, wenn einer deiner Kanäle live geht. 
            So verpasst du nie einen Stream!
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
