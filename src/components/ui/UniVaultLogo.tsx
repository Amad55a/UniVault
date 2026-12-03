type LogoVariant =
  | 'symbol-color'
  | 'symbol-black'
  | 'symbol-white'
  | 'horizontal-color'
  | 'horizontal-black'
  | 'horizontal-white'
  | 'stacked-color'
  | 'stacked-black'
  | 'stacked-white'
  | 'app-icon'
  | 'favicon'

type UniVaultLogoProps = {
  variant: LogoVariant
  width?: number | string
  height?: number | string
  className?: string
  alt?: string
}

const logoPaths: Record<LogoVariant, string> = {
  'symbol-color': '/images/brand/01_standalone_symbol_color.png',
  'symbol-black': '/images/brand/02_standalone_symbol_black.png',
  'symbol-white': '/images/brand/03_standalone_symbol_white.png',
  'horizontal-color': '/images/brand/04_primary_horizontal_color.png',
  'horizontal-black': '/images/brand/05_primary_horizontal_black.png',
  'horizontal-white': '/images/brand/06_primary_horizontal_white.png',
  'stacked-color': '/images/brand/07_stacked_logo_color.png',
  'stacked-black': '/images/brand/08_stacked_logo_black.png',
  'stacked-white': '/images/brand/09_stacked_logo_white.png',
  'app-icon': '/images/brand/10_app_icon_1024.png',
  favicon: '/images/brand/11_favicon_64.png',
}

export function UniVaultLogo({
  variant,
  width,
  height,
  className = '',
  alt = 'UniVault',
}: UniVaultLogoProps) {
  return (
    <img
      src={logoPaths[variant]}
      alt={alt}
      width={width}
      height={height}
      className={`block object-contain ${className}`}
      draggable={false}
    />
  )
}
