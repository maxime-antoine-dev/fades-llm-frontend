interface PlaceholderPageProps {
  title: string;
}

export default function PlaceholderPage({ title }: PlaceholderPageProps) {
  return (
    <section className="page">
      <h1 className="title">{title}</h1>
      <p className="muted">Coming soon.</p>
    </section>
  );
}
