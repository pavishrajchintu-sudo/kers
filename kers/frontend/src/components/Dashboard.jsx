import React from 'react';
import {
    LineChart, Line, AreaChart, Area,
    XAxis, YAxis, CartesianGrid, Tooltip,
    ResponsiveContainer, Legend
} from 'recharts';
import { useKERS } from '../hooks/useKERS';
import { Gauge, StatCard, PhaseBadge } from './Gauge';

export default function Dashboard() {
    const { frame, running, connected, history, start, stop, reset } = useKERS();

    const fw  = frame?.flywheel;
    const bat = frame?.battery;
    const veh = frame?.vehicle;
    const eco = frame?.economics;

    const roiPct = eco?.roiProgress ?? 0;
    const socColor = bat?.soc < 20 ? '#ef4444' : bat?.soc < 50 ? '#f59e0b' : '#10b981';

    return (
        <div style={{ minHeight: '100vh', background: '#0f172a', color: '#f1f5f9', fontFamily: 'Inter, sans-serif', padding: '0' }}>

            {/* ── Header ── */}
            <div style={{ background: '#1e293b', borderBottom: '1px solid #334155', padding: '14px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: connected ? '#10b981' : '#ef4444', boxShadow: connected ? '0 0 8px #10b981' : 'none' }} />
                    <span style={{ fontWeight: 700, fontSize: '18px', letterSpacing: '-0.3px' }}>KERS Simulation</span>
                    <span style={{ fontSize: '12px', color: '#64748b', background: '#0f172a', padding: '2px 8px', borderRadius: '4px' }}>
                        {connected ? 'Live' : 'Disconnected'}
                    </span>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                    <button onClick={start} disabled={running}
                        style={{ padding: '7px 18px', borderRadius: '8px', border: 'none', background: running ? '#1e293b' : '#10b981', color: running ? '#475569' : '#fff', fontWeight: 600, cursor: running ? 'not-allowed' : 'pointer', fontSize: '13px' }}>
                        ▶ Start
                    </button>
                    <button onClick={stop} disabled={!running}
                        style={{ padding: '7px 18px', borderRadius: '8px', border: 'none', background: !running ? '#1e293b' : '#ef4444', color: !running ? '#475569' : '#fff', fontWeight: 600, cursor: !running ? 'not-allowed' : 'pointer', fontSize: '13px' }}>
                        ■ Stop
                    </button>
                    <button onClick={reset}
                        style={{ padding: '7px 18px', borderRadius: '8px', border: '1px solid #334155', background: 'transparent', color: '#94a3b8', fontWeight: 600, cursor: 'pointer', fontSize: '13px' }}>
                        ↺ Reset
                    </button>
                </div>
            </div>

            <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>

                {/* ── Drive phase + speed ── */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <PhaseBadge phase={veh?.phase} />
                    <span style={{ fontSize: '13px', color: '#64748b' }}>
                        {veh ? `${veh.velocityKmh.toFixed(1)} km/h  ·  ${(veh.distanceTraveled / 1000).toFixed(2)} km` : '—'}
                    </span>
                    {bat?.isGassing && (
                        <span style={{ background: '#7f1d1d', color: '#fca5a5', padding: '3px 10px', borderRadius: '999px', fontSize: '12px', fontWeight: 600 }}>
                            ⚠ Battery Gassing
                        </span>
                    )}
                    <span style={{ fontSize: '12px', color: '#475569', marginLeft: 'auto' }}>
                        Sim time: {eco ? `${eco.simTimeS.toFixed(1)}s` : '—'}
                    </span>
                </div>

                {/* ── Gauges row ── */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '16px', background: '#1e293b', borderRadius: '16px', padding: '20px' }}>
                    <Gauge
                        value={fw ? Math.round(fw.rpm) : 0}
                        max={30000} label="Flywheel RPM" unit="RPM"
                        color="#6366f1"
                    />
                    <Gauge
                        value={bat ? Math.round(bat.soc) : 0}
                        max={100} label="Battery SOC" unit="%"
                        color={socColor} danger={20}
                    />
                    <Gauge
                        value={bat ? Math.round(bat.temperature) : 0}
                        max={80} label="Battery Temp" unit="°C"
                        color="#f59e0b" danger={50}
                    />
                    <Gauge
                        value={fw ? parseFloat(fw.kineticEnergy.toFixed(1)) : 0}
                        max={2000} label="Flywheel KE" unit="J"
                        color="#06b6d4"
                    />
                </div>

                {/* ── Stat cards ── */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px' }}>
                    <StatCard label="Motor Power"   value={veh ? Math.round(veh.motorPower)  : 0} unit="W"  color="#6366f1" />
                    <StatCard label="Regen Power"   value={veh ? Math.round(veh.regenPower)  : 0} unit="W"  color="#10b981" />
                    <StatCard label="Sulphation"    value={bat ? bat.sulphationIndex.toFixed(1) : 0} unit="%" color="#f59e0b" sub="0% = new" />
                    <StatCard label="Est. Life"     value={bat ? bat.estLifeMonths.toFixed(1) : 0} unit="mo" color="#06b6d4" />
                    <StatCard label="Energy Saved"  value={eco ? eco.energySavedKj.toFixed(2) : 0} unit="kJ" color="#10b981" />
                    <StatCard label="Battery Voltage" value={bat ? bat.voltage.toFixed(1) : 0} unit="V" color="#a78bfa" />
                </div>

                {/* ── ROI Progress ── */}
                <div style={{ background: '#1e293b', borderRadius: '16px', padding: '20px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', fontSize: '13px' }}>
                        <span style={{ fontWeight: 600 }}>ROI Progress — ₹15,000 payback</span>
                        <span style={{ color: '#10b981', fontWeight: 700 }}>{roiPct.toFixed(1)}%</span>
                    </div>
                    <div style={{ background: '#0f172a', borderRadius: '999px', height: '12px', overflow: 'hidden' }}>
                        <div style={{
                            width: `${roiPct}%`, height: '100%',
                            background: 'linear-gradient(90deg, #10b981, #06b6d4)',
                            borderRadius: '999px',
                            transition: 'width 0.3s ease'
                        }} />
                    </div>
                    <div style={{ fontSize: '12px', color: '#475569', marginTop: '8px' }}>
                        Battery life extended: +{eco?.batterySavedMonths?.toFixed(2) ?? '0.00'} months
                    </div>
                </div>

                {/* ── Energy chart ── */}
                <div style={{ background: '#1e293b', borderRadius: '16px', padding: '20px' }}>
                    <div style={{ fontWeight: 600, fontSize: '14px', marginBottom: '16px', color: '#94a3b8' }}>
                        Power Flow — Motor vs Regen (W)
                    </div>
                    <ResponsiveContainer width="100%" height={180}>
                        <AreaChart data={history}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                            <XAxis dataKey="t" hide />
                            <YAxis stroke="#475569" tick={{ fontSize: 11, fill: '#475569' }} />
                            <Tooltip
                                contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', fontSize: '12px' }}
                                labelStyle={{ color: '#64748b' }}
                            />
                            <Legend wrapperStyle={{ fontSize: '12px' }} />
                            <Area type="monotone" dataKey="motorPower" name="Motor (W)" stroke="#6366f1" fill="#6366f120" strokeWidth={2} dot={false} />
                            <Area type="monotone" dataKey="regenPower" name="Regen (W)" stroke="#10b981" fill="#10b98120" strokeWidth={2} dot={false} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>

                {/* ── Flywheel RPM + Speed chart ── */}
                <div style={{ background: '#1e293b', borderRadius: '16px', padding: '20px' }}>
                    <div style={{ fontWeight: 600, fontSize: '14px', marginBottom: '16px', color: '#94a3b8' }}>
                        Flywheel RPM + Vehicle Speed
                    </div>
                    <ResponsiveContainer width="100%" height={180}>
                        <LineChart data={history}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#0f172a" />
                            <XAxis dataKey="t" hide />
                            <YAxis yAxisId="rpm" stroke="#475569" tick={{ fontSize: 11, fill: '#475569' }} />
                            <YAxis yAxisId="spd" orientation="right" stroke="#475569" tick={{ fontSize: 11, fill: '#475569' }} />
                            <Tooltip
                                contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', fontSize: '12px' }}
                            />
                            <Legend wrapperStyle={{ fontSize: '12px' }} />
                            <Line yAxisId="rpm" type="monotone" dataKey="rpm" name="RPM" stroke="#06b6d4" strokeWidth={2} dot={false} />
                            <Line yAxisId="spd" type="monotone" dataKey="speed" name="km/h" stroke="#f59e0b" strokeWidth={2} dot={false} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>

                {/* ── Battery health chart ── */}
                <div style={{ background: '#1e293b', borderRadius: '16px', padding: '20px' }}>
                    <div style={{ fontWeight: 600, fontSize: '14px', marginBottom: '16px', color: '#94a3b8' }}>
                        Battery Health — SOC % + Sulphation %
                    </div>
                    <ResponsiveContainer width="100%" height={180}>
                        <LineChart data={history}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#0f172a" />
                            <XAxis dataKey="t" hide />
                            <YAxis stroke="#475569" tick={{ fontSize: 11, fill: '#475569' }} domain={[0, 100]} />
                            <Tooltip
                                contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', fontSize: '12px' }}
                            />
                            <Legend wrapperStyle={{ fontSize: '12px' }} />
                            <Line type="monotone" dataKey="soc"   name="SOC %"        stroke="#10b981" strokeWidth={2} dot={false} />
                            <Line type="monotone" dataKey="sulph"  name="Sulphation %" stroke="#ef4444" strokeWidth={2} dot={false} />
                            <Line type="monotone" dataKey="temp"   name="Temp °C"      stroke="#f59e0b" strokeWidth={1.5} dot={false} strokeDasharray="4 2" />
                        </LineChart>
                    </ResponsiveContainer>
                </div>

            </div>
        </div>
    );
}
