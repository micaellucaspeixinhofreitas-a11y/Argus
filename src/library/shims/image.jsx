// next/image, next/link e next-themes: versões mínimas, só para os componentes originais rodarem fora do Next.js
export default function Image({ fill, priority, quality, placeholder, blurDataURL, unoptimized, loader, src, ...props }) {
  return <img {...props} src={src?.src || src} style={fill ? { position: 'absolute', inset: 0, width: '100%', height: '100%', ...props.style } : props.style} />
}
