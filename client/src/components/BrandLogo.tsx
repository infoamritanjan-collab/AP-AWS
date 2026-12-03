export function BrandLogo({
  variant = 'dark',
  showSubtitle = false,
}: {
  variant?: 'dark' | 'light';
  showSubtitle?: boolean;
}) {
  const textColor = variant === 'light' ? '#F4F2EC' : '#152220';
  const subColor = variant === 'light' ? '#A9B8B4' : '#5E6E6B';

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6875rem' }}>
      <svg
        width="36"
        height="36"
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        style={{ flexShrink: 0 }}
      >
        <rect
          x="1"
          y="1"
          width="34"
          height="34"
          rx="9"
          fill="#132623"
          stroke={variant === 'light' ? 'rgba(255,255,255,0.2)' : '#132623'}
          strokeWidth="1.5"
        />
        <path
          d="M7 24.5C12.5 23 19.5 19.5 26 11"
          stroke="#1A6B5C"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M27.5 8.5L13.5 14.5L18.5 17.5L21.5 22.5L27.5 8.5Z"
          fill="#C85525"
        />
      </svg>
      <div>
        <div
          style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 700,
            fontSize: '1.2rem',
            letterSpacing: '-0.02em',
            lineHeight: 1.1,
            color: textColor,
          }}
        >
          CareerPilot
        </div>
        {showSubtitle && (
          <div
            style={{
              fontSize: '0.65rem',
              fontWeight: 700,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: subColor,
              marginTop: '2px',
            }}
          >
            Career Intelligence
          </div>
        )}
      </div>
    </div>
  );
}
