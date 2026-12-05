/**
 * SMIF wordmark: the original serif "SMIF" lettering with the same
 * purple-to-green shimmer as the page titles (`.text-shimmer`), and a thin
 * gradient rule underneath. No tile or background.
 */
export default function SmifLogo({ className = "" }: { className?: string }) {
  return (
    <span
      role="img"
      aria-label="SMIF — Student Managed Investment Fund, Grand Canyon University"
      className={`inline-flex flex-col items-center ${className}`}
    >
      <span
        aria-hidden
        className="text-shimmer text-[28px] leading-none tracking-[-0.045em]"
        style={{ fontFamily: '"Times New Roman", Times, Georgia, serif' }}
      >
        SMIF
      </span>
      <span aria-hidden className="smif-logo-rule mt-[3px] h-[2px] w-full rounded-full" />
    </span>
  );
}
