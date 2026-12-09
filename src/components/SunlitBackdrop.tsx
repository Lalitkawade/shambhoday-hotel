export function SunlitBackdrop() {
  return (
    <div aria-hidden="true" className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* Warm Cream, Sage & Terracotta Bokeh Gradient */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 12% 78%, rgba(167, 178, 128, 0.40) 0%, transparent 42%), ' +
            'radial-gradient(circle at 88% 72%, rgba(205, 138, 86, 0.42) 0%, transparent 45%), ' +
            'radial-gradient(circle at 22% 18%, rgba(255, 248, 232, 0.95) 0%, transparent 50%), ' +
            'radial-gradient(circle at 78% 18%, rgba(232, 210, 180, 0.65) 0%, transparent 48%), ' +
            'linear-gradient(135deg, #F7EFE2 0%, #EADBC8 48%, #E2CCB4 100%)',
        }}
      />

      {/* Soft Diagonal Sunlight Shafts */}
      <div
        className="absolute -inset-24 opacity-45"
        style={{
          background:
            'repeating-linear-gradient(118deg, rgba(255,252,245,0.55) 0px, rgba(255,252,245,0.55) 70px, transparent 70px, transparent 175px)',
          filter: 'blur(26px)',
        }}
      />

      {/* Softly Blurred Corner Ambience Orbs */}
      <div className="absolute -bottom-16 -left-16 h-72 w-72 rounded-full bg-[#8D9F64]/30 blur-3xl" />
      <div className="absolute -bottom-12 right-8 h-80 w-80 rounded-full bg-[#B96A3B]/25 blur-3xl" />
      <div className="absolute left-10 top-16 h-56 w-56 rounded-full bg-[#FFFDF8]/70 blur-2xl" />
    </div>
  );
}
