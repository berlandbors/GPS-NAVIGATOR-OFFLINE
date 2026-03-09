# 🛰️ GPS Navigator v3.0 - Offline PWA

> **Privacy-first GPS navigation with AI-enhanced positioning, available 100% offline after first load.**

[![PWA Ready](https://img.shields.io/badge/PWA-Ready-brightgreen)](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Offline First](https://img.shields.io/badge/Offline-First-blue)](https://offlinefirst.org)

---

## 📱 Features

### Core GPS
- 📡 **High-accuracy GPS** with configurable timeout and debounce
- 💾 **Save waypoints** with name, address, and metadata
- 🗺️ **Interactive map** (OpenStreetMap, Topographic, Satellite)
- 📍 **Current position** with accuracy circle and pulsing marker
- 📤 **Share location** via Web Share API or clipboard fallback

### AI Enhancement
- 🧠 **Neural network** (6→8→3 architecture) for GPS quality prediction
- 🔄 **Position smoothing** via weighted average of last 5 readings
- �� **AI statistics** dashboard with training history
- 💾 **Export/Import AI model** as JSON for sharing or backup
- 🔁 **Reset to defaults** with one click

### New Features (v3.0)
- 🛤️ **Trajectory recording** with real-time path drawing
- 🎨 **Speed-color coded** trajectory (green=walk, cyan=cycle, amber=drive)
- 📈 **Altitude profile graph** rendered on Canvas
- 🧭 **Compass** via DeviceOrientation API with SVG rose
- 📡 **Background tracking** via Service Worker messaging

### Data Management
- 📥 **Import GPX** files from external apps
- 📤 **Export GPX/JSON** waypoints and trajectory tracks
- 🗑️ **Delete waypoints** individually
- 📮 **Reverse geocoding** with 7-day cache (works offline after first lookup)

### PWA / Offline
- ⚡ **Service Worker** caches all assets, JS modules, and map tiles
- 📲 **Installable** on mobile and desktop ("Add to Home Screen")
- 🔴 **Offline indicator** shows network status
- 🚀 **Boot sequence** with retro terminal animation
- 🌐 **Works 100% offline** after first load (GPS, AI, saved data)

---

## 🚀 Quick Start

### Option 1: GitHub Pages (Recommended)
Visit the live app at: `https://berlandbors.github.io/GPS-NAVIGATOR-OFFLINE/`

### Option 2: Local Server
```bash
# Using Python
python3 -m http.server 8080

# Using Node.js
npx serve .

# Using PHP
php -S localhost:8080
```
Then open `http://localhost:8080`

> **Important**: GPS and Service Workers require HTTPS in production. Use a local server for development.

---

## 📁 Project Structure

```
GPS-NAVIGATOR-OFFLINE/
├── index.html              # Main PWA entry point
├── manifest.json           # PWA manifest
├── sw.js                   # Service Worker (offline caching)
├── css/
│   ├── main.css            # Core layout and styles
│   ├── terminal.css        # Retro terminal UI components
│   ├── animations.css      # Keyframe animations
│   └── responsive.css      # Media queries (mobile-first)
├── js/
│   ├── app.js              # Main application controller
│   ├── config.js           # Configuration constants
│   ├── db.js               # IndexedDB manager (v4 with migrations)
│   ├── gps.js              # Geolocation module
│   ├── ai/
│   │   ├── neural-network.js  # Backprop neural network
│   │   ├── ai-trainer.js      # Training data + persistence
│   │   └── ai-predictor.js    # Smoothing + predictions
│   ├── map/
│   │   ├── map-manager.js     # Leaflet controller
│   │   ├── markers.js         # Marker management
│   │   └── tile-layers.js     # Map type switching
│   ├── ui/
│   │   ├── modals.js          # Modal windows
│   │   ├── boot-screen.js     # Boot animation
│   │   └── notifications.js   # Toast system
│   ├── utils/
│   │   ├── geocoding.js       # Nominatim + offline fallback
│   │   ├── export.js          # GPX/JSON export/import
│   │   ├── share.js           # Web Share API
│   │   ├── screenshot.js      # html2canvas capture
│   │   └── helpers.js         # Utility functions
│   └── features/
│       ├── compass.js         # Magnetometer compass
│       ├── trajectory.js      # Path recording
│       ├── altitude-graph.js  # Elevation canvas chart
│       └── background-tracking.js  # SW messaging
├── assets/icons/           # PWA icons (192x192, 512x512)
├── examples/
│   └── sample-waypoints.gpx  # Example GPX export
├── docs/
│   ├── ARCHITECTURE.md     # System design
│   └── API.md              # Module API reference
├── LICENSE                 # MIT License
└── README.md               # This file
```

---

## 🔧 Technical Details

### Technology Stack

| Library | Version | Purpose |
|---------|---------|---------|
| Leaflet.js | 1.9.4 | Interactive map |
| html2canvas | latest | Screenshot capture |
| IndexedDB | Native | Local storage |
| Geolocation API | Native | GPS coordinates |
| DeviceOrientation API | Native | Compass |
| Web Share API | Native | Sharing |
| Service Worker | Native | Offline caching |

### IndexedDB Schema (v4)

```
Database: GPSNavigatorDB (version 4)

Stores:
├── gpsPoints          # Saved waypoints
├── geocodeCache       # Address cache (7 days TTL)
├── aiTrainingData     # Neural network training samples
├── aiWeights          # Trained model weights
├── settings           # User preferences
└── trajectoryPoints   # Track recording
```

### Neural Network Architecture

```
Input (6):              Hidden (8):    Output (3):
├── Hour (0-1)          ┌─────────┐   ├── GPS Quality (0-1)
├── Day of week (0-1)   │ 8 nodes │   ├── Should Update (0/1)
├── Latitude (norm)     │ sigmoid │   └── Low Power Mode (0/1)
├── Longitude (norm)    └─────────┘
├── Accuracy (0-1)
└── Speed (0-1)

Training: Backpropagation, LR=0.1, auto-save every 10 cycles
```

---

## 🌐 Offline Capabilities

| Feature | Offline | Notes |
|---------|---------|-------|
| GPS coordinates | ✅ 100% | Native browser API |
| Interactive map | ✅ Cached tiles | Up to 500 tiles cached |
| Waypoint save/load | ✅ 100% | IndexedDB |
| AI predictions | ✅ 100% | Local neural network |
| Reverse geocoding | ⚠️ Cache only | Falls back to coordinates |
| Screenshot | ✅ 100% | html2canvas |
| GPX export | ✅ 100% | File download |

---

## 🔐 Privacy

- **100% local data** - no telemetry, no analytics, no servers
- All GPS data stored in browser IndexedDB
- Reverse geocoding requests go directly to OpenStreetMap Nominatim
- No user tracking or profiling
- No cookies for tracking purposes

---

## 📱 Browser Support

| Browser | Support | Notes |
|---------|---------|-------|
| Chrome/Edge 90+ | ✅ Full | Recommended |
| Firefox 88+ | ✅ Full | Compass may be limited |
| Safari 14+ | ✅ Good | iOS requires permission for compass |
| Mobile Chrome | ✅ Full | PWA install supported |
| Mobile Safari | ✅ Good | Limited Web Share |

---

## 🚀 Deployment

### GitHub Pages
1. Go to Repository Settings → Pages
2. Set source to `main` branch, root `/`
3. Access at `https://username.github.io/GPS-NAVIGATOR-OFFLINE/`

### Custom Domain
Add a `CNAME` file with your domain to enable custom domain hosting.

---

## �� License

MIT License - see [LICENSE](LICENSE) for details.

---

## 🙏 Credits

- [Leaflet.js](https://leafletjs.com/) - Interactive maps
- [OpenStreetMap](https://www.openstreetmap.org/) - Map tiles and geocoding
- [html2canvas](https://html2canvas.hertzen.com/) - Screenshot capture
- [VT323 Font](https://fonts.google.com/specimen/VT323) - Retro terminal look
