"use client";

import { useSettings } from "@/contexts/settings-hook";
import { siteContent } from "@/content/content";
import { UsersIcon } from "@/components/icons/users";
import { FolderCheckIcon } from "@/components/icons/folder-check";
import { FlaskIcon } from "@/components/icons/flask";

type IconComponent = React.ComponentType<{ className?: string; size?: number }>;

const iconMap = {
  experience: UsersIcon,
  projects: FolderCheckIcon,
  technologies: FlaskIcon,
} satisfies Record<string, IconComponent>;

const AboutSection = () => {
  const { t } = useSettings();
  const { about, gitWrapped } = siteContent;

  // Stats display (now fully from content)
  const stats = about.stats.map((stat) => ({
    ...stat,
    icon: iconMap[stat.key as keyof typeof iconMap] || UsersIcon,
  }));

  return (
    <section className="section-padding relative overflow-hidden" id="about">
      <div className="container mx-auto">
        <div className="mb-14 flex flex-col items-center gap-4 text-center reveal-up">
          <h2 className="text-4xl md:text-5xl">
            <span className="text-gradient">{t(about.title)}</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          {/* Image Card */}
          <div className="lg:col-span-2 reveal-up">
            <div className="glass-panel h-full overflow-hidden p-2">
              <div className="relative h-full min-h-72 overflow-hidden rounded-xl bg-linear-to-br from-primary/30 to-accent/30">
                <img
                  alt={t(about.imageAlt)}
                  className="object-cover"
                  decoding="async"
                  fetchPriority="high"
                  sizes="(min-width:1280px) 500px, (min-width:1024px) 400px, (min-width:768px) 900px, 600px"
                  src="/about-me.webp"
                  style={{ blockSize: "100%", inlineSize: "100%", inset: 0, position: "absolute" }}
                />
              </div>
            </div>
          </div>

          {/* Text Card */}
          <div className="lg:col-span-3 reveal-up">
            <div className="glass-panel h-full space-y-6 p-7 md:p-9">
              {about.paragraphs.map((paragraph) => (
                <p className="text-base md:text-lg leading-relaxed" key={`${paragraph.en}-${paragraph.de}`}>
                  {t(paragraph)}
                </p>
              ))}
            </div>
          </div>

          {/* Stats, stacked beside the GitHub Wrapped card once both columns are tall enough to match */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3 lg:col-span-5 xl:col-span-2 xl:grid-cols-1 reveal-up">
            {stats.map((stat) => (
              <div className="glass-panel hover-lift flex items-center gap-4 p-6 xl:py-5" key={stat.key}>
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <stat.icon size={24} />
                </div>
                <div>
                  <span className="block text-3xl font-bold tracking-tight">{t(stat.value)}</span>
                  <span className="text-sm text-muted-foreground">
                    {t(about.labels[stat.key as keyof typeof about.labels])}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* GitHub Wrapped card, framed like the portrait */}
          <div className="w-full max-w-3xl justify-self-center lg:col-span-5 xl:col-span-3 xl:max-w-none reveal-up">
            <a
              className="glass-panel hover-lift flex h-full items-center p-2"
              href={gitWrapped.href}
              rel="noreferrer"
              target="_blank"
            >
              {/* Two images so the card follows the site theme toggle; browsers skip lazy images that are hidden. */}
              <img
                alt={t(gitWrapped.imageAlt)}
                className="block h-auto w-full rounded-xl dark:hidden"
                decoding="async"
                height={630}
                loading="lazy"
                src={gitWrapped.images.light}
                width={1200}
              />
              <img
                alt={t(gitWrapped.imageAlt)}
                className="hidden h-auto w-full rounded-xl dark:block"
                decoding="async"
                height={630}
                loading="lazy"
                src={gitWrapped.images.dark}
                width={1200}
              />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AboutSection;
