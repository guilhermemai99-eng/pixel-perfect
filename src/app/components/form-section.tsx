import type { ReactNode } from "react";

export function FormSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="form-section">
      <p className="form-section-title">{title}</p>
      {children}
    </section>
  );
}
