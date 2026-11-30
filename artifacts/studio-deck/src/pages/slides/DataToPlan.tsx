export default function DataToPlan() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-softcyan font-body text-ink">
      <div className="absolute left-[6vw] top-[8vh]">
        <p className="text-[1.5vw] font-semibold tracking-[0.12em] uppercase text-ink2">The workflow</p>
        <h2 className="mt-[1.2vh] text-[3.8vw] font-extrabold tracking-tight">From data to an approved business plan</h2>
      </div>
      <div className="absolute left-[6vw] right-[6vw] top-[36vh] h-[0.4vh] bg-navy/20" />
      <div className="absolute left-[6vw] right-[6vw] top-[33vh] grid grid-cols-4 gap-[2vw]">
        <div>
          <span className="flex w-[4vw] h-[4vw] -mt-[0.6vh] rounded-full bg-navy items-center justify-center text-[1.8vw] font-bold text-cyan">1</span>
          <p className="mt-[3vh] text-[2vw] leading-snug font-medium">Enter and document utility data, with sources and gaps</p>
        </div>
        <div>
          <span className="flex w-[4vw] h-[4vw] -mt-[0.6vh] rounded-full bg-navy items-center justify-center text-[1.8vw] font-bold text-cyan">2</span>
          <p className="mt-[3vh] text-[2vw] leading-snug font-medium">Analyse performance, strategy, finances and tariffs</p>
        </div>
        <div>
          <span className="flex w-[4vw] h-[4vw] -mt-[0.6vh] rounded-full bg-navy items-center justify-center text-[1.8vw] font-bold text-cyan">3</span>
          <p className="mt-[3vh] text-[2vw] leading-snug font-medium">Review and approve each module</p>
        </div>
        <div>
          <span className="flex w-[4vw] h-[4vw] -mt-[0.6vh] rounded-full bg-cyan items-center justify-center text-[1.8vw] font-bold text-navy">4</span>
          <p className="mt-[3vh] text-[2vw] leading-snug font-medium">Generate the business plan as Word, PDF and an executive PowerPoint</p>
        </div>
      </div>
      <div className="absolute left-[6vw] right-[6vw] bottom-[8vh] bg-navy rounded-[0.6vw] px-[2.4vw] py-[3.4vh] flex items-center gap-[2vw]">
        <span className="h-[5vh] w-[0.5vw] bg-lime" />
        <p className="text-[2.4vw] font-bold text-light">Every output traces back to reviewed data and calculation runs</p>
      </div>
    </div>
  );
}
