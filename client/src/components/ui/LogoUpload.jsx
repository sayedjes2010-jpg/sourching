import { useRef, useState } from 'react';
import { Camera, X, Loader } from 'lucide-react';
import { supabase } from '../../lib/supabase';

/**
 * LogoUpload — compact circular avatar/logo uploader.
 * Uploads to Supabase Storage bucket "product-images" under logos/ prefix.
 *
 * Props:
 *   value: string        — current image URL (or '')
 *   onChange: (url) => void
 *   initials?: string    — fallback text if no image (e.g. company initial)
 *   size?: number        — circle size in px (default 72)
 */
export default function LogoUpload({ value, onChange, initials = '?', size = 72 }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  const handleFile = async (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    setUploading(true);
    try {
      const ext = file.name.split('.').pop().toLowerCase();
      const path = `logos/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
      const { data, error } = await supabase.storage
        .from('product-images')
        .upload(path, file, { upsert: false, contentType: file.type });
      if (error) throw error;
      const { data: { publicUrl } } = supabase.storage.from('product-images').getPublicUrl(data.path);
      onChange(publicUrl);
    } catch {
      // fallback: local preview
      onChange(URL.createObjectURL(file));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex-shrink-0" style={{ width: size, height: size }}>
      <div
        className="relative rounded-full overflow-hidden border-2 border-slate-200 cursor-pointer group bg-slate-100"
        style={{ width: size, height: size }}
        onClick={() => !uploading && inputRef.current?.click()}
      >
        {value ? (
          <img
            src={value}
            alt=""
            className="w-full h-full object-cover"
            onError={e => { e.target.style.display = 'none'; }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-400 font-bold"
            style={{ fontSize: size * 0.35 }}>
            {initials}
          </div>
        )}

        {/* Overlay on hover */}
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          {uploading
            ? <Loader size={size * 0.3} className="text-white animate-spin" />
            : <Camera size={size * 0.3} className="text-white" />
          }
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={e => handleFile(e.target.files?.[0])}
        />
      </div>

      {value && !uploading && (
        <button
          type="button"
          onClick={() => onChange('')}
          className="mt-1 w-full text-center text-xs text-slate-400 hover:text-red-500 transition-colors flex items-center justify-center gap-0.5"
        >
          <X size={10} /> remove
        </button>
      )}
    </div>
  );
}
