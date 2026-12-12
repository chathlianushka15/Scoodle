// Reusable page heading with a mirrored sticker on each side
export default function PageHead({ title, sub, left = 'sticker1', right = 'sticker2' }) {
  const stk = (name, cls) => (
    <img
      className={`ph-stk ${cls}`}
      src={`/stickers/${name}.png`}
      alt=""
      onError={(e) => { e.currentTarget.style.display = 'none'; }}
    />
  );
  return (
    <section className="page-head ph">
      {stk(left, 'ph-l')}
      <div>
        <h1>{title}</h1>
        {sub && <p className="muted">{sub}</p>}
      </div>
      {stk(right, 'ph-r')}
    </section>
  );
}