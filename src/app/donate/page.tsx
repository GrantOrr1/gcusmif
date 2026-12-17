export const metadata = {
  title: "Donate | Student Managed Investment Fund",
};

export default function DonatePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="animate-fade-in-down mx-auto w-full max-w-xs text-center">
        <hr className="border-border" />
        <h1 className="py-4 text-2xl font-bold text-foreground">Donate</h1>
        <hr className="border-border" />
      </div>
      <p className="animate-fade-in-down mx-auto mt-6 max-w-2xl text-center text-sm leading-relaxed text-muted [animation-delay:150ms]">
        Donating supports Student Analysts in GCU&apos;s Student Managed Investment
        Fund tackle key initiatives, improving quality of life, and continually
        compounding returns for our investors. For clarity among those that wish
        to donate, donations are not investments, and cannot be reimbursed or
        yield returns.
      </p>

      <div className="animate-grow-down mx-auto mt-8 w-fit max-w-[515px] rounded-lg border border-border bg-surface px-[28px] py-[14px] text-center [animation-delay:300ms]">
        <h2 className="text-[21px] font-bold text-foreground">Donated Funds</h2>
        <hr className="mt-2 border-border" />
        <p className="mt-2 text-[16px] text-muted">
          Donations are currently supporting five goals
        </p>
      </div>

      <div className="mx-auto max-w-[994px]">
        <svg
          viewBox="0 0 100 36"
          preserveAspectRatio="none"
          className="h-[41px] w-full text-border"
        >
          <line
            x1="50"
            y1="0"
            x2="50"
            y2="18"
            stroke="currentColor"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
            className="animate-draw-line [animation-delay:450ms]"
          />
          <path
            d="M50,18 H15 Q10,18 10,25.5 V36"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
            className="animate-draw-line [animation-delay:700ms]"
          />
          <path
            d="M50,18 H35 Q30,18 30,25.5 V36"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
            className="animate-draw-line [animation-delay:650ms]"
          />
          <line
            x1="50"
            y1="18"
            x2="50"
            y2="36"
            stroke="currentColor"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
            className="animate-draw-line [animation-delay:600ms]"
          />
          <path
            d="M50,18 H65 Q70,18 70,25.5 V36"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
            className="animate-draw-line [animation-delay:650ms]"
          />
          <path
            d="M50,18 H85 Q90,18 90,25.5 V36"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
            className="animate-draw-line [animation-delay:700ms]"
          />
        </svg>

        <div className="grid grid-cols-5 gap-[18px]">
          <div className="animate-grow-down flex flex-col rounded-lg border border-border bg-surface px-[18px] pt-[18px] pb-[14px] [animation-delay:700ms]">
            <p className="pb-2 text-center text-[16px] font-semibold text-foreground">Claude Pro</p>
            <hr className="border-border" />
            <p className="mb-2 mt-2 text-center text-[14px] leading-relaxed text-muted">
              Subsidizing Claude Pro for every Student Analyst, supports the
              team&apos;s ability to conduct higher quality research, producing
              higher returns
            </p>
            <hr className="mt-auto border-border" />
            <p className="mt-2 flex min-h-[59px] items-center justify-center text-center text-[13px] text-muted">
              ~$240 provides Claude Pro to one Analyst for a year
            </p>
          </div>
          <div className="animate-grow-down flex flex-col rounded-lg border border-border bg-surface px-[18px] pt-[18px] pb-[14px] [animation-delay:650ms]">
            <p className="pb-2 text-center text-[16px] font-semibold text-foreground">Quarterzips</p>
            <hr className="border-border" />
            <p className="mb-2 mt-2 text-center text-[14px] leading-relaxed text-muted">
              Ordering professionally made SMIF quarterzips that will be
              proudly worn by our hardworking Student Analysts
            </p>
            <hr className="mt-auto border-border" />
            <p className="mt-2 flex min-h-[59px] items-center justify-center text-center text-[13px] text-muted">
              ~$80 provides a quarterzip to one Analyst
            </p>
          </div>
          <div className="animate-grow-down flex flex-col rounded-lg border border-border bg-surface px-[18px] pt-[18px] pb-[14px] [animation-delay:600ms]">
            <p className="pb-2 text-center text-[16px] font-semibold text-foreground">Club Events</p>
            <hr className="border-border" />
            <p className="mb-2 mt-2 text-center text-[14px] leading-relaxed text-muted">
              Host events and panels with guest speakers across the financial
              industry, supporting Student Analysts on their career path&apos;s
              and furthering education
            </p>
            <hr className="mt-auto border-border" />
            <p className="mt-2 flex min-h-[59px] items-center justify-center text-center text-[13px] text-muted">
              ~$750 hosts one large panel
            </p>
          </div>
          <div className="animate-grow-down flex flex-col rounded-lg border border-border bg-surface px-[18px] pt-[18px] pb-[14px] [animation-delay:650ms]">
            <p className="pb-2 text-center text-[16px] font-semibold text-foreground">Web Hosting</p>
            <hr className="border-border" />
            <p className="mb-2 mt-2 text-center text-[14px] leading-relaxed text-muted">
              Continually host the SMIF website, showcasing our research
              reports, portfolio holdings, and back end tools that enable our
              Student Analysts
            </p>
            <hr className="mt-auto border-border" />
            <p className="mt-2 flex min-h-[59px] items-center justify-center text-center text-[13px] text-muted">
              ~$25 hosts the website for one month
            </p>
          </div>
          <div className="animate-grow-down flex flex-col rounded-lg border border-border bg-surface px-[18px] pt-[18px] pb-[14px] [animation-delay:700ms]">
            <p className="pb-2 text-center text-[16px] font-semibold text-foreground">The Economist</p>
            <hr className="border-border" />
            <p className="mb-2 mt-2 text-center text-[14px] leading-relaxed text-muted">
              Subscribing our Student Analysts to The Economist, keeps the team
              informed on global markets, macroeconomic trends, and
              international business developments
            </p>
            <hr className="mt-auto border-border" />
            <p className="mt-2 flex min-h-[59px] items-center justify-center text-center text-[13px] text-muted">
              ~$72.50 subscribes one Analyst for a year
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
