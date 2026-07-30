# motion.page Vortex: Exact Parameter Extraction

## How to Extract Parameters

### Step 1: Download the vortex bundle
```bash
# From the page HTML, find the vortex script tag src
curl -sS https://motion.page/ | grep -o '/_astro/VortexBackground[^"]*\.js' | head -1
# Download it
curl -sS "https://motion.page/_astro/VortexBackground.astro_astro_type_script_index_0_lang.*.js" -o /tmp/vortex.js
```

### Step 2: Extract key parameters with grep
```bash
# Core counts
grep -oP 'strandCount:\s*\K[0-9]+' /tmp/vortex.js       # 80
grep -oP 'strandSegments:\s*\K[0-9]+' /tmp/vortex.js     # 400
grep -oP 'dotCount:\s*\K[0-9]+' /tmp/vortex.js           # 2500
grep -oP 'racerCount:\s*\K[0-9]+' /tmp/vortex.js         # 5
grep -oP 'racerTail:\s*\K[0-9]+' /tmp/vortex.js          # 18
grep -oP 'racerSpeed:\s*\K[0-9.]+/tmp/vortex.js          # 0.03
grep -oP 'connectionDist:\s*\K[0-9.]+/tmp/vortex.js      # 3
grep -oP 'connectionOpacity:\s*\K[0-9.]+/tmp/vortex.js   # 0.63
grep -oP 'glowIntensity:\s*\K[0-9.]+/tmp/vortex.js       # 0.2
grep -oP 'glowScale:\s*\K[0-9]+/tmp/vortex.js            # 5

# Colors (hex)
grep -oP 'strandColor.*?#[0-9a-fA-F]{6}' /tmp/vortex.js  # #349fe9
grep -oP 'dotColor.*?#[0-9a-fA-F]{6}' /tmp/vortex.js      # #ffffff
grep -oP 'racerColor.*?#[0-9a-fA-F]{6}' /tmp/vortex.js    # #e956e7
grep -oP 'connectionColor.*?#[0-9a-fA-F]{6}' /tmp/vortex.js  # #24bdbe
grep -oP 'glowColor.*?#[0-9a-fA-F]{6}' /tmp/vortex.js     # #ffffff

# Shape params
grep -oP 'approachR:\s*\K[0-9.]+' /tmp/vortex.js         # 15
grep -oP 'waistR:\s*\K[0-9.]+' /tmp/vortex.js            # 0.5
grep -oP 'crownR:\s*\K[0-9.]+' /tmp/vortex.js            # 5
grep -oP 'maxY:\s*\K[0-9]+' /tmp/vortex.js               # 10
grep -oP 'totalRotations:\s*\K[0-9]+' /tmp/vortex.js     # 5
grep -oP 'waistPosition:\s*\K[0-9.]+' /tmp/vortex.js     # 0.5

# Camera
grep -oP 'fov:\s*\K[0-9]+' /tmp/vortex.js                # 67
grep -oP 'scrollFlowScale.*?[0-9]+\*Math\.PI' /tmp/vortex.js  # 3*Math.PI

# Entrance timing
grep -oP 'entrance:\s*\K\{[^}]+\}' /tmp/vortex.js        # complex object
```

### Step 3: Download the pathBackground bundle (full renderer)
```bash
# The vortex imports from pathBackground which has the actual strand/dot/racer rendering
grep -o '/_astro/pathBackground[^"]*\.js' /tmp/vortex.js | head -1
curl -sS "https://motion.page/_astro/pathBackground.*.js" -o /tmp/pathBg.js
# This contains THREE.js scene setup, camera keyframes, scroll handler
grep -oP 'cameraKeyframes\s*=\s*\[[^\]]+\]' /tmp/pathBg.js
grep -oP 'scrollFlowScale.*?[0-9]+' /tmp/pathBg.js
```

### Step 4: Camera keyframes (from pathBackground.min.js)
Extract these exactly — they control the 3D scroll experience:
```
p:0    → pos [3.4, 4.4, 10]  look [0, 5, 0]
p:0.3  → pos [3, 13, 6]      look [0, 2, 0]
p:0.6  → pos [0.15, 15, 0.15] look [0, 0, 0]
p:1    → pos [0.15, 0, 0.15]  look [0, -22, 0]
```

## Complete Parameter Table (motion.page, 2026-07-24)

| Parameter | Value | Source |
|-----------|-------|--------|
| strandCount | 80 | VortexBackground.js |
| strandSegments | 400 | VortexBackground.js |
| dotCount | 2500 | VortexBackground.js |
| racerCount | 5 | VortexBackground.js |
| racerTail | 18 | VortexBackground.js |
| strandColor | #349fe9 | VortexBackground.js |
| dotColor | #ffffff | VortexBackground.js |
| racerColor | #e956e7 | VortexBackground.js |
| connectionColor | #24bdbe | VortexBackground.js |
| glowColor | #ffffff | VortexBackground.js |
| approachR | 15 | createVortexShape |
| waistR | 0.5 | createVortexShape |
| crownR | 5 | createVortexShape |
| maxY | 10 | createVortexShape |
| totalRotations | 5 | createVortexShape |
| waistPosition | 0.5 | createVortexShape |
| FOV | 67 | pathBackground.js |
| scrollFlowScale | π×3 | pathBackground.js |
| clearColor | 66324 (0x001048) | pathBackground.js |
| maxDPR | 1.5 | pathBackground.js |

## Pitfall: Reference uses Three.js WebGPU (TSL)
The reference uses `import * as THREE from 'three/webgpu'` and `import * as TSL from 'three/tsl'`. This does NOT work with three@0.184.0. Our rewrite uses Three.js with WebGLRenderer instead. Key differences:
- Reference uses `THREE.InstancedMesh` for dots + custom geometry for strands
- Reference uses `THREE.LineSegments` for strand rendering
- Reference uses `THREE.Sprite` for glow
- Our WebGL2 fallback achieves the same visual output via `THREE.Points` + `THREE.BufferGeometry`

Do NOT attempt TSL imports — they crash at module load.
