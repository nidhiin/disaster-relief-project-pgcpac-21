import { cn } from '@repo/ui/lib/utils';

/** Made-up camps for the drawing: the page is public, so it shows no real records. */
const TENTS = [
  { canvas: '#ff7a59', shade: '#e2603f', flag: '#127a48', label: '88 free', size: 'w-[30%]' },
  { canvas: '#ffc94d', shade: '#eaae24', flag: '#9a5b00', label: '36 free', size: 'w-[34%]' },
  { canvas: '#7c8cff', shade: '#5f70e8', flag: '#c22a20', label: 'Full', size: 'w-[27%]' },
];

/** A tent with a flag saying how much room it has. */
export function Tent({
  canvas,
  shade,
  flag,
  label,
  className,
}: {
  canvas: string;
  shade: string;
  flag: string;
  label: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 220 130" className={cn('h-auto', className)}>
      <path d="M10 126 L80 26 L150 126Z" fill={canvas} />
      <path d="M80 26 L150 126 L106 126Z" fill={shade} />
      <path d="M58 126 L80 78 L102 126Z" fill="#3a2a22" />
      <path d="M166 126V14" stroke="#6b4a32" strokeWidth="4" strokeLinecap="round" />
      <rect x="140" y="6" width="76" height="30" rx="7" fill={flag} />
      <text x="178" y="26" textAnchor="middle" fontSize="15" fontWeight="800" fill="#fff">
        {label}
      </text>
    </svg>
  );
}

function Tree({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 80" className={className}>
      <rect x="26" y="44" width="8" height="34" rx="3" fill="#6b4a32" />
      <circle cx="30" cy="30" r="28" className="fill-[#2f8f63] dark:fill-[#1f5e47]" />
    </svg>
  );
}

/** The river, drawn twice as wide as its window so it can drift without showing an edge. */
function River() {
  const wave = 'q90 -22 180 0 t180 0 '.repeat(6);
  return (
    <svg
      viewBox="0 0 1440 60"
      preserveAspectRatio="none"
      className="block h-[16cqh] w-full overflow-hidden"
    >
      <path d={`M0 24 ${wave}V60H0Z`} className="fill-river motion-safe:animate-river" />
    </svg>
  );
}

export function CampScene() {
  return (
    // Its height follows the window, and everything inside is sized from that height (cqh).
    <div
      role="img"
      aria-label="Drawing of three relief tents beside a river, each with a flag showing its free places"
      className="[container-type:size] relative h-[clamp(12rem,calc(100svh_-_28rem),clamp(18rem,32vw,34rem))] shrink-0"
    >
      <svg viewBox="0 0 20 20" className="absolute top-0 right-[8%] size-[min(24cqh,18cqw)]">
        <circle cx="10" cy="10" r="10" className="fill-sun" />
      </svg>
      <svg
        viewBox="0 0 1440 300"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 h-[78%] w-full"
      >
        <path
          d="M0 140 C260 10 460 90 700 70 C980 40 1180 0 1440 90V300H0Z"
          className="fill-hill-far"
        />
        <path
          d="M0 190 C300 110 560 210 860 160 C1100 120 1300 150 1440 180V300H0Z"
          className="fill-hill-near"
        />
      </svg>
      <Tree className="absolute bottom-[22cqh] left-[3%] h-[min(26cqh,11cqw)]" />
      <Tree className="absolute right-[3%] bottom-[26cqh] h-[min(26cqh,11cqw)]" />
      <div className="absolute inset-x-0 bottom-[11cqh] mx-auto flex w-[min(100%,58rem,270cqh)] items-end justify-center gap-[3%] px-3">
        {TENTS.map(({ size, ...tent }) => (
          <Tent key={tent.label} {...tent} className={size} />
        ))}
      </div>
      <div className="absolute inset-x-0 bottom-0 overflow-hidden">
        <River />
      </div>
    </div>
  );
}
