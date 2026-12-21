import { lessonVideoEmbed } from "@/lib/platform/lessonVideoEmbed";
import { safeHttpsUrl } from "@/lib/platform/safeHttpsUrl";

export function LessonVideoPlayer({ title, url }: { title: string; url: string }) {
  const link = safeHttpsUrl(url);
  if (!link) return null;
  const embed = lessonVideoEmbed(link);
  const directVideo = /\.(mp4|webm|ogg)$/i.test(new URL(link).pathname);
  return <article className="space-y-3 rounded-2xl border border-black/10 p-4 dark:border-white/10">
    <h3 className="font-bold">{title}</h3>
    {embed && <iframe src={embed} title={title} loading="lazy" allowFullScreen
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      className="aspect-video w-full rounded-xl border-0" />}
    {!embed && directVideo && <video src={link} controls preload="none" className="aspect-video w-full rounded-xl" />}
    {!embed && !directVideo && <p className="text-sm">This video is available on its provider’s site.</p>}
    <a href={link} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold underline underline-offset-4">Watch on provider’s site ↗</a>
  </article>;
}
