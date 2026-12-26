import { useEffect, useRef, useState } from "react";
import { Minus, Plus, Trash2, Upload } from "lucide-react";
import { useAuth } from "@/auth/AuthProvider";
import { supabase } from "@/lib/supabase";
import { FieldError, Window } from "./UI";

type Point = { x: number; y: number };
const origin = { x:0, y:0 };
const invalidFile = "Use a PNG, JPEG or WebP up to 2 MB";
const limit = (n: number, size: number) => Math.min(size, Math.max(-size, n));

export function PictureWindow({ close }: { close: () => void }) {
  const { user, profile, refreshProfile } = useAuth();
  const [source, setSource] = useState(profile?.avatar_url ?? "");
  const [zoom,setZoom] = useState(1);
  const [offset, move] = useState(origin);
  const [photo, setPhoto] = useState<HTMLImageElement>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<Point>();
  useEffect(() => {
    if (!source) return;
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => setPhoto(image);
    image.onerror = () => setError(invalidFile);
    image.src = source;
    return () => {
      image.onload = image.onerror = null;
      if (source.startsWith("blob:")) URL.revokeObjectURL(source);
    };
  },[source]);
  const scale = photo ? 512 * zoom / Math.min(photo.naturalWidth,photo.naturalHeight) : 1;
  const w = (photo?.naturalWidth ?? 512)*scale;
  const h = (photo?.naturalHeight ?? 512)*scale;
  function bounded(p: Point) {
    return { x:limit(p.x,(w-512)/2), y:limit(p.y,(h-512)/2) };
  }
  const {x,y} = bounded(offset);
  useEffect(() => {
    if (photo) {
      const ctx = canvas.current?.getContext("2d");
      ctx?.clearRect(0,0,512,512);
      ctx?.drawImage(photo,256-w/2+x,256-h/2+y,w,h);
    }
  },[photo,w,h,x,y]);

  function choose(file?: File) {
    if (file && (!["image/jpeg","image/webp","image/png"].includes(file.type) || file.size>2097152)) {
      setError(invalidFile);
      return;
    }
    move(origin); setZoom(1); setError(""); setPhoto(undefined);
    setSource(file ? URL.createObjectURL(file) : "");
  }
  async function save() {
    if (!user || !supabase || busy) return;
    setBusy(true);
    const storage = supabase.storage.from("profile-avatars");
    try {
      let url = null;
      if (source) {
        const blob = await new Promise<Blob | null>(resolve => canvas.current!.toBlob(resolve,"image/webp",0.94));
        if (!blob) throw Error();
        const path = user.id + "/" + crypto.randomUUID() + (blob.type === "image/webp" ? ".webp" : ".png");
        const { error } = await storage.upload(path,blob,{contentType:blob.type,cacheControl:"31536000"});
        if (error) throw error;
        url = storage.getPublicUrl(path).data.publicUrl;
      }
      const { error } = await supabase.from("profiles").update({ avatar_url:url }).eq("id",user.id).select("id").single();
      if (error) throw error;
      await refreshProfile();
      close();
    } catch { setError("Couldn’t Save Picture"); setBusy(false); }
  }
  return <Window title="Update Picture" close={() => !busy && close()}>
    <div className="rd-picture">
      {source ? <canvas width={512} height={512} ref={canvas} tabIndex={0} aria-label="Move picture with arrow keys or drag"
        onKeyDown={e => {
          if (!e.key.startsWith("Arrow")) return;
          e.preventDefault();
          move(bounded({ x:x+(e.key==="ArrowLeft"?-8:e.key==="ArrowRight"?8:0),y:y+(e.key==="ArrowUp"?-8:e.key==="ArrowDown"?8:0) }));
        }}
        onPointerDown={e => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x:e.clientX, y:e.clientY };
        }}
        onPointerMove={e => {
          if (!drag.current) return;
          const factor = 512/e.currentTarget.clientWidth;
          move(bounded({ x:x+(e.clientX-drag.current.x)*factor,y:y+(e.clientY-drag.current.y)*factor }));
          drag.current = { x:e.clientX, y:e.clientY };
        }}
        onLostPointerCapture={() => {drag.current=undefined;}} /> :
        <span className="rd-initial">{(profile?.full_name || user?.email || " ")[0].toUpperCase()}</span>}
      {source && <div><Minus size={14} /><input type="range" aria-label="Zoom" min={1} max={4} step={0.01} value={zoom}
        onChange={e => setZoom(e.target.valueAsNumber)} /><Plus size={14} /></div>}
      <div>
        <input hidden type="file" ref={input} accept="image/png,image/jpeg,image/webp" onChange={e => {
          const file = e.target.files?.[0]; if (file) choose(file); e.target.value="";
        }} />
        <button className="pp-btn pp-btn-outline" disabled={busy} onClick={() => input.current?.click()}><Upload size={15} />Choose Picture</button>
        {source && <button className="pp-btn pp-btn-outline" disabled={busy} onClick={() => choose()}><Trash2 size={15} />Remove</button>}
      </div>
      {error && <FieldError>{error}</FieldError>}
    </div>
    <div className="rd-actions"><button className="pp-btn pp-btn-outline" disabled={busy} onClick={close}>Cancel</button>
      <button className="pp-btn pp-btn-primary" disabled={busy || (source ? !photo : !profile?.avatar_url)} onClick={save}>Save Picture</button>
    </div>
  </Window>;
}
