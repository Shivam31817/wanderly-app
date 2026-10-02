import { useState } from 'react';
import { COVER } from '../utils';

/** Destination image with a generated gradient fallback so the UI never looks broken. */
export default function Cover({ dest, tall = false, children }) {
  const [broken, setBroken] = useState(false);
  const [a, b] = COVER[dest.category] || COVER.city;
  const useImg = dest.image && !broken;
  return (
    <div className={`cover ${tall ? 'cover-tall' : ''}`} style={{ background: `linear-gradient(135deg, ${a}, ${b})` }}>
      {useImg && <img src={dest.image} alt={dest.name} loading="lazy" onError={() => setBroken(true)} />}
      {!useImg && <span className="cover-mark" aria-hidden="true">{dest.name}</span>}
      <span className="chip chip-float">{dest.category}</span>
      {children}
    </div>
  );
}
