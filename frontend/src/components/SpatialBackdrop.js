import React from 'react';

const STARS = [
  { top: '12%', left: '15%', delay: '0s' },
  { top: '26%', left: '82%', delay: '1.2s' },
  { top: '65%', left: '22%', delay: '2.1s' },
  { top: '78%', left: '74%', delay: '0.8s' },
  { top: '44%', left: '91%', delay: '1.7s' },
  { top: '88%', left: '42%', delay: '2.6s' },
];

function SpatialBackdrop({ children }) {
  return (
    <div className="spatial-admin-bg min-h-[calc(100vh-5rem)] text-slate-100 relative overflow-hidden px-4 sm:px-6 pb-8 pt-5">
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="light-streak absolute -top-24 right-1/4 h-[520px] w-[160px] rounded-full bg-gradient-to-b from-sky-400/20 via-indigo-500/10 to-transparent blur-3xl" />
        <div className="light-streak absolute top-1/3 left-1/4 h-[440px] w-[140px] rounded-full bg-gradient-to-b from-cyan-400/15 via-blue-500/10 to-transparent blur-3xl" />
        {STARS.map((s, i) => (
          <span
            key={i}
            className="star-dot absolute h-1 w-1 rounded-full bg-sky-200 shadow-[0_0_8px_rgba(186,230,253,0.9)]"
            style={{ top: s.top, left: s.left, animationDelay: s.delay }}
          />
        ))}
      </div>
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export default SpatialBackdrop;
