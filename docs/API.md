# GPS Navigator v3.0 - API Reference

## config.js

### `CONFIG`
Main configuration object.

```javascript
import { CONFIG } from './js/config.js';
CONFIG.DB_NAME       // 'GPSNavigatorDB'
CONFIG.DB_VERSION    // 4
CONFIG.GPS.TIMEOUT   // 30000 ms
CONFIG.AI.LEARNING_RATE // 0.1
CONFIG.MAP.TYPES     // {osm, topo, satellite}
```

### `DB_STORES`
IndexedDB store name constants.

### `getGpsQuality(accuracy)`
Returns quality object `{max, label, color}` for given accuracy in meters.

---

## db.js

### `db` (singleton)

```javascript
await db.init()                          // Open/migrate DB
await db.add(storeName, data)            // Insert record
await db.put(storeName, data)            // Upsert record
await db.get(storeName, key)             // Get by key
await db.getAll(storeName)               // Get all records
await db.delete(storeName, key)          // Delete by key
await db.clear(storeName)               // Clear all records
await db.getByIndex(storeName, idx, val) // Query by index
await db.count(storeName)               // Count records
await db.getSetting(key, default)        // Get setting value
await db.setSetting(key, value)          // Set setting value
```

---

## gps.js

### `GPSModule`

```javascript
const gps = new GPSModule();
await gps.getCurrentPosition()          // Promise<GeolocationPosition>
gps.startTracking(onUpdate)             // Start watchPosition
gps.stopTracking()                      // Stop watchPosition
gps.on('onPosition', callback)          // Register listener
gps.on('onError', callback)             // Register error listener
gps.on('onTrackingChange', callback)    // Register tracking state listener
GPSModule.formatPosition(position)      // Format position for display
```

---

## ai/neural-network.js

### `SimpleNeuralNetwork`

```javascript
const nn = new SimpleNeuralNetwork(6, 8, 3);
nn.forward(inputs)         // Forward pass, returns outputs[3]
nn.train(inputs, targets)  // Backprop, returns MSE
nn.predict(inputs)         // Alias for forward
nn.exportWeights()         // Returns serializable object
nn.importWeights(data)     // Load serialized weights
nn.reset()                 // Reinitialize random weights
```

---

## ai/ai-trainer.js

### `AITrainer`

```javascript
const trainer = new AITrainer(network);
await trainer.init()                    // Load saved weights + stats
await trainer.trainOnSample(position)   // Collect + train on GPS position
trainer.getStats()                      // Returns training statistics
await trainer.exportModel()             // Returns {weights, stats, version}
await trainer.importModel(modelData)    // Import and save model
await trainer.resetModel()              // Clear all training data
```

---

## ai/ai-predictor.js

### `AIPredictor`

```javascript
const predictor = new AIPredictor(network);
predictor.smoothPosition(position)         // Returns smoothed {lat, lng, accuracy}
predictor.predictQuality(lat, lng, acc, speed)  // Returns {predictedAccuracy, shouldUpdate, lowPowerMode, confidence}
predictor.clearHistory()                   // Clear position history buffer
```

---

## map/map-manager.js

### `MapManager`

```javascript
const map = new MapManager();
map.init(containerId, options)             // Initialize Leaflet map
map.centerOn(lat, lng, zoom)               // Pan to coordinates
map.setMapType(type)                       // 'osm' | 'topo' | 'satellite'
map.setCurrentPosition(lat, lng, accuracy) // Update position marker
map.addWaypointMarker(point)               // Add waypoint marker
map.removeWaypointMarker(id)               // Remove waypoint marker
map.loadWaypointMarkers(points)            // Load all saved markers
map.getMap()                               // Returns Leaflet map instance
map.invalidateSize()                       // Trigger resize
```

---

## ui/notifications.js

### `notifications` (singleton)

```javascript
notifications.init()                       // Create container
notifications.success(message, duration)   // Green toast
notifications.error(message, duration)     // Red toast
notifications.warning(message, duration)   // Amber toast
notifications.info(message, duration)      // Cyan toast
notifications.show(msg, type, duration)    // Generic
```

---

## utils/geocoding.js

### `geocoding` (singleton)

```javascript
await geocoding.reverseGeocode(lat, lng)
// Returns: {city, street, fullAddress, country, postcode, offline}
await geocoding.cleanCache()  // Remove expired entries
```

---

## utils/export.js

```javascript
exportGPX(points, filename)                // Download as GPX
exportJSON(points, filename)               // Download as JSON
exportTrajectoryGPX(points, filename)      // Download track GPX
exportAIModel(modelData, filename)         // Download AI model
await importGPX(file)                      // Parse GPX file, returns points[]
await importAIModel(file)                  // Parse AI model JSON
```

---

## utils/share.js

```javascript
await shareLocation(point)
// Returns: {success, method: 'native'|'clipboard', reason?}

await shareFile(file, title)
// Returns: {success, method: 'native-file'|'download', reason?}
```

---

## features/compass.js

### `Compass`

```javascript
const compass = new Compass();
await compass.checkSupport()          // Returns boolean
await compass.start()                  // Begin listening
compass.stop()                         // Stop listening
compass.onHeading(callback)            // heading in degrees [0-360)
Compass.getDirectionLabel(heading)     // Returns 'N'|'NE'|'E'|...
Compass.renderRose(heading, containerId) // Render SVG compass
```

---

## features/trajectory.js

### `TrajectoryTracker`

```javascript
const tracker = new TrajectoryTracker(mapManager);
tracker.startRecording()               // Begin new session
tracker.stopRecording()                // End session
await tracker.addPoint(position)       // Add GPS point
await tracker.loadSession(sessionId)   // Load from DB
tracker.getStats()                     // Returns {pointCount, totalDistance, duration, ...}
tracker.clear()                        // Remove from map + memory
```

---

## features/altitude-graph.js

### `AltitudeGraph`

```javascript
const graph = new AltitudeGraph('canvas-id');
graph.init()                           // Get canvas context
graph.render(points)                   // Draw elevation profile
// points[]: {altitude, timestamp}
```
