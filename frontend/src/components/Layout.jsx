import { useState, useEffect } from "react";
import { Outlet, Link, useLocation } from "react-router-dom";
import { 
  Monitor, 
  Broadcast, 
  FolderSimple, 
  Bell, 
  Gear,
  House,
  List
} from "@phosphor-icons/react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const navItems = [
  { path: "/", icon: House, label: "Dashboard" },
  { path: "/manage", icon: Broadcast, label: "Streams" },
  { path: "/recordings", icon: FolderSimple, label: "Aufnahmen" },
  { path: "/notifications", icon: Bell, label: "Benachrichtigungen" },
];

export default function Layout() {
  const location = useLocation();
  const [channels, setChannels] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    fetchChannels();
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchChannels = async () => {
    try {
      const response = await axios.get(`${API}/channels`);
      setChannels(response.data);
    } catch (error) {
      console.error("Failed to fetch channels:", error);
    }
  };

  const fetchUnreadCount = async () => {
    try {
      const response = await axios.get(`${API}/notifications?unread_only=true`);
      setUnreadCount(response.data.length);
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    }
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="p-6 border-b border-white/5">
        <Link to="/" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#00E5FF] to-[#FF007F] flex items-center justify-center">
            <Broadcast weight="duotone" className="w-6 h-6 text-black" />
          </div>
          <span className="font-bold text-xl font-['Outfit'] tracking-tight">
            LiveStream
          </span>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="p-4">
        <p className="text-xs uppercase tracking-[0.2em] text-[#71717A] font-bold mb-4 px-3">
          Navigation
        </p>
        <ul className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 ${
                    isActive
                      ? "bg-[#00E5FF]/10 text-[#00E5FF] border border-[#00E5FF]/30"
                      : "text-[#A1A1AA] hover:bg-white/5 hover:text-white"
                  }`}
                  onClick={() => setMobileOpen(false)}
                >
                  <Icon weight="duotone" className="w-5 h-5" />
                  <span className="font-medium">{item.label}</span>
                  {item.path === "/notifications" && unreadCount > 0 && (
                    <Badge 
                      variant="destructive" 
                      className="ml-auto bg-[#FF007F] text-white text-xs px-2"
                    >
                      {unreadCount}
                    </Badge>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Live Channels */}
      <div className="flex-1 p-4 overflow-hidden">
        <p className="text-xs uppercase tracking-[0.2em] text-[#71717A] font-bold mb-4 px-3">
          Kanäle
        </p>
        <ScrollArea className="h-[calc(100%-2rem)]">
          <div className="space-y-2">
            {channels.length === 0 ? (
              <p className="text-sm text-[#71717A] px-3">Keine Kanäle</p>
            ) : (
              channels.map((channel) => (
                <div
                  key={channel.id}
                  data-testid={`channel-${channel.id}`}
                  className={`channel-card ${channel.is_live ? 'active' : ''}`}
                >
                  <div className="w-10 h-10 rounded-full bg-[#18181C] overflow-hidden flex-shrink-0">
                    {channel.avatar_url ? (
                      <img 
                        src={channel.avatar_url} 
                        alt={channel.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#71717A]">
                        <Monitor weight="duotone" className="w-5 h-5" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{channel.name}</p>
                    {channel.is_live && (
                      <div className="live-badge mt-1">
                        <span className="dot" />
                        LIVE
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#050505]">
      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 glass border-b border-white/10 px-4 py-3">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#00E5FF] to-[#FF007F] flex items-center justify-center">
              <Broadcast weight="duotone" className="w-4 h-4 text-black" />
            </div>
            <span className="font-bold text-lg font-['Outfit']">LiveStream</span>
          </Link>
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" data-testid="mobile-menu-btn">
                <List className="w-6 h-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[280px] p-0 bg-[#0F0F13] border-white/5">
              <SidebarContent />
            </SheetContent>
          </Sheet>
        </div>
      </div>

      <div className="flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block fixed left-0 top-0 w-[280px] h-screen bg-[#0F0F13] border-r border-white/5">
          <SidebarContent />
        </aside>

        {/* Main Content */}
        <main className="flex-1 lg:ml-[280px] min-h-screen pt-16 lg:pt-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
