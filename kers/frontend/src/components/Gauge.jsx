import React from 'react';

export function Gauge({ value, max, label, unit, color = '#3b82f6', danger = null }) {
    const pct    = Math.min(1, value / max);
    const angle  = -140 + pct * 280; // sweep from -140° to +140°
    const isDanger = danger !== null && value >= danger;

    // Arc path helper
    function polarToXY(angleDeg, r) {
        const rad = (angleDeg - 90) * (Math.PI / 180);
        return { x: 80 + r * Math.cos(rad), y: 80 + r * Math.sin(rad) };
    }

    function arcPath(startAngle, endAngle, r) {
        const s = polarToXY(startAngle, r);
        const e = polarToXY(endAngle, r);
        const large = endAngle - startAngle > 180 ? 1 : 0;
        return `M ${s.x} ${s.y} A ${r} ${r} 0 ${large} 1 ${e.x} ${e.y}`;
    }

    const trackStart = -140 + 90;
    const trackEnd   = 140 + 90;
    const fillEnd    = -140 + 90 + pct * 280;
    const needle     = polarToXY(angle + 90, 52);
    const activeColor = isDanger ? '#ef4444' : color;

    return (
        <div style={{ textAlign: 'center' }}>
            <svg viewBox="0 0 160 120" width="160" height="120">
                {/* Track */}
                <path
                    d={arcPath(trackStart, trackEnd, 60)}
                    fill="none" stroke="#e5e7eb" strokeWidth="10"
                    strokeLinecap="round"
                />
                {/* Fill */}
                {pct > 0 && (
                    <path
                        d={arcPath(trackStart, fillEnd, 60)}
                        fill="none" stroke={activeColor} strokeWidth="10"
                        strokeLinecap="round"
                        style={{ transition: 'all 0.1s ease' }}
                    />
                )}
                {/* Needle */}
                <line
                    x1="80" y1="80"
                    x2={needle.x} y2={needle.y}
                    stroke={activeColor} strokeWidth="2.5"
                    strokeLinecap="round"
                    style={{ transition: 'all 0.1s ease' }}
                />
                <circle cx="80" cy="80" r="5" fill={activeColor} />

                {/* Value */}
                <text x="80" y="105" textAnchor="middle"
                    style={{ fontSize: '18px', fontWeight: '700', fill: activeColor, fontFamily: 'monospace' }}>
                    {value % 1 === 0 ? value : value.toFixed(1)}
                </text>
                <text x="80" y="118" textAnchor="middle"
                    style={{ fontSize: '9px', fill: '#9ca3af', fontFamily: 'sans-serif' }}>
                    {unit}
                </text>
            </svg>
            <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '-4px', fontWeight: 500 }}>
                {label}
            </div>
        </div>
    );
}

export function StatCard({ label, value, unit, color = '#111827', sub = null }) {
    return (
        <div style={{
            background: '#fff',
            border: '1px solid #e5e7eb',
            borderRadius: '12px',
            padding: '16px',
            minWidth: '120px',
        }}>
            <div style={{ fontSize: '11px', color: '#9ca3af', fontWeight: 500, marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {label}
            </div>
            <div style={{ fontSize: '22px', fontWeight: '700', color, fontFamily: 'monospace' }}>
                {typeof value === 'number' ? (value % 1 === 0 ? value : value.toFixed(1)) : value}
                <span style={{ fontSize: '13px', fontWeight: 400, color: '#9ca3af', marginLeft: '3px' }}>{unit}</span>
            </div>
            {sub && <div style={{ fontSize: '11px', color: '#9ca3af', marginTop: '2px' }}>{sub}</div>}
        </div>
    );
}

export function PhaseBadge({ phase }) {
    const colors = {
        Accelerating: { bg: '#fef3c7', text: '#b45309' },
        Cruising:     { bg: '#d1fae5', text: '#065f46' },
        Braking:      { bg: '#fee2e2', text: '#b91c1c' },
        Stopped:      { bg: '#f3f4f6', text: '#374151' },
    };
    const c = colors[phase] || colors.Stopped;
    return (
        <span style={{
            background: c.bg, color: c.text,
            padding: '3px 10px', borderRadius: '999px',
            fontSize: '12px', fontWeight: 600,
        }}>
            {phase || 'Stopped'}
        </span>
    );
}
