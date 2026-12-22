interface IconProps {
  className?: string;
}

const base = {
  viewBox: '0 0 24 24',
  'aria-hidden': true,
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/** Marca do app: bola de captura estilizada, usada no cabeçalho e no login. */
export const BrandMark = ({ className = 'h-5 w-5' }: IconProps) => (
  <svg {...base} className={className} strokeWidth={1.9}>
    <circle cx="12" cy="12" r="8.4" />
    <path d="M3.6 12h4.1M16.3 12h4.1" />
    <circle cx="12" cy="12" r="2.5" fill="currentColor" stroke="none" />
  </svg>
);

export const CloseIcon = ({ className = 'h-4 w-4' }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export const PlusIcon = ({ className = 'h-4 w-4' }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const MinusIcon = ({ className = 'h-4 w-4' }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M5 12h14" />
  </svg>
);

export const CheckIcon = ({ className = 'h-4 w-4' }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M5 12.5l4.2 4.2L19 7" />
  </svg>
);

export const AlertIcon = ({ className = 'h-4 w-4' }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M12 4.5l8.5 15h-17l8.5-15z" />
    <path d="M12 10v4.2M12 16.8h.01" />
  </svg>
);

export const ArrowLeftIcon = ({ className = 'h-4 w-4' }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </svg>
);

export const ArrowRightIcon = ({ className = 'h-4 w-4' }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

export const UserIcon = ({ className = 'h-4 w-4' }: IconProps) => (
  <svg {...base} className={className}>
    <circle cx="12" cy="8.2" r="3.4" />
    <path d="M5 20c.7-3.4 3.3-5.4 7-5.4s6.3 2 7 5.4" />
  </svg>
);

export const SearchIcon = ({ className = 'h-4 w-4' }: IconProps) => (
  <svg {...base} className={className}>
    <circle cx="11" cy="11" r="6.3" />
    <path d="M15.6 15.6L20.5 20.5" />
  </svg>
);

export const EyeIcon = ({ className = 'h-4 w-4' }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z" />
    <circle cx="12" cy="12" r="2.8" />
  </svg>
);

export const EyeOffIcon = ({ className = 'h-4 w-4' }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M3 3l18 18" />
    <path d="M10.6 5.2c.5-.1.9-.2 1.4-.2 6 0 9.5 7 9.5 7a17.6 17.6 0 0 1-3.3 4.3M6.5 7.6A16 16 0 0 0 2.5 12s3.5 7 9.5 7c1.5 0 2.8-.3 4-.9" />
    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
  </svg>
);

export const TrashIcon = ({ className = 'h-4 w-4' }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l.8 12.5h9.4L17.5 7M10 11v5M14 11v5" />
  </svg>
);

export const CopyIcon = ({ className = 'h-4 w-4' }: IconProps) => (
  <svg {...base} className={className}>
    <rect x="8.5" y="8.5" width="11" height="11" rx="1.8" />
    <path d="M15.5 8.5V6.3a1.8 1.8 0 0 0-1.8-1.8H6.3a1.8 1.8 0 0 0-1.8 1.8v7.4a1.8 1.8 0 0 0 1.8 1.8h2.2" />
  </svg>
);

export const ClipboardIcon = ({ className = 'h-4 w-4' }: IconProps) => (
  <svg {...base} className={className}>
    <rect x="5" y="4.5" width="14" height="16" rx="1.8" />
    <path d="M9 4.5V3.5h6v1M8.5 9.5h7M8.5 13h7M8.5 16.5h4" />
  </svg>
);

export const HomeIcon = ({ className = 'h-4 w-4' }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M4 11.5L12 4l8 7.5M6.5 10v9h11v-9M10 19v-5h4v5" />
  </svg>
);

export const BoltIcon = ({ className = 'h-4 w-4' }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M13 3L5 13.5h6L10.5 21 19 10.5h-6L13 3z" />
  </svg>
);

export const RefreshIcon = ({ className = 'h-4 w-4' }: IconProps) => (
  <svg {...base} className={className} strokeWidth={2}>
    <path d="M20 6v5h-5" />
    <path d="M4 18v-5h5" />
    <path d="M6.1 9a7 7 0 0 1 11.3-1.9L20 11M4 13l2.6 3.9A7 7 0 0 0 17.9 15" />
  </svg>
);

export const CompareIcon = ({ className = 'h-4 w-4' }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M12 4v16M7 20h10M5 7h14" />
    <path d="M7 7l-3 6a3 3 0 0 0 6 0L7 7zM17 7l-3 6a3 3 0 0 0 6 0l-3-6z" />
  </svg>
);

export const FrequencyIcon = ({ className = 'h-4 w-4' }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M4 20h16M7 16v-5M12 16V7M17 16V8" />
  </svg>
);

export const StarIcon = ({
  filled,
  className = 'h-4 w-4',
}: {
  filled: boolean;
  className?: string;
}) => (
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    fill={filled ? 'currentColor' : 'none'}
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M12 3.6l2.55 5.2 5.75.85-4.15 4.05.98 5.7L12 16.7l-5.13 2.7.98-5.7L3.7 9.65l5.75-.85L12 3.6z" />
  </svg>
);
