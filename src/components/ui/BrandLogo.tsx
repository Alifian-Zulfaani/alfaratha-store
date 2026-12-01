interface BrandLogoProps {
  /** Alt text for accessibility */
  alt?: string;
  /** Size preset matching surrounding header/card typography */
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Surface contrast mode: dark surfaces add a crisp cream-white backing */
  surface?: 'light' | 'dark';
  /** Optional extra classes for container alignment */
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['size']>, string> = {
  sm: 'w-8 h-8',
  md: 'w-9 h-9 lg:w-10 lg:h-10',
  lg: 'w-11 h-11',
  xl: 'w-12 h-12',
};

const PIXEL_DIMENSIONS: Record<NonNullable<BrandLogoProps['size']>, number> = {
  sm: 32,
  md: 40,
  lg: 44,
  xl: 48,
};

export function BrandLogo({
  alt = 'Logo Alfaratha Store',
  size = 'md',
  surface = 'light',
  className = '',
}: BrandLogoProps) {
  const dimension = PIXEL_DIMENSIONS[size];
  const frameClass =
    surface === 'dark'
      ? 'bg-[#F8FAF9] p-0.5 border border-white/15'
      : 'bg-transparent';

  return (
    <div
      className={`${SIZE_CLASSES[size]} ${frameClass} flex items-center justify-center shrink-0 select-none ${className}`.trim()}
    >
      <img
        src="/logo-mark.webp"
        alt={alt}
        width={dimension}
        height={dimension}
        decoding="async"
        className="w-full h-full object-contain"
      />
    </div>
  );
}
