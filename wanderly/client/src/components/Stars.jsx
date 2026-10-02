export default function Stars({ value = 0, onChange, size = 18 }) {
  const stars = [1, 2, 3, 4, 5];
  return (
    <span className="stars" role={onChange ? 'radiogroup' : 'img'} aria-label={`${value} out of 5`}>
      {stars.map((s) => (
        <button
          type="button"
          key={s}
          className={s <= Math.round(value) ? 'on' : ''}
          style={{ fontSize: size }}
          onClick={onChange ? () => onChange(s) : undefined}
          tabIndex={onChange ? 0 : -1}
          disabled={!onChange}
          aria-label={`${s} star${s > 1 ? 's' : ''}`}
        >
          ★
        </button>
      ))}
    </span>
  );
}
