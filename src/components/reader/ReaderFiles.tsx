import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Download, FileText, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { formatAsset } from "@/lib/releaseAssets";
import type { ReleaseAsset } from "@/types";

function Recording({ file, src, index }: { file: ReleaseAsset; src?: string; index: number }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, play] = useState(false);
  const [muted, mute] = useState(false);
  const [elapsed, seek] = useState(0);
  const [duration, length] = useState(0);
  const [failed, fail] = useState(false);
  const id = "audio-" + index;
  const { hash } = useLocation();
  useEffect(() => {
    const jump = () => {
      const [target, seconds] = hash.slice(1).split(":");
      if (target === id && ref.current) {
        ref.current.parentElement?.scrollIntoView({block:"center"});
        if (Number.isFinite(Number(seconds))) ref.current.currentTime = Number(seconds);
      }
    };
    jump();
  }, [src,id,duration,hash]);
  return <div id={id} className="rd-file">
    <audio ref={ref} src={src} preload="metadata" muted={muted}
      onLoadedMetadata={e => length(e.currentTarget.duration)} onTimeUpdate={e => seek(e.currentTarget.currentTime)}
      onPlay={() => play(true)} onPause={() => play(false)} />
    <button className="rd-play" aria-label={(playing ? "Pause " : "Play ")+file.name} disabled={!src}
      onClick={() => {
        if (playing) ref.current?.pause();
        else void ref.current?.play().catch(() => fail(true));
      }}>{playing ? <Pause size={15} /> : <Play size={15} />}</button>
    <div><strong>{file.name}</strong><small>{formatAsset(file).split(" · ").pop()}</small></div>
    <input type="range" min={0} max={duration || 1} value={elapsed} step={0.1} aria-label={"Position in "+file.name}
      onChange={e => { if (ref.current) ref.current.currentTime=e.target.valueAsNumber; }} />
    <button aria-label={muted ? "Unmute" : "Mute"} onClick={() => mute(!muted)}>{muted ? <VolumeX size={17} /> : <Volume2 size={17} />}</button>
    {failed && <a href={src} download={file.name}>Download</a>}
  </div>;
}
export function ReaderFiles({ files, urls }: {files: ReleaseAsset[]; urls: Record<string,string>}) {
  const audio = files.filter(f => f.kind === "audio");
  const docs = files.filter(f => f.kind === "document");
  return <>
    {!!audio.length && <section><h2>Audio</h2>
      {audio.map((file,i) => <Recording key={file.path} index={i} file={file} src={urls[file.path]} />)}
    </section>}
    {!!docs.length && <section><h2>Documents</h2>
      {docs.map((file,i) => {
        const url = urls[file.path];
        return <div key={file.path} id={"document-"+i} className="rd-file">
          <FileText size={20} />
          <div><a href={url} target="_blank" rel="noopener noreferrer">{file.name}</a><small>{formatAsset(file)}</small></div>
          <a href={url && url+"&download="+encodeURIComponent(file.name)} download={file.name} aria-label={"Download "+file.name}><Download size={17} /></a>
        </div>;
      })}
    </section>}
  </>;
}
