export default function Pilot() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-panel font-body text-ink">
      <div className="absolute left-0 top-0 bottom-0 w-[36vw] bg-cyan px-[6vw] py-[8vh] flex flex-col">
        <p className="font-mono text-[1.6vw] font-bold text-navy">PHASE 1</p>
        <h2 className="mt-[1.2vh] text-[4.4vw] leading-none font-black tracking-tight text-navy">Pilot</h2>
        <p className="mt-auto text-[8vw] leading-[0.9] font-black tracking-tighter text-navy">Q1</p>
        <p className="text-[8vw] leading-[0.9] font-black tracking-tighter text-navy">2027</p>
      </div>
      <div className="absolute left-[42vw] right-[6vw] top-[8vh]">
        <h2 className="text-[3.8vw] font-extrabold tracking-tight">Phase 1 — Pilot (Q1 2027)</h2>
      </div>
      <div className="absolute left-[42vw] right-[6vw] top-[26vh] flex flex-col">
        <div className="flex items-center gap-[1.6vw] py-[2.2vh] border-t border-border"><span className="font-mono text-[1.6vw] font-bold text-ink2 w-[2.4vw]">01</span><p className="text-[2.1vw] font-medium">Select pilot utility and confirm focal point</p></div>
        <div className="flex items-center gap-[1.6vw] py-[2.2vh] border-t border-border"><span className="font-mono text-[1.6vw] font-bold text-ink2 w-[2.4vw]">02</span><p className="text-[2.1vw] font-medium">Onboard users and assign roles</p></div>
        <div className="flex items-center gap-[1.6vw] py-[2.2vh] border-t border-border"><span className="font-mono text-[1.6vw] font-bold text-ink2 w-[2.4vw]">03</span><p className="text-[2.1vw] font-medium">Load and validate baseline data</p></div>
        <div className="flex items-center gap-[1.6vw] py-[2.2vh] border-t border-border"><span className="font-mono text-[1.6vw] font-bold text-ink2 w-[2.4vw]">04</span><p className="text-[2.1vw] font-medium">Complete the eight modules with WB support</p></div>
        <div className="flex items-center gap-[1.6vw] py-[2.2vh] border-t border-border"><span className="font-mono text-[1.6vw] font-bold text-ink2 w-[2.4vw]">05</span><p className="text-[2.1vw] font-medium">Produce a first reviewed business plan</p></div>
        <div className="flex items-center gap-[1.6vw] py-[2.2vh] border-y border-border"><span className="font-mono text-[1.6vw] font-bold text-ink2 w-[2.4vw]">06</span><p className="text-[2.1vw] font-medium">Record feedback on usability, data and outputs</p></div>
      </div>
    </div>
  );
}
