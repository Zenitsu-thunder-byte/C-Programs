import { useEffect, useState } from 'react';

const sizeClasses = {
  catalog: 'h-44',
  detail: 'h-full w-full',
  picker: 'h-24',
  harvest: 'h-28',
  ready: 'h-28',
  thumbnail: 'h-6 w-6',
  growing: 'h-20 w-20',
  game: 'h-24 w-24',
  plot: 'h-32 w-32',
};

export default function SeedArtwork({ seed, variant = 'catalog', className = '' }) {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [seed?.image]);

  if (!seed) return null;

  const imageStyle = seed.imageStyle || 'emoji';
  const isPhoto = imageStyle === 'photo';
  const isTile = imageStyle === 'tile';
  const hasUsableImage = Boolean(seed.image) && !imageFailed;
  const forceEmoji = !hasUsableImage;
  const size = sizeClasses[variant] || sizeClasses.catalog;
  const rounded = ['thumbnail','growing','game'].includes(variant) ? 'rounded-full' : variant === 'plot' ? 'rounded-[30px]' : variant === 'detail' ? 'rounded-[18px]' : 'rounded-[26px]';
  const detailImageClass = variant === 'detail' ? 'object-contain p-2 sm:p-3' : 'object-cover';
  const imageClass = (isPhoto || isTile)
    ? `h-full w-full ${detailImageClass} transition duration-500 group-hover:scale-[1.03]`
    : 'max-h-[76%] max-w-[82%] object-contain drop-shadow-[0_18px_18px_rgba(53,42,25,.18)] transition duration-500 group-hover:scale-[1.03]';
  const frameClass = isTile && hasUsableImage ? 'bg-transparent' : `bg-gradient-to-br ${seed.accent || 'from-emerald-50 to-amber-50'}`;

  return (
    <div className={`group relative grid ${size} place-items-center overflow-hidden ${rounded} ${frameClass} ${className}`}>
      {!isTile && <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-white/55 blur-2xl" />}
      {!isTile && <div className="pointer-events-none absolute -bottom-10 -left-8 h-24 w-24 rounded-full bg-white/35 blur-2xl" />}
      {hasUsableImage && !forceEmoji ? (
        <img
          src={seed.image}
          alt={seed.name}
          className={`relative z-10 ${imageClass}`}
          loading="lazy"
          decoding="async"
          draggable="false"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <div
          className={`seed-emoji-art relative z-10 ${variant === 'thumbnail' ? 'is-thumbnail' : ''} ${variant === 'growing' ? 'is-growing' : ''}`}
          role="img"
          aria-label={seed.name}
        >
          <span className="seed-emoji-shadow" aria-hidden="true" />
          <span className="seed-emoji-stem" aria-hidden="true">{seed.plantEmoji || '🌱'}</span>
          {variant !== 'growing' && variant !== 'game' && <span className="seed-emoji-harvest" aria-hidden="true">{seed.emoji || '🌿'}</span>}
        </div>
      )}
      {hasUsableImage && isPhoto && variant !== 'thumbnail' && variant !== 'growing' && (
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/10 via-transparent to-white/10" />
      )}
    </div>
  );
}
