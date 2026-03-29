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
              <span className="text-base bg-[#B4FF00] text-[#F0F0E8] px-2 py-0.5 rounded-full font-medium">
                {unreadCount} neu
              </span>
            )}
          </h1>
          <p className="text-[#C0C0B8] mt-1">
            Bleib auf dem Laufenden über Live-Streams
          </p>
        </div>
        {notifications.some(n => !n.read) && (
          <Button 
            variant="outline"
            onClick={markAllAsRead}
            className="border-#F0F0E8/10 hover:bg-#F0F0E8/5 hover:text-[#F0F0E8]"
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
            <Card key={i} className="bg-[#1A1A1A] border-#F0F0E8/5">
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  <Skeleton className="w-12 h-12 rounded-full bg-#F0F0E8/5" />
                  <div className="flex-1">
                    <Skeleton className="h-5 w-3/4 bg-#F0F0E8/5" />
                    <Skeleton className="h-4 w-1/2 mt-2 bg-#F0F0E8/5" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <Card className="bg-[#1A1A1A] border-#F0F0E8/5">
          <CardContent className="p-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-[#252525] flex items-center justify-center mx-auto mb-4">
              <Bell weight="duotone" className="w-8 h-8 text-[#808078]" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Keine Benachrichtigungen</h3>
            <p className="text-[#808078]">
              Wenn ein Kanal live geht, wirst du hier benachrichtigt.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {notifications.map((notification, index) => (
            <Card 
              key={notification.id}
              className={`bg-[#1A1A1A] border-#F0F0E8/5 transition-all cursor-pointer hover:border-#F0F0E8/10 animate-slideIn ${
                !notification.read ? 'bg-[#B4FF00]/5 border-[#B4FF00]/20' : ''
              }`}
              style={{ animationDelay: `${index * 50}ms` }}
              onClick={() => !notification.read && markAsRead(notification.id)}
              data-testid={`notification-${notification.id}`}
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 ${
                    !notification.read 
                      ? 'bg-[#B4FF00]/20' 
                      : 'bg-[#252525]'
                  }`}>
                    {!notification.read ? (
                      <BellRinging weight="duotone" className="w-6 h-6 text-[#B4FF00]" />
                    ) : (
                      <Broadcast weight="duotone" className="w-6 h-6 text-[#808078]" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className={`font-medium ${!notification.read ? 'text-[#F0F0E8]' : 'text-[#C0C0B8]'}`}>
                          {notification.message}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-sm text-[#B4FF00]">{notification.channel_name}</span>
                          <span className="text-[#808078]">•</span>
                          <span className="text-sm text-[#808078]">{formatTime(notification.created_at)}</span>
                        </div>
                      </div>
                      {!notification.read && (
                        <div className="w-2 h-2 rounded-full bg-[#B4FF00] flex-shrink-0 mt-2" />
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
      <Card className="bg-gradient-to-br from-[#B4FF00]/10 to-transparent border-[#B4FF00]/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-3 text-[#B4FF00] text-lg">
            <BellRinging weight="duotone" className="w-5 h-5" />
            Über Benachrichtigungen
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-[#C0C0B8] text-sm">
            Du erhältst automatisch eine Benachrichtigung, wenn einer deiner Kanäle live geht. 
            So verpasst du nie einen Stream!
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
