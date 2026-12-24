import { SectionHeading } from "@/components/shared/SectionHeading";
import { SiteShell } from "@/components/site/SiteShell";

type InfoPageProps = {
  eyebrow: string;
  title: string;
  description: string;
  sections: Array<{ title: string; points: string[] }>;
};

export const InfoPage = ({ eyebrow, title, description, sections }: InfoPageProps) => (
  <SiteShell>
    <div className="mx-auto w-full max-w-3xl space-y-8 px-6 py-10">
      <SectionHeading eyebrow={eyebrow} title={title} description={description} />
      {sections.map((section) => (
        <section
          key={section.title}
          className="rounded-[var(--radius-lg)] border border-border bg-surface p-6"
        >
          <h3 className="text-lg font-semibold">{section.title}</h3>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-muted">
            {section.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  </SiteShell>
);
