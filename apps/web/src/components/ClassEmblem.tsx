import type { ClassDef } from '@wow-rl/shared';

interface ClassEmblemProps {
  iconKey: ClassDef['iconKey'];
  colorHex: string;
  size?: number;
}

/**
 * 原创矢量职业徽章（致敬魔兽经典职业符号与颜色，零外部素材依赖）
 */
export function ClassEmblem({ iconKey, colorHex, size = 20 }: ClassEmblemProps) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-sm border border-black/80 bg-[#12161e] shadow-inner"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 20 20"
        width={size - 3}
        height={size - 3}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {iconKey === 'rogue' && (
          <>
            <path d="M4 16L15 5" stroke="#4ade80" strokeWidth="2.1" strokeLinecap="round" />
            <path d="M16 16L5 5" stroke={colorHex} strokeWidth="2.1" strokeLinecap="round" />
            <circle cx="10" cy="10" r="1.5" fill="#bbf7d0" />
          </>
        )}
        {iconKey === 'warrior' && (
          <>
            <path d="M4 16L15 4" stroke="#e2e8f0" strokeWidth="2.3" strokeLinecap="round" />
            <path d="M5 11L9 15" stroke={colorHex} strokeWidth="2.2" strokeLinecap="round" />
          </>
        )}
        {iconKey === 'paladin' && (
          <>
            <rect x="6" y="3" width="8" height="5" rx="1" fill={colorHex} />
            <path d="M10 8V17" stroke="#facc15" strokeWidth="2.4" strokeLinecap="round" />
          </>
        )}
        {iconKey === 'warlock' && (
          <>
            <circle cx="10" cy="10" r="5.5" stroke={colorHex} strokeWidth="2" />
            <path d="M10 4.5V15.5M5.5 12.5L14.5 7.5" stroke="#c4b5fd" strokeWidth="1.5" />
          </>
        )}
        {iconKey === 'hunter' && (
          <>
            <path d="M6 4C11 5.5 11 14.5 6 16" stroke={colorHex} strokeWidth="2" strokeLinecap="round" />
            <path d="M5 10H16M13 7.5L16 10L13 12.5" stroke="#fef08a" strokeWidth="1.6" strokeLinecap="round" />
          </>
        )}
        {iconKey === 'shaman' && (
          <>
            <path d="M11 3L5.5 11H10.5L9 17L15 9H10L11 3Z" fill={colorHex} stroke="#93c5fd" strokeWidth="0.9" />
          </>
        )}
        {iconKey === 'druid' && (
          <>
            <path d="M5 14C6 9 9 6 15 5C14 11 11 14 5 14Z" fill={colorHex} />
            <path d="M5 15L12 8" stroke="#fef3c7" strokeWidth="1.3" strokeLinecap="round" />
          </>
        )}
        {iconKey === 'mage' && (
          <>
            <path d="M10 3L11.8 8.2L17 10L11.8 11.8L10 17L8.2 11.8L3 10L8.2 8.2L10 3Z" fill={colorHex} />
          </>
        )}
        {iconKey === 'priest' && (
          <>
            <path d="M10 3.5V16.5M5 8.5H15" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="10" cy="8.5" r="2" fill="#fde68a" />
          </>
        )}
      </svg>
    </span>
  );
}
