#pragma once
#include <cmath>
#include <algorithm>

namespace {
    constexpr double PI = 3.14159265358979323846;
}

struct FlywheelState {
    double omega;           // angular velocity (rad/s)
    double kineticEnergy;   // joules
    double rpm;
    double bearingLoss;     // watts
    double cvtEfficiency;   // 0-1
    double storedEnergy;    // net recoverable joules
};

class Flywheel {
public:
    // Physical constants for KERS flywheel (~15-20kg kit)
    static constexpr double MASS        = 3.0;    // kg (rotor mass)
    static constexpr double RADIUS      = 0.15;   // m
    static constexpr double INERTIA     = 0.5 * MASS * RADIUS * RADIUS; // I = ½mr²
    static constexpr double MAX_RPM     = 30000.0;
    static constexpr double MIN_RPM     = 1000.0;
    static constexpr double CVT_EFF     = 0.88;   // CVT round-trip efficiency
    static constexpr double BEARING_K   = 0.0002; // bearing drag coefficient
    static constexpr double AIR_DRAG_K  = 0.00001;// aerodynamic drag

    Flywheel() : omega(0.0) {}

    // Spin up flywheel by absorbing braking energy (joules)
    double absorbEnergy(double brakeEnergyJ) {
        double absorbable = brakeEnergyJ * CVT_EFF;
        double omegaNew = std::sqrt(omega * omega + (2.0 * absorbable / INERTIA));
        double maxOmega = (MAX_RPM / 60.0) * 2.0 * PI;
        omega = std::min(omegaNew, maxOmega);
        return getKineticEnergy();
    }

    // Release energy to drivetrain (returns watts delivered)
    double releaseEnergy(double requestedW, double dt) {
        double available = getKineticEnergy();
        double deliverable = std::min(requestedW * dt, available * CVT_EFF);
        double omegaNew = std::sqrt(std::max(0.0, omega * omega - (2.0 * deliverable / INERTIA)));
        double minOmega = (MIN_RPM / 60.0) * 2.0 * PI;
        omega = std::max(omegaNew, minOmega);
        if (omega == minOmega) omega = 0.0; // below min, disengage
        return deliverable / dt;
    }

    // Apply passive losses over time step dt (seconds)
    void applyLosses(double dt) {
        if (omega < 1e-3) return;
        double bearingTorque = BEARING_K * omega;
        double airTorque     = AIR_DRAG_K * omega * omega;
        double totalTorque   = bearingTorque + airTorque;
        double domegaDt      = -totalTorque / INERTIA;
        omega = std::max(0.0, omega + domegaDt * dt);
    }

    FlywheelState getState() const {
        double ke = getKineticEnergy();
        return {
            omega,
            ke,
            (omega / (2.0 * PI)) * 60.0,
            BEARING_K * omega * omega,
            CVT_EFF,
            ke * CVT_EFF
        };
    }

    double getKineticEnergy() const {
        return 0.5 * INERTIA * omega * omega;
    }

    bool isSpinning() const { return omega > 1e-3; }

private:
    double omega; // rad/s
};
