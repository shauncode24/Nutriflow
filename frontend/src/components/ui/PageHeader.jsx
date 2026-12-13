export default function PageHeader({ title, context, actions }) {
  return (
    <header className="page-title">
      <div>
        <h1>{title}</h1>
        {context && <p>{context}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  );
}
