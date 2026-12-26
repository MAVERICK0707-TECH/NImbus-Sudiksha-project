/**
 * Subtle architectural blueprint backdrop (dot + major grid with a soft
 * top-right teal radial atmosphere). Distinct from ASCII/terminal motifs.
 */
export function AmbientGrid() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="absolute inset-0 bp-grid opacity-80" />
      <div
        className="absolute -top-40 right-[-10%] h-[520px] w-[520px] rounded-full opacity-20 blur-3xl"
        style={{
          background: 'radial-gradient(circle, rgba(45,212,191,0.55) 0%, rgba(9,11,15,0) 70%)',
        }}
      />
      <div
        className="absolute bottom-[-220px] left-[8%] h-[420px] w-[420px] rounded-full opacity-15 blur-3xl"
        style={{
          background: 'radial-gradient(circle, rgba(56,189,248,0.4) 0%, rgba(9,11,15,0) 72%)',
        }}
      />
    </div>
  );
}
