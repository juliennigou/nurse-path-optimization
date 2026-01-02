const features = [
  "Plan nurse routes",
  "Respect time windows",
  "Balance workloads",
  "Track optimization results"
];

export default function HomePage() {
  return (
    <section className="stack">
      <div>
        <p className="eyebrow">Operations Console</p>
        <h1>Nurse Automation Planner</h1>
        <p className="subtitle">
          Coordinate visits, travel time, and constraints from one dashboard.
        </p>
      </div>
      <div className="panel">
        <h2>Next steps</h2>
        <ul>
          {features.map((feature) => (
            <li key={feature}>{feature}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
