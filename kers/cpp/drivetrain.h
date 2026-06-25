#pragma once
#include <cmath>
#include <string>

enum class DrivePhase { ACCELERATING, CRUISING, BRAKING, STOPPED };

struct VehicleState {
    double velocity;       // m/s
    double acceleration;   // m/s²
    double kineticEnergy;  // joules
    double motorPower;     // watts from battery
    double regenPower;     // watts recovered by KERS
    double brakeForce;     // N
    double distanceTraveled; // meters
    std::string phase;
};

class Drivetrain {
public:
    // E-rickshaw specs
    static constexpr double VEHICLE_MASS   = 700.0;  // kg (loaded)
    static constexpr double WHEEL_RADIUS   = 0.28;   // m
    static constexpr double ROLLING_R      = 0.015;  // rolling resistance coeff
    static constexpr double DRAG_COEFF     = 0.45;
    static constexpr double FRONTAL_AREA   = 1.8;    // m²
    static constexpr double AIR_DENSITY    = 1.2;    // kg/m³
    static constexpr double MAX_SPEED      = 8.33;   // m/s = 30 km/h
    static constexpr double MOTOR_POWER    = 1500.0; // watts nominal
    static constexpr double MAX_BRAKE_F    = 3000.0; // N max braking force
    static constexpr double G              = 9.81;

    Drivetrain() : velocity(0.0), distance(0.0) {}

    // Step simulation by dt seconds
    // Returns power demanded from battery (positive) or regen energy available (negative)
    double step(DrivePhase phase, double dt, double targetSpeed = 5.0) {
        double rollingForce = ROLLING_R * VEHICLE_MASS * G;
        double dragForce = 0.5 * AIR_DENSITY * DRAG_COEFF * FRONTAL_AREA * velocity * velocity;
        double resistanceForce = rollingForce + dragForce;

        double powerDemand = 0.0;

        switch (phase) {
            case DrivePhase::ACCELERATING: {
                double accelForce = VEHICLE_MASS * 1.2; // ~1.2 m/s² accel
                double totalForce = accelForce + resistanceForce;
                double accel = totalForce / VEHICLE_MASS;
                velocity = std::min(targetSpeed, velocity + accel * dt);
                powerDemand = totalForce * velocity;
                currentPhase = "Accelerating";
                break;
            }
            case DrivePhase::CRUISING: {
                // Only overcome resistance
                velocity = std::min(targetSpeed, velocity + 0.1 * dt);
                powerDemand = resistanceForce * velocity;
                currentPhase = "Cruising";
                break;
            }
            case DrivePhase::BRAKING: {
                double brakeAccel = -2.5; // m/s²
                velocity = std::max(0.0, velocity + brakeAccel * dt);
                // Kinetic energy available for KERS recovery
                double ke = 0.5 * VEHICLE_MASS * velocity * velocity;
                powerDemand = -(ke * 0.65 / dt); // negative = regen available
                currentPhase = "Braking";
                if (velocity < 0.1) velocity = 0.0;
                break;
            }
            case DrivePhase::STOPPED: {
                velocity = 0.0;
                powerDemand = 50.0; // idle electronics
                currentPhase = "Stopped";
                break;
            }
        }

        distance += velocity * dt;
        return powerDemand;
    }

    VehicleState getState(double powerDemand) const {
        double ke = 0.5 * VEHICLE_MASS * velocity * velocity;
        double regen = powerDemand < 0 ? -powerDemand : 0.0;
        double motor = powerDemand > 0 ? powerDemand : 0.0;
        return {
            velocity,
            0.0,
            ke,
            motor,
            regen,
            0.0,
            distance,
            currentPhase
        };
    }

    double getVelocity() const { return velocity; }
    double getKE() const { return 0.5 * VEHICLE_MASS * velocity * velocity; }

private:
    double velocity;
    double distance;
    std::string currentPhase = "Stopped";
};
