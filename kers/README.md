# KERS — Kinetic Energy Recovery System Simulation

Full-stack simulation: C++ physics engine → Node.js WebSocket bridge → React dashboard.

## Project Structure

```
kers/
├── cpp/              # C++ physics engine
│   ├── flywheel.h    # Flywheel model (KE = ½Iω²)
│   ├── battery.h     # Lead-acid battery (Peukert, sulphation, thermal)
│   ├── drivetrain.h  # E-rickshaw vehicle dynamics
│   ├── main.cpp      # Simulation loop → JSON stdout
│   └── CMakeLists.txt
├── bridge/           # Node.js WebSocket bridge
│   ├── server.js     # Spawns C++ binary, streams to React
│   └── package.json
└── frontend/         # React dashboard
    ├── src/
    │   ├── hooks/useKERS.js        # WebSocket hook
    │   ├── components/
    │   │   ├── Dashboard.jsx       # Main UI
    │   │   └── Gauge.jsx           # SVG gauges + stat cards
    │   ├── App.jsx
    │   └── main.jsx
    ├── index.html
    ├── package.json
    └── vite.config.js
```

## Setup & Run

### 1. Build C++ Engine

```bash
cd cpp
mkdir build && cd build
cmake ..
make
# Binary: cpp/build/kers_sim
```

### 2. Start WebSocket Bridge

```bash
cd bridge
npm install
npm start
# Bridge runs on ws://localhost:8080
```

### 3. Start React Frontend

```bash
cd frontend
npm install
npm run dev
# Open http://localhost:5178
```

## Physics Models

### Flywheel
- `KE = ½Iω²` where `I = ½mr²` (solid disc, m=3kg, r=0.15m)
- CVT round-trip efficiency: 88%
- Bearing drag: quadratic with ω
- Max RPM: 30,000

### Lead-Acid Battery
- Peukert effect (n=1.3): capacity reduces at high discharge rates
- Sulphation index: accumulates with high-current cycling
- Thermal model: Joule heating (P = I²R), ambient 35°C
- Gassing threshold: >56V terminal voltage (boiling risk)
- Charge acceptance: limited to 0.1C rate

### Drivetrain
- Vehicle mass: 700kg (loaded e-rickshaw)
- Stop-and-go city cycle: Accelerate → Cruise → Brake → Stop
- Rolling resistance + aerodynamic drag modeled
- KERS absorbs braking KE, assists acceleration

## Economics
- ₹15,000 one-time investment
- KERS extends battery life 12mo → 18mo (+50%)
- Payback period: < 8 months through deferred replacement
