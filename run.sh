#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="$ROOT_DIR/kers"
CPP_DIR="$APP_DIR/cpp"
BUILD_DIR="$CPP_DIR/build"
BRIDGE_DIR="$APP_DIR/bridge"
FRONTEND_DIR="$APP_DIR/frontend"

SIM_BIN="$BUILD_DIR/kers_sim"
case "$(uname -s 2>/dev/null || echo unknown)" in
    MINGW*|MSYS*|CYGWIN*)
        SIM_BIN="$SIM_BIN.exe"
        ;;
esac

install_node_deps() {
    local dir="$1"
    if [[ ! -d "$dir/node_modules" ]]; then
        echo "[run] Installing dependencies in $dir"
        (cd "$dir" && npm install)
    fi
}

build_simulator() {
    if [[ -f "$SIM_BIN" ]]; then
        return
    fi

    echo "[run] Building C++ simulator"
    mkdir -p "$BUILD_DIR"

    if command -v cmake >/dev/null 2>&1; then
        cmake -S "$CPP_DIR" -B "$BUILD_DIR"
        cmake --build "$BUILD_DIR" --config Release

        if [[ ! -f "$SIM_BIN" && -f "$BUILD_DIR/Release/$(basename "$SIM_BIN")" ]]; then
            cp "$BUILD_DIR/Release/$(basename "$SIM_BIN")" "$SIM_BIN"
        fi
    elif command -v g++ >/dev/null 2>&1; then
        g++ -std=c++17 -Wall -Wextra -I"$CPP_DIR" "$CPP_DIR/main.cpp" -o "$SIM_BIN"
    else
        echo "[run] Could not find cmake or g++ to build the C++ simulator." >&2
        exit 1
    fi

    if [[ ! -f "$SIM_BIN" ]]; then
        echo "[run] Expected simulator binary was not created: $SIM_BIN" >&2
        exit 1
    fi
}

cleanup() {
    echo
    echo "[run] Stopping local services"
    [[ -n "${BACKEND_PID:-}" ]] && kill "$BACKEND_PID" 2>/dev/null || true
    [[ -n "${FRONTEND_PID:-}" ]] && kill "$FRONTEND_PID" 2>/dev/null || true
}

trap cleanup EXIT INT TERM

build_simulator
install_node_deps "$BRIDGE_DIR"
install_node_deps "$FRONTEND_DIR"

echo "[run] Starting backend on ws://localhost:8080"
(cd "$BRIDGE_DIR" && npm start) &
BACKEND_PID=$!

echo "[run] Starting frontend on http://localhost:5178"
(cd "$FRONTEND_DIR" && npm run dev -- --host 0.0.0.0 --port 5178) &
FRONTEND_PID=$!

wait "$BACKEND_PID" "$FRONTEND_PID"
