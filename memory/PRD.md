# Live-Streaming-Plattform - PRD

## Projekt-Übersicht
Eine vollständige Live-Streaming-Plattform mit RTMP-Unterstützung, Live-Chat, Zuschauerzähler und Aufnahme-Verwaltung.

## Architektur

### Backend (FastAPI + MongoDB)
- **server.py**: Haupt-API mit allen Endpoints
- **WebSocket**: Real-time Chat und Viewer-Counting
- **Datenbank**: MongoDB für alle Persistenz

### Frontend (React + Tailwind CSS)
- **Layout.jsx**: Hauptlayout mit Sidebar-Navigation
- **Dashboard.jsx**: Übersicht mit Stats und Live-Streams
- **StreamView.jsx**: Stream-Player mit Chat
- **StreamManagement.jsx**: Kanal- und Stream-Verwaltung
- **Recordings.jsx**: Aufnahmen-Bibliothek
- **Notifications.jsx**: Benachrichtigungen

## Implementierte Features

### ✅ Implementiert (27.01.2026)

#### Kernfunktionen
- [x] Dashboard mit Statistik-Karten
- [x] Kanal-Verwaltung (CRUD)
- [x] Stream-Verwaltung (CRUD)
- [x] Go Live / Go Offline Funktionalität
- [x] Video-Player mit ReactPlayer
- [x] Live-Chat via WebSocket
- [x] Zuschauerzähler (Real-time)
- [x] Aufnahmen-Bibliothek
- [x] Benachrichtigungen bei Live-Streams

#### UI/UX
- [x] Dunkles Neon-Theme (Electric & Neon Archetype)
- [x] Responsive Design (Desktop + Mobile)
- [x] Phosphor Icons (Duotone)
- [x] Outfit + IBM Plex Sans Fonts
- [x] Glassmorphismus Effekte
- [x] Animationen und Hover-States

## User Personas

### Streamer (Content Creator)
- Erstellt und verwaltet Kanäle
- Startet Live-Streams
- Interagiert mit Zuschauern via Chat
- Speichert Stream-Aufnahmen

### Zuschauer
- Schaut Live-Streams
- Schreibt Chat-Nachrichten
- Erhält Benachrichtigungen

## API-Endpoints

### Channels
- `POST /api/channels` - Kanal erstellen
- `GET /api/channels` - Alle Kanäle
- `GET /api/channels/{id}` - Einzelner Kanal
- `PUT /api/channels/{id}` - Kanal aktualisieren
- `DELETE /api/channels/{id}` - Kanal löschen

### Streams
- `POST /api/streams` - Stream erstellen
- `GET /api/streams` - Alle Streams
- `GET /api/streams/live` - Live-Streams
- `GET /api/streams/{id}` - Einzelner Stream
- `PUT /api/streams/{id}` - Stream aktualisieren
- `DELETE /api/streams/{id}` - Stream löschen
- `POST /api/streams/{id}/go-live` - Live gehen
- `POST /api/streams/{id}/go-offline` - Offline gehen

### Chat
- `POST /api/chat` - Nachricht senden
- `GET /api/chat/{stream_id}` - Chat-Verlauf
- `WS /ws/stream/{stream_id}` - WebSocket für Live-Chat

### Recordings
- `POST /api/recordings` - Aufnahme hinzufügen
- `GET /api/recordings` - Alle Aufnahmen
- `GET /api/recordings/{id}` - Einzelne Aufnahme
- `DELETE /api/recordings/{id}` - Aufnahme löschen

### Notifications
- `GET /api/notifications` - Alle Benachrichtigungen
- `POST /api/notifications/{id}/read` - Als gelesen markieren
- `POST /api/notifications/read-all` - Alle als gelesen

## Backlog

### P0 - Kritisch
- Alle Kernfunktionen implementiert ✅

### P1 - Wichtig
- [ ] RTMP Server Integration (z.B. nginx-rtmp-module)
- [ ] HLS Transcoding für Browser-Kompatibilität
- [ ] User-Authentifizierung
- [ ] Kanal-Abonnements

### P2 - Nice-to-have
- [ ] Stream-Qualitätsauswahl (720p, 1080p, etc.)
- [ ] Chat-Moderation (Ban, Timeout)
- [ ] Donations/Tips Integration
- [ ] Stream-Overlay-Widgets
- [ ] Analytics Dashboard
- [ ] Stream-Scheduling

## Nächste Schritte
1. RTMP Server Setup für echtes Streaming
2. User-Authentifizierung hinzufügen
3. Stream-Aufnahmen automatisch speichern
4. Push-Benachrichtigungen implementieren
