export type ThumbVariant =
  | "ramayana"
  | "hanuman-mask"
  | "village"
  | "krishna"
  | "horse"
  | "dance-mask";

export function ArtworkThumb({ variant }: { variant: ThumbVariant }) {
  switch (variant) {
    case "hanuman-mask":
    case "dance-mask":
      return (
        <div
          className={`flex h-10 w-13 shrink-0 items-center justify-center rounded-lg border border-border ${
            variant === "hanuman-mask" ? "bg-[#F8F0E3]" : "bg-[#9B3D2F]"
          }`}
        >
          <svg viewBox="0 0 40 32" className="h-7 w-9" aria-hidden="true">
            <circle cx="20" cy="16" r="11" fill="#F2AE30" stroke="#3B2118" strokeWidth="1.4" />
            <path d="M12 10C15 5 25 5 28 10" fill="#9B3D2F" stroke="#3B2118" strokeWidth="1.2" />
            <circle cx="16" cy="15" r="1.5" fill="#3B2118" />
            <circle cx="24" cy="15" r="1.5" fill="#3B2118" />
            <path d="M17 21C19 22.5 21 22.5 23 21" stroke="#9B3D2F" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </div>
      );
    case "horse":
      return (
        <div className="flex h-10 w-13 shrink-0 items-center justify-center rounded-lg border border-border bg-[#EFE3D0]">
          <svg viewBox="0 0 44 32" className="h-7 w-10" aria-hidden="true">
            <rect x="2" y="2" width="40" height="28" rx="4" fill="#F8F0E3" stroke="#9B3D2F" strokeWidth="1.4" />
            <path d="M11 22C13 15 19 13 26 14L31 9L34 13L29 19L30 24H25L24 19H16L14 24H11Z" fill="#9B3D2F" />
            <circle cx="29" cy="12" r="1" fill="#F8F0E3" />
          </svg>
        </div>
      );
    default:
      return (
        <div className="flex h-10 w-13 shrink-0 items-center justify-center rounded-lg border border-border bg-[#9B3D2F]">
          <svg viewBox="0 0 44 32" className="h-7 w-10" aria-hidden="true">
            <rect x="2" y="2" width="40" height="28" rx="3" fill="#9B3D2F" stroke="#D6A64F" strokeWidth="1.4" />
            <circle cx="14" cy="15" r="5" fill="#F2AE30" stroke="#3B2118" strokeWidth="1" />
            <circle cx="29" cy="15" r="5" fill="#F2AE30" stroke="#3B2118" strokeWidth="1" />
            <path d="M9 26C10 21 18 21 19 26" fill="#52634A" />
            <path d="M24 26C25 21 33 21 34 26" fill="#D6A64F" />
          </svg>
        </div>
      );
  }
}
