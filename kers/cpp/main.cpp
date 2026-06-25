#include <iostream>
#include <sstream>
#include <chrono>
#include <string>
#include <vector>
#include <cmath>
#ifdef _WIN32
#include <windows.h>
#else
#include <thread>
#endif
#include "flywheel.h"
#include "battery.h"
#include "drivetrain.h"

void sleepForFrame() {
#ifdef _WIN32
    Sleep(50);
#else
    std::this_thread::sleep_for(std::chrono::milliseconds(50));
#endif
}

// Escape string for JSON
std::string jsonStr(const std::string& s) {
    return "\"" + s + "\"";
}

// Build JSON state frame
std::string buildJSON(
    const FlywheelState& fw,
    const BatteryState& bat,
    const VehicleState& veh,
    double simTime,
    double energySaved,
    double roiProgress,
    double batterySavedMonths
) {
    std::ostringstream o;
    o << std::fixed;
    o.precision(2);
    o << "{"
      // Flywheel
      << "\"flywheel\":{"
        << "\"rpm\":"          << fw.rpm             << ","
        << "\"kineticEnergy\":" << fw.kineticEnergy  << ","
        << "\"storedEnergy\":"  << fw.storedEnergy   << ","
        << "\"bearingLoss\":"   << fw.bearingLoss     << ","
        << "\"cvtEfficiency\":" << fw.cvtEfficiency  << ","
        << "\"spinning\":"      << (fw.rpm > 100 ? "true" : "false")
      << "},"
      // Battery
      << "\"battery\":{"
        << "\"soc\":"              << bat.soc * 100.0         << ","
        << "\"voltage\":"          << bat.voltage             << ","
        << "\"temperature\":"      << bat.temperature         << ","
        << "\"sulphationIndex\":"  << bat.sulphationIndex * 100.0 << ","
        << "\"cycleCount\":"       << bat.cycleCount          << ","
        << "\"capacityRemaining\":" << bat.capacityRemaining  << ","
        << "\"estLifeMonths\":"    << bat.estLifeMonths       << ","
        << "\"isGassing\":"        << (bat.isGassing ? "true" : "false")
      << "},"
      // Vehicle
      << "\"vehicle\":{"
        << "\"velocityKmh\":"    << veh.velocity * 3.6     << ","
        << "\"kineticEnergy\":"  << veh.kineticEnergy      << ","
        << "\"motorPower\":"     << veh.motorPower         << ","
        << "\"regenPower\":"     << veh.regenPower         << ","
        << "\"distance\":"       << veh.distanceTraveled   << ","
        << "\"phase\":"          << jsonStr(veh.phase)
      << "},"
      // Economics
      << "\"economics\":{"
        << "\"energySavedKj\":"       << energySaved / 1000.0  << ","
        << "\"roiProgress\":"         << roiProgress            << ","
        << "\"batterySavedMonths\":"  << batterySavedMonths     << ","
        << "\"simTimeS\":"            << simTime
      << "}"
      << "}";
    return o.str();
}

// City drive cycle: sequence of phases with durations
struct CyclePhase { DrivePhase phase; double duration; double targetSpeed; };

int main() {
    Flywheel flywheel;
    LeadAcidBattery battery;
    Drivetrain drivetrain;

    // Stop-and-go city cycle (seconds)
    std::vector<CyclePhase> driveCycle = {
        {DrivePhase::STOPPED,      3.0,  0.0},
        {DrivePhase::ACCELERATING, 8.0,  6.94}, // 0 -> 25 km/h
        {DrivePhase::CRUISING,     12.0, 6.94},
        {DrivePhase::BRAKING,      5.0,  0.0},
        {DrivePhase::STOPPED,      4.0,  0.0},
        {DrivePhase::ACCELERATING, 6.0,  5.56}, // 0 -> 20 km/h
        {DrivePhase::CRUISING,     10.0, 5.56},
        {DrivePhase::BRAKING,      4.0,  0.0},
        {DrivePhase::STOPPED,      3.0,  0.0},
    };

    double dt         = 0.05;  // 50ms simulation step
    double simTime    = 0.0;
    double energySaved= 0.0;
    int    cycleIdx   = 0;
    double phaseTime  = 0.0;

    // Economics tracking
    double totalRegenWh       = 0.0;
    double batterySavedMonths = 0.0;
    double roiProgress        = 0.0; // 0-100% of ₹15,000

    // Read commands from stdin (non-blocking in real use; here we loop until EOF)
    std::string line;

    while (true) {
        // Check for command on stdin (bridge sends: "pause", "resume", "reset")
        // For now we run continuously; bridge manages lifecycle
        CyclePhase& cp = driveCycle[cycleIdx % driveCycle.size()];
        double power = drivetrain.step(cp.phase, dt, cp.targetSpeed);

        // KERS logic
        if (cp.phase == DrivePhase::BRAKING && power < 0) {
            // Absorb braking energy into flywheel
            double regenJ = -power * dt;
            flywheel.absorbEnergy(regenJ);
            energySaved += regenJ;
            totalRegenWh += regenJ / 3600.0;
        } else if (cp.phase == DrivePhase::ACCELERATING && flywheel.isSpinning()) {
            // Release flywheel energy to assist motor
            double assist = flywheel.releaseEnergy(power * 0.3, dt); // assist 30% of demand
            power -= assist;
        }

        // Battery handles remaining power demand
        if (power > 0) {
            battery.draw(power, dt);
        } else if (power < -100) {
            // Without KERS: direct regen would go to battery (gassing risk)
            // With KERS: flywheel handles it, so battery is protected
        }

        // Passive flywheel losses
        flywheel.applyLosses(dt);

        // Update economics
        // Each kWh saved extends battery life proportionally
        batterySavedMonths = (totalRegenWh / 1000.0) * 2.0; // rough: 1kWh saved ~ 2 days life
        roiProgress = std::min(100.0, (energySaved / 1000000.0) * 100.0); // vs 1MJ threshold

        // Advance phase
        phaseTime += dt;
        if (phaseTime >= cp.duration) {
            phaseTime = 0.0;
            cycleIdx++;
        }

        simTime += dt;

        // Output JSON frame to stdout
        auto fw  = flywheel.getState();
        auto bat = battery.getState();
        auto veh = drivetrain.getState(power);

        std::cout << buildJSON(fw, bat, veh, simTime, energySaved, roiProgress, batterySavedMonths)
                  << "\n" << std::flush;

        // Simulate at ~20fps output (50ms real time per frame)
        sleepForFrame();
    }

    return 0;
}
