import type { DocsVideoData } from "@/lib/docs"

export function DocsVideo({ video }: { video: DocsVideoData }) {
  return (
    <div className="mb-10">
      <p className="mb-3 text-muted-foreground">{video.intro}</p>
      <video
        controls
        playsInline
        preload="none"
        poster={video.poster}
        width={video.width}
        height={video.height}
        aria-label={video.title}
        className="block aspect-video h-auto w-full rounded-lg border border-border bg-black"
      >
        <source src={video.src} type="video/mp4" />
        <a href={video.src}>Download the video</a>
      </video>
      <details className="mt-3 text-sm text-muted-foreground">
        <summary className="cursor-pointer font-medium text-foreground">
          Read the on-screen text
        </summary>
        <ol className="mt-3 list-decimal space-y-1 pl-7">
          {video.transcript.map((line, index) => (
            <li key={index}>{line}</li>
          ))}
        </ol>
      </details>
    </div>
  )
}
