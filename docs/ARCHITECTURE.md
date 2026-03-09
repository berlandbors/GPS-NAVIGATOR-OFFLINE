# GPS Navigator v3.0 - Architecture

## System Overview

GPS Navigator is a **Progressive Web App (PWA)** with a modular ES6 architecture. All data processing happens client-side with no backend required.

## Module Dependency Graph

```
app.js (Main Controller)
├── config.js           (constants, no deps)
├── db.js               (IndexedDB, imports config)
├── gps.js              (Geolocation, imports config + helpers)
├── ai/
│   ├── neural-network.js  (pure, no deps)
│   ├── ai-trainer.js      (imports nn, config, db)
│   └── ai-predictor.js    (imports nn, config)
├── map/
│   ├── tile-layers.js     (imports config, needs Leaflet global)
│   ├── markers.js         (needs Leaflet global)
│   └── map-manager.js     (imports tile-layers, markers, config)
├── ui/
│   ├── notifications.js   (no deps)
│   ├── boot-screen.js     (imports config)
│   └── modals.js          (imports helpers)
├── utils/
│   ├── helpers.js         (no deps)
│   ├── geocoding.js       (imports config, db, helpers)
│   ├── export.js          (imports helpers)
│   ├── share.js           (imports helpers)
│   └── screenshot.js      (imports share)
└── features/
    ├── compass.js         (no deps)
    ├── trajectory.js      (imports config, db, helpers, needs Leaflet)
    ├── altitude-graph.js  (no deps)
    └── background-tracking.js  (no deps)
```

## Data Flow

### GPS Position Acquisition
```
Browser GPS API
    └── GPSModule.getCurrentPosition()
            └── AIPredictor.smoothPosition()  (weighted avg of 5)
                    └── Update UI
                    └── Update Map
                    └── AITrainer.trainOnSample()  (backprop + save)
                    └── GeocodingManager.reverseGeocode()  (cache first)
                    └── TrajectoryTracker.addPoint()  (if recording)
```

### Data Persistence (IndexedDB v4)
```
gpsPoints       - User-saved waypoints with all metadata
geocodeCache    - Address lookups (TTL: 7 days, key: lat/lng grid ~10m)
aiTrainingData  - Raw GPS samples for neural network
aiWeights       - Serialized neural network weights (auto-save every 10 cycles)
settings        - User preferences
trajectoryPoints - Active track recording
```

### Service Worker Cache Strategy
```
Static assets  → Cache-first  (HTML, CSS, JS, fonts)
Map tiles      → Cache-first with 500-tile FIFO limit
Nominatim      → Network-only (geocoding, privacy-sensitive)
Other fetch    → Network-first with cache fallback
```

## Neural Network

### Architecture
- **Type**: Fully-connected feedforward (3-layer)
- **Input (6)**: hour, dayOfWeek, lat, lng, accuracy, speed
- **Hidden (8)**: sigmoid activation
- **Output (3)**: quality, shouldUpdate, lowPowerMode
- **Learning rate**: 0.1
- **Training**: Stochastic gradient descent with backpropagation

### Normalization
All inputs are normalized to [0, 1]:
- Hour: `hour / 23`
- Day: `dayOfWeek / 6`
- Lat/Lng: `((coord % 1) + 1) / 2` (fractional part)
- Accuracy: `min(accuracy / 100, 1)`
- Speed: `min(speed / 30, 1)` (m/s, 30 ≈ 108 km/h)

### Position Smoothing
Weighted average of last 5 positions:
- Weight = `(index + 1) * (1 / (accuracy + 1))`
- More recent + more accurate positions get higher weight
- Reduces GPS noise by 30-70% in typical conditions

## Security

### Content Security Policy
- `script-src`: self + unpkg.com + html2canvas.hertzen.com
- `connect-src`: self + nominatim.openstreetmap.org
- No inline scripts or eval

### Data Privacy
- No external analytics or tracking
- All data in browser IndexedDB (never sent to servers)
- Nominatim requests use a neutral User-Agent

## PWA Features

### Service Worker Lifecycle
1. **Install**: Cache all static assets + external libraries
2. **Activate**: Clean old versioned caches
3. **Fetch**: Intercept requests, serve from cache or network
4. **Message**: Handle START/STOP background tracking

### Offline Degradation
1. GPS works via native browser API (no network needed)
2. Map shows cached tiles (up to 500)
3. Geocoding uses IndexedDB cache, falls back to coordinates
4. AI works fully offline (local weights)
5. Export/screenshot works offline
