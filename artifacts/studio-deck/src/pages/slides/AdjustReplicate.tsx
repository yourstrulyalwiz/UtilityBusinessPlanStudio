export default function AdjustReplicate() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-panel font-body text-ink">
      <div className="absolute left-[6vw] top-[8vh]">
        <p className="text-[1.5vw] font-semibold tracking-[0.12em] uppercase text-ink2">After the pilot</p>
        <h2 className="mt-[1.2vh] text-[3.8vw] font-extrabold tracking-tight">Phase 2 — Adjust · Phase 3 — Replicate</h2>
      </div>
      <div className="absolute left-[6vw] right-[6vw] top-[32vh] bottom-[8vh] grid grid-cols-2 gap-[4vw]">
        <div className="flex flex-col">
          <div className="flex items-baseline gap-[1.2vw] pb-[2vh] border-b-[0.5vh] border-lime">
            <span className="font-mono text-[1.6vw] font-bold text-ink2">PHASE 2</span>
            <span className="text-[3.4vw] font-black tracking-tight">Adjust</span>
          </div>
          <p className="mt-[3.4vh] text-[2.1vw] leading-snug" style={{ textWrap: "pretty" }}>Update guidance, indicators and tariff assumptions from pilot lessons</p>
          <p className="mt-[3.4vh] text-[2.1vw] leading-snug">Refine outputs and the review workflow</p>
          <p className="mt-[3.4vh] text-[2.1vw] leading-snug">Confirm security and access settings for real data</p>
        </div>
        <div className="flex flex-col">
          <div className="flex items-baseline gap-[1.2vw] pb-[2vh] border-b-[0.5vh] border-orange">
            <span className="font-mono text-[1.6vw] font-bold text-ink2">PHASE 3</span>
            <span className="text-[3.4vw] font-black tracking-tight">Replicate</span>
          </div>
          <p className="mt-[3.4vh] text-[2.1vw] leading-snug">Onboard additional utilities to the portfolio</p>
          <p className="mt-[3.4vh] text-[2.1vw] leading-snug">Reuse templates, guidance and training materials</p>
          <p className="mt-[3.4vh] text-[2.1vw] leading-snug">Track progress across utilities</p>
        </div>
      </div>
    </div>
  );
}
