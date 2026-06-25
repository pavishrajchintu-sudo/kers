#pragma once
#include <cmath>
#include <algorithm>

struct BatteryState {
    double soc;              // state of charge 0-1
    double voltage;          // terminal voltage (V)
    double current;          // discharge current (A)
    double temperature;      // celsius
    double sulphationIndex;  // 0-1 (0=new, 1=dead)
    double cycleCount;
    double capacityRemaining;// Ah remaining vs original
    double estLifeMonths;    // estimated remaining life
    bool isGassing;          // electrolyte boiling
};

class LeadAcidBattery {
public:
    // Typical e-rickshaw lead-acid pack
    static constexpr double NOMINAL_VOLTAGE    = 48.0;  // V
    static constexpr double NOMINAL_CAPACITY   = 100.0; // Ah
    static constexpr double INTERNAL_R         = 0.05;  // ohms
    static constexpr double PEUKERT_N          = 1.3;   // Peukert exponent for lead-acid
    static constexpr double THERMAL_MASS       = 5000.0;// J/K
    static constexpr double AMBIENT_TEMP       = 35.0;  // India ambient celsius
    static constexpr double GASSING_VOLTAGE    = 56.0;  // V - electrolyte boiling threshold
    static constexpr double MAX_CHARGE_RATE    = 0.1;   // C-rate (10A per 100Ah)
    static constexpr double SULPH_RATE         = 0.00001;// per Ah throughput
    static constexpr double CAPACITY_LOSS_RATE = 0.0005; // per cycle

    LeadAcidBattery()
        : soc(1.0), temperature(AMBIENT_TEMP),
          sulphationIndex(0.0), cycleCount(0), capacityFactor(1.0) {}

    // Draw current from battery, returns actual power delivered (W)
    double draw(double requestedW, double dt) {
        double current = requestedW / NOMINAL_VOLTAGE;

        // Peukert effect: effective capacity reduces at high current
        double peukertCurrent = std::pow(current / 20.0, PEUKERT_N) * 20.0;
        double capacityAh = NOMINAL_CAPACITY * capacityFactor;

        // SOC drop
        double dsoc = -(peukertCurrent * dt / 3600.0) / capacityAh;
        soc = std::max(0.0, soc + dsoc);

        // Heating: P_heat = I²R
        double heatW = current * current * INTERNAL_R;
        double dtTemp = (heatW - 0.5 * (temperature - AMBIENT_TEMP)) * dt / THERMAL_MASS;
        temperature += dtTemp;

        // Sulphation increases with high current discharge
        sulphationIndex += SULPH_RATE * peukertCurrent * dt / 3600.0;
        sulphationIndex = std::min(1.0, sulphationIndex);

        // Capacity degrades with sulphation
        capacityFactor = 1.0 - (0.6 * sulphationIndex);

        return requestedW * (soc > 0.05 ? 1.0 : 0.0);
    }

    // Receive charge from regen (watts), returns watts accepted
    double charge(double regenW, double dt) {
        double current = regenW / NOMINAL_VOLTAGE;
        double terminalV = NOMINAL_VOLTAGE + current * INTERNAL_R;

        // Lead-acid cannot accept fast charging — gassing threshold
        bool gassing = terminalV > GASSING_VOLTAGE || current > MAX_CHARGE_RATE * NOMINAL_CAPACITY;
        if (gassing) {
            // Clamp to max safe charge rate
            current = MAX_CHARGE_RATE * NOMINAL_CAPACITY;
            regenW = current * NOMINAL_VOLTAGE;
        }

        double capacityAh = NOMINAL_CAPACITY * capacityFactor;
        double dsoc = (current * dt / 3600.0) / capacityAh;
        soc = std::min(1.0, soc + dsoc);

        // Heating during charge
        double heatW = current * current * INTERNAL_R;
        temperature += (heatW - 0.5 * (temperature - AMBIENT_TEMP)) * dt / THERMAL_MASS;

        if (!gassing) cycleCount += dsoc * 0.5;

        return regenW;
    }

    BatteryState getState() const {
        double v = NOMINAL_VOLTAGE * (0.85 + 0.15 * soc) - (0.0 * INTERNAL_R);
        double estLife = 18.0 * capacityFactor * (1.0 - sulphationIndex * 0.5);
        bool gassing = temperature > 45.0 || soc > 0.95;
        return {
            soc, v, 0.0, temperature,
            sulphationIndex, cycleCount,
            NOMINAL_CAPACITY * capacityFactor,
            estLife, gassing
        };
    }

    double getSOC() const { return soc; }
    double getSulphation() const { return sulphationIndex; }

private:
    double soc;
    double temperature;
    double sulphationIndex;
    double cycleCount;
    double capacityFactor;
};
