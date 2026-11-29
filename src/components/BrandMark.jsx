import brandLogo from "../../assets/brand-logo.png";

export default function BrandMark({ size = "md" }) {
  const isLg = size === "lg";
  return (
    <div className="inline-flex items-center gap-3 select-none">
      <img
        src={brandLogo}
        alt="KATALIS"
        className={isLg ? "h-10 w-10 rounded-md object-contain" : "h-8 w-8 rounded-md object-contain"}
      />
      <div className="flex items-baseline gap-2">
        <span
          className={
            isLg
              ? "text-3xl font-extrabold tracking-tight text-primary leading-none"
              : "text-2xl font-extrabold tracking-tight text-primary leading-none"
          }
        >
          KATALIS
        </span>
        <span className="inline-flex items-center rounded bg-muted border border-border px-1.5 py-0.5 text-[11px] font-medium text-secondary leading-none">
          PORTAL HUB
        </span>
      </div>
    </div>
  );
}
