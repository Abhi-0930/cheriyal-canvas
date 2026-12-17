import Image from "next/image";

export function CheriyalLogo({
  size = 64,
  className = "",
  priority = false,
}: {
  size?: number;
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src="/images/cheriyal-logo.png"
      alt="Cheriyal Canvas"
      width={size}
      height={size}
      priority={priority}
      className={`rounded-full object-contain ${className}`}
    />
  );
}

export function LotusDivider() {
  return (
    <div className="my-5 flex items-center justify-center gap-3" aria-hidden="true">
      <div className="h-px flex-1 bg-ochre/65" />
      <svg viewBox="0 0 36 22" fill="none" className="h-4 w-7 shrink-0">
        <path
          d="M18 2C20.2 7.5 20.8 11.5 18 17C15.2 11.5 15.8 7.5 18 2Z"
          fill="#D6A64F"
          fillOpacity="0.45"
          stroke="#D6A64F"
          strokeWidth="1.3"
        />
        <path
          d="M18 17C21.5 12 25.5 9.5 30 9.5C27.5 14 23.5 17 18 17Z"
          fill="#D6A64F"
          fillOpacity="0.3"
          stroke="#D6A64F"
          strokeWidth="1.2"
        />
        <path
          d="M18 17C14.5 12 10.5 9.5 6 9.5C8.5 14 12.5 17 18 17Z"
          fill="#D6A64F"
          fillOpacity="0.3"
          stroke="#D6A64F"
          strokeWidth="1.2"
        />
      </svg>
      <div className="h-px flex-1 bg-ochre/65" />
    </div>
  );
}

export function BotanicalCorner({
  className = "",
  flip = false,
}: {
  className?: string;
  flip?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 120 90"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${flip ? "-scale-x-100" : ""} ${className}`}
      aria-hidden="true"
    >
      <path
        d="M8 78C24 64 42 50 68 38C82 32 95 29 108 28"
        stroke="#52634A"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M28 63C24 52 27 42 35 37C39 46 36 56 28 63Z"
        fill="#52634A"
        fillOpacity="0.78"
      />
      <path
        d="M49 48C48 37 54 28 63 25C65 35 59 44 49 48Z"
        fill="#52634A"
        fillOpacity="0.7"
      />
      <path
        d="M38 59C49 58 58 63 62 72C51 74 42 68 38 59Z"
        fill="#52634A"
        fillOpacity="0.6"
      />
      <path
        d="M72 37C75 27 83 22 92 22C90 31 82 37 72 37Z"
        fill="#D6A64F"
        fillOpacity="0.65"
      />
      <circle cx="96" cy="24" r="5" fill="#9B3D2F" fillOpacity="0.85" />
      <circle cx="104" cy="20" r="3.5" fill="#D6A64F" />
      <circle cx="92" cy="16" r="3.5" fill="#D6A64F" />
      <circle cx="96" cy="24" r="2" fill="#F8F0E3" />
    </svg>
  );
}
