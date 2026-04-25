import React, { useRef, useState } from 'react';
import { Upload, X, Image as ImageIcon, Loader } from 'lucide-react';
import { supabase } from '../../lib/supabase';

/**
 * ImageUpload — click or drag-and-drop to upload product photos.
 * Uploads to Supabase Storage bucket "product-images".
 * Falls back to object URL preview if storage is unavailable.
 *
 * Props:
 *   value: string[]   — array of image URLs
 *   onChange: (urls: string[]) => void
 *   maxFiles?: number
 */
export default function ImageUpload({ value = [], onChange, maxFiles = 8 }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const uploadFile = async (file) => {
    if (!file.type.startsWith('image/')) return null;
    const ext = file.name.split('.').pop().toLowerCase();
    const path = `products/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
    try {
      const { data, error } = await supabase.storage
        .from('product-images')
        .upload(path, file, { upsert: false, contentType: file.type });
      if (error) throw error;
      const { data: { publicUrl } } = supabase.storage.from('product-images').getPublicUrl(data.path);
      return publicUrl;
    } catch {
      // fallback: local blob URL (preview only, lost on page refresh)
      return URL.createObjectURL(file);
    }
  };

  const handleFiles = async (files) => {
    const toProcess = Array.from(files).slice(0, maxFiles - value.length);
    if (!toProcess.length) return;
    setUploading(true);
    try {
      const urls = await Promise.all(toProcess.map(uploadFile));
      onChange([...value, ...urls.filter(Boolean)]);
    } finally {
      setUploading(false);
    }
  };

  const remove = (url) => onChange(value.filter(u => u !== url));

  return (
    <div className="space-y-3">
      {/* Thumbnail grid */}
      {value.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {value.map((url, i) => (
            <div key={i} className="relative group w-28 h-28 rounded-xl overflow-hidden border-2 border-slate-400 bg-slate-100">
              <img src={url} alt={`Product ${i + 1}`} className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => remove(url)}
                className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
              >
                <X size={20} className="text-white" />
              </button>
              {i === 0 && (
                <span className="absolute bottom-1 left-1 bg-primary-600 text-white text-xs font-bold px-1.5 py-0.5 rounded">
                  Main
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Upload zone */}
      {value.length < maxFiles && (
        <div
          className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
            dragOver
              ? 'border-primary-500 bg-primary-50'
              : 'border-slate-400 hover:border-primary-400 hover:bg-slate-50'
          }`}
          onClick={() => !uploading && inputRef.current?.click()}
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={e => { e.preventDefault(); setDragOver(false); handleFiles(e.dataTransfer.files); }}
        >
          {uploading ? (
            <div className="flex flex-col items-center gap-2">
              <Loader size={28} className="text-primary-500 animate-spin" />
              <p className="text-base font-semibold text-primary-600">Uploading...</p>
            </div>
          ) : (
            <>
              <Upload size={28} className="mx-auto text-slate-400 mb-2" />
              <p className="text-base font-bold text-slate-700">Click or drag photos here</p>
              <p className="text-sm text-slate-500 mt-1">PNG, JPG, WEBP — up to 10MB each · {maxFiles - value.length} slot{maxFiles - value.length !== 1 ? 's' : ''} left</p>
            </>
          )}
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={e => handleFiles(e.target.files)}
          />
        </div>
      )}

      {value.length === 0 && (
        <p className="text-sm text-slate-500">First photo will be used as the main product image.</p>
      )}
    </div>
  );
}
