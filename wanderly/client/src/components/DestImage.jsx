import { useState } from 'react';

export const slugify = (n = '') => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

// Tries, in order: a real image URL saved in the database, your own photo
// /images/<slug>.jpg, the bundled illustration /images/<slug>.svg, then /images/<category>.svg
export const imageSources = (d) => [
  d.image && !d.image.includes('picsum.photos') ? d.image : null,
  `/images/${slugify(d.name)}.jpg`,
  `/images/${slugify(d.name)}.svg`,
  `/images/${d.category}.svg`,
].filter(Boolean);

export default function DestImage({ d, className }) {
  const srcs = imageSources(d);
  const [i, setI] = useState(0);
  if (i >= srcs.length) return null; // the CSS gradient shows instead
  return <img className={className} src={srcs[i]} alt={d.name} loading="lazy" onError={() => setI(i + 1)} />;
}