import React, { useEffect, useRef, useState, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from './supabaseClient.js';

import {
  Camera,
  Download,
  Maximize2,
  RotateCcw,
  Share2,
  Trash2,
  User,
  Calendar,
  Trophy,
  Check,
  X,
  ZoomIn,
  Lock,
} from 'lucide-react';
import {
  renderPoster,
  exportPosterDataUrl,
  exportPosterBlob,
  POSTER_WIDTH,
  POSTER_HEIGHT,
} from './utils/posterRenderer.js';

const POSITIONS = ['Forward', 'Goal Keeper', 'Defender'];
const FIXED_BASE_PRICE = '₹10';
const SUPABASE_TABLE = 'members';
const SUPABASE_BUCKET = 'MPL';

const INITIAL_STATE = {
  name: '',
  age: '',
  position: 'Forward',
  photoZoom: 1,
  photoX: 0,
  photoY: 0,
};

function sanitizeFilename(name, ext = 'jpg') {
  const clean = (name || 'MPL-Player')
    .trim()
    .replace(/[^a-zA-Z0-9\s-_]/g, '')
    .replace(/\s+/g, '-')
    .toUpperCase();
  return `${clean || 'MPL-PLAYER'}-AUCTION-POSTER.${ext}`;
}

// Downscale huge mobile camera photos (e.g. 12MP+) so preview & export stay fast and light
function resizePhotoToDataUrl(file, maxDim = 1280) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = (ev) => {
      const src = String(ev.target?.result || '');
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format. Please try a JPG or PNG photo.'));
      img.onload = () => {
        const iw = img.naturalWidth;
        const ih = img.naturalHeight;
        if (!iw || !ih) {
          resolve(src);
          return;
        }
        const scale = Math.min(1, maxDim / Math.max(iw, ih));
        const tw = Math.round(iw * scale);
        const th = Math.round(ih * scale);
        const c = document.createElement('canvas');
        c.width = tw;
        c.height = th;
        const ctx = c.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, tw, th);
        resolve(c.toDataURL('image/jpeg', 0.92));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

export default function App() {
  const [form, setForm] = useState(INITIAL_STATE);
  const [photoSrc, setPhotoSrc] = useState('');
  const [photoName, setPhotoName] = useState('');
  const [logoImg, setLogoImg] = useState(null);
  const [mplLogoImg, setMplLogoImg] = useState(null);
  const [stadiumBgImg, setStadiumBgImg] = useState(null);
  const [photoImg, setPhotoImg] = useState(null);
  const [fontsReady, setFontsReady] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [saveStatus, setSaveStatus] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [previewDataUrl, setPreviewDataUrl] = useState('');
  const [canShareFiles, setCanShareFiles] = useState(false);

  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const dragStateRef = useRef({ active: false, startX: 0, startY: 0, origX: 0, origY: 0 });

  // Strict completion check — Download stays disabled until photo, name, age & position are filled
  const hasPhoto = Boolean(photoSrc && photoImg);
  const hasName = form.name.trim().length > 0;
  const ageNum = Number(form.age);
  const hasAge = form.age.trim().length > 0 && Number.isFinite(ageNum) && ageNum >= 5 && ageNum <= 80;
  const hasPosition = POSITIONS.includes(form.position);
  const isFormComplete = hasPhoto && hasName && hasAge && hasPosition;

  const missingItems = [];
  if (!hasPhoto) missingItems.push('photo');
  if (!hasName) missingItems.push('name');
  if (!hasAge) missingItems.push('age');

  useEffect(() => {
    try {
      const testFile = new File([''], 'test.jpg', { type: 'image/jpeg' });
      setCanShareFiles(Boolean(navigator.canShare && navigator.canShare({ files: [testFile] })));
    } catch {
      setCanShareFiles(false);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    document.fonts.ready.then(() => {
      if (alive) setFontsReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const logo = new Image();
    logo.crossOrigin = 'anonymous';
    logo.onload = () => setLogoImg(logo);
    logo.src = '/uasc-logo.png';

    const mpl = new Image();
    mpl.crossOrigin = 'anonymous';
    mpl.onload = () => setMplLogoImg(mpl);
    mpl.src = '/mpl-logo.png';

    const bg = new Image();
    bg.crossOrigin = 'anonymous';
    bg.onload = () => setStadiumBgImg(bg);
    bg.src = '/stadium-bg.jpg';
  }, []);

  useEffect(() => {
    if (!photoSrc) {
      setPhotoImg(null);
      return;
    }
    const img = new Image();
    img.onload = () => setPhotoImg(img);
    img.src = photoSrc;
  }, [photoSrc]);

  useEffect(() => {
    if (!canvasRef.current) return;
    renderPoster(canvasRef.current, form, { logoImg, mplLogoImg, stadiumBgImg, photoImg });
  }, [form, logoImg, mplLogoImg, stadiumBgImg, photoImg, fontsReady]);

  const loadPhotoFile = useCallback(async (file) => {
    if (!file || !file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file (JPG, PNG, WebP).');
      return;
    }
    setErrorMsg('');
    try {
      const resizedUrl = await resizePhotoToDataUrl(file, 1280);
      setPhotoSrc(resizedUrl);
      setPhotoName(file.name || 'Player Photo');
      setForm((prev) => ({ ...prev, photoZoom: 1, photoX: 0, photoY: 0 }));
    } catch (err) {
      setErrorMsg(err?.message || 'Could not load the selected photo.');
    }
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) loadPhotoFile(file);
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) loadPhotoFile(file);
  };

  const handleClearPhoto = () => {
    setPhotoSrc('');
    setPhotoName('');
    setPhotoImg(null);
    setForm((prev) => ({ ...prev, photoZoom: 1, photoX: 0, photoY: 0 }));
  };

  const handleReset = () => {
    setForm(INITIAL_STATE);
    setPhotoSrc('');
    setPhotoName('');
    setPhotoImg(null);
    setDownloaded(false);
    setSaveStatus('');
    setErrorMsg('');
  };

  const handlePointerDown = (e) => {
    if (!photoImg) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: form.photoX,
      origY: form.photoY,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragStateRef.current.active || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const dx = ((e.clientX - dragStateRef.current.startX) / rect.width) * (POSTER_WIDTH / 260);
    const dy = ((e.clientY - dragStateRef.current.startY) / rect.height) * (POSTER_HEIGHT / 260);
    setForm((prev) => ({
      ...prev,
      photoX: Math.max(-1.2, Math.min(1.2, dragStateRef.current.origX + dx)),
      photoY: Math.max(-1.2, Math.min(1.2, dragStateRef.current.origY + dy)),
    }));
  };

  const handlePointerUp = () => {
    dragStateRef.current.active = false;
  };

  // Upload generated poster to Supabase Storage and insert form row into `members`
  const savePosterToSupabase = async (posterBlob) => {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, message: 'Supabase env keys not configured.' };
    }

    const cleanSlug = (form.name || 'player')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'player';
    const filePath = `${Date.now()}-${cleanSlug}.jpg`;

    const { error: uploadError } = await supabase.storage
      .from(SUPABASE_BUCKET)
      .upload(filePath, posterBlob, {
        contentType: 'image/jpeg',
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) {
      throw new Error(`Storage upload failed (${SUPABASE_BUCKET}): ${uploadError.message}`);
    }

    const { data: urlData } = supabase.storage
      .from(SUPABASE_BUCKET)
      .getPublicUrl(filePath);

    const imageUrl = urlData?.publicUrl || '';

    const { error: insertError } = await supabase.from(SUPABASE_TABLE).insert({
      name: form.name.trim(),
      age: Number(form.age),
      position: form.position,
      image_url: imageUrl,
    });

    if (insertError) {
      throw new Error(`Database save failed (${SUPABASE_TABLE}): ${insertError.message}`);
    }

    return { ok: true, imageUrl };
  };

  const handleDownload = async () => {
    if (!isFormComplete || downloading) return;
    setDownloading(true);
    setErrorMsg('');
    setSaveStatus('');
    try {
      const dataUrl = await exportPosterDataUrl(form, { logoImg, mplLogoImg, stadiumBgImg, photoImg });
      const filename = sanitizeFilename(form.name, 'jpg');

      // 1. Trigger local poster download right away (compact JPEG data URL for mobile compatibility)
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = filename;
      a.rel = 'noopener';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        if (a.parentNode) a.parentNode.removeChild(a);
      }, 250);

      setDownloaded(true);
      setSaveStatus('Saving to Supabase…');

      // 2. Upload the generated poster and save form details in Supabase
      try {
        const posterBlob = await exportPosterBlob(form, { logoImg, mplLogoImg, stadiumBgImg, photoImg });
        if (!posterBlob) throw new Error('Could not prepare poster image for upload.');
        await savePosterToSupabase(posterBlob);
        setSaveStatus('Saved to Supabase ✓');
      } catch (supaErr) {
        setSaveStatus('');
        setErrorMsg(supaErr?.message || 'Poster downloaded, but Supabase save failed.');
      }

      setTimeout(() => {
        setDownloaded(false);
        setSaveStatus('');
      }, 3200);
    } catch (err) {
      setErrorMsg(err?.message || 'Download failed. Try Preview → long-press image to save.');
    } finally {
      setDownloading(false);
    }
  };

  const handleShare = async () => {
    if (!isFormComplete) return;
    setErrorMsg('');
    try {
      const blob = await exportPosterBlob(form, { logoImg, mplLogoImg, stadiumBgImg, photoImg });
      if (!blob) return;
      const file = new File([blob], sanitizeFilename(form.name, 'jpg'), { type: 'image/jpeg' });
      await navigator.share({
        title: `${form.name} — Auction Poster`,
        text: `Manhappetty Premier League • ${form.name} (${form.position})`,
        files: [file],
      });
    } catch (err) {
      if (err && err.name !== 'AbortError') {
        setErrorMsg('Could not open share sheet. Use Download instead.');
      }
    }
  };

  const handleOpenFullscreen = async () => {
    const dataUrl = await exportPosterDataUrl(form, { logoImg, mplLogoImg, stadiumBgImg, photoImg });
    setPreviewDataUrl(dataUrl);
  };

  const handleCloseFullscreen = () => {
    setPreviewDataUrl('');
  };

  return (
    <div className="app-shell">
      {/* Compact Top Bar */}
      <header className="topbar">
        <div className="brand">
          <img src="/uasc-logo.png" alt="UASC Club Logo" className="brand-logo" />
          <div className="brand-text">
            <span className="brand-title">UASC POSTER MAKER</span>
            <span className="brand-sub">Manhappetty Premier League</span>
          </div>
        </div>
        <div className="topbar-actions">
          <button
            type="button"
            className="icon-pill-btn"
            onClick={handleOpenFullscreen}
            title="Full Preview"
            aria-label="Open fullscreen preview"
          >
            <Maximize2 size={13} />
            <span>Preview</span>
          </button>
          <button
            type="button"
            className="icon-pill-btn"
            onClick={handleReset}
            title="Reset fields"
            aria-label="Reset fields"
          >
            <RotateCcw size={13} />
            <span>Reset</span>
          </button>
        </div>
      </header>

      {/* Single-Screen Non-Scrollable Workspace */}
      <main className="workspace">
        {/* Live Vertical 4:5 Poster Preview */}
        <section className="preview-stage" aria-label="Live Poster Preview">
          <div
            className={`canvas-frame ${photoImg ? 'draggable' : ''}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          >
            <canvas ref={canvasRef} className="poster-canvas" />

            {!photoImg && (
              <button
                type="button"
                className="tap-photo-overlay"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Upload player photo"
              >
                <span className="tap-photo-badge">
                  <Camera size={11} />
                  Add Photo
                </span>
              </button>
            )}
          </div>
          <span className="drag-hint">
            {photoImg
              ? 'Drag on the poster to reposition photo • 1080 × 1350 Portrait PNG'
              : `Live 1080 × 1350 Portrait preview • Base price fixed at ${FIXED_BASE_PRICE}`}
          </span>
        </section>

        {/* Compact Dynamic Form Card */}
        <section className="form-card" aria-label="Player Details Form">
          <div className="form-fields">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden-file-input"
              onChange={handleFileChange}
            />

            {/* Larger Photo Upload & Zoom Row */}
            <div
              className={`photo-row ${dragOver ? 'drag-over' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
            >
              <div className="photo-thumb">
                {photoSrc ? <img src={photoSrc} alt="Player preview" /> : <User size={24} />}
              </div>

              <div className="photo-meta">
                <div className="photo-meta-title">
                  {photoSrc ? photoName : 'Player Photo *'}
                </div>
                {photoSrc ? (
                  <div className="zoom-inline">
                    <ZoomIn size={12} color="#ffd966" />
                    <input
                      type="range"
                      min="1"
                      max="2.4"
                      step="0.02"
                      value={form.photoZoom}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, photoZoom: Number(e.target.value) }))
                      }
                      aria-label="Zoom player photo"
                    />
                    <span>{Math.round(form.photoZoom * 100)}%</span>
                  </div>
                ) : (
                  <div className="photo-meta-sub">Required • Gallery or camera</div>
                )}
              </div>

              <div className="photo-actions">
                <button
                  type="button"
                  className="upload-btn"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Camera size={13} />
                  <span>{photoSrc ? 'Change' : 'Upload'}</span>
                </button>
                {photoSrc && (
                  <button
                    type="button"
                    className="remove-btn"
                    onClick={handleClearPhoto}
                    title="Remove photo"
                    aria-label="Remove photo"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Player Name (empty initially) */}
            <div className="field">
              <label htmlFor="player-name">
                <User size={11} />
                Player Name *
              </label>
              <input
                id="player-name"
                type="text"
                maxLength={28}
                placeholder="Enter player name"
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
              />
            </div>

            {/* Age (empty initially) & Position Dropdown (Forward, Goal Keeper, Defender) */}
            <div className="field-grid-2">
              <div className="field">
                <label htmlFor="player-age">
                  <Calendar size={11} />
                  Age *
                </label>
                <input
                  id="player-age"
                  type="number"
                  inputMode="numeric"
                  min={5}
                  max={80}
                  placeholder="Age"
                  value={form.age}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      age: e.target.value.slice(0, 2),
                    }))
                  }
                />
              </div>

              <div className="field">
                <label htmlFor="player-position">
                  <Trophy size={11} />
                  Position *
                </label>
                <select
                  id="player-position"
                  value={form.position}
                  onChange={(e) => setForm((prev) => ({ ...prev, position: e.target.value }))}
                >
                  {POSITIONS.map((pos) => (
                    <option key={pos} value={pos}>
                      {pos}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Fixed Base Price badge */}
            <div className="fixed-price-pill" aria-label={`Fixed base price ${FIXED_BASE_PRICE}`}>
              <span className="fixed-price-label">Base Price (Fixed)</span>
              <span className="fixed-price-value">{FIXED_BASE_PRICE}</span>
            </div>
          </div>

          {/* Download & Share (disabled until form is complete) */}
          <div className="action-wrap">
            {errorMsg ? (
              <div className="error-hint" role="alert">
                {errorMsg}
              </div>
            ) : saveStatus ? (
              <div className="status-hint" role="status">
                {saveStatus}
              </div>
            ) : !isFormComplete ? (
              <div className="missing-hint">
                Add {missingItems.join(', ')} to enable download
              </div>
            ) : null}
            <div className="action-bar">
              <button
                type="button"
                className={`download-btn ${downloaded ? 'done' : ''}`}
                onClick={handleDownload}
                disabled={!isFormComplete || downloading}
                title={
                  isFormComplete
                    ? 'Download HD Poster PNG'
                    : `Please add ${missingItems.join(', ')}`
                }
              >
                {downloaded ? (
                  <>
                    <Check size={20} strokeWidth={3} />
                    <span>Poster Downloaded!</span>
                  </>
                ) : !isFormComplete ? (
                  <>
                    <Lock size={17} strokeWidth={2.4} />
                    <span>Download Poster</span>
                  </>
                ) : (
                  <>
                    <Download size={19} strokeWidth={2.6} />
                    <span>{downloading ? 'Generating…' : 'Download Poster'}</span>
                  </>
                )}
              </button>

              {canShareFiles ? (
                <button
                  type="button"
                  className="secondary-action-btn"
                  onClick={handleShare}
                  disabled={!isFormComplete}
                  title="Share Poster"
                  aria-label="Share poster"
                >
                  <Share2 size={18} />
                </button>
              ) : (
                <button
                  type="button"
                  className="secondary-action-btn"
                  onClick={handleOpenFullscreen}
                  title="Preview Full Size"
                  aria-label="Preview full size"
                >
                  <Maximize2 size={18} />
                </button>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Fullscreen Vertical Poster Lightbox */}
      {previewDataUrl && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Fullscreen Poster Preview"
          onClick={handleCloseFullscreen}
        >
          <div className="modal-canvas-wrap" onClick={(e) => e.stopPropagation()}>
            <img src={previewDataUrl} alt={`${form.name || 'Player'} Poster Preview`} />
          </div>
          <div className="modal-actions" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="download-btn"
              onClick={handleDownload}
              disabled={!isFormComplete || downloading}
            >
              {isFormComplete ? (
                <>
                  <Download size={19} strokeWidth={2.6} />
                  <span>Download Poster</span>
                </>
              ) : (
                <>
                  <Lock size={17} strokeWidth={2.4} />
                  <span>Complete Details First</span>
                </>
              )}
            </button>
            <button type="button" className="modal-close-btn" onClick={handleCloseFullscreen}>
              <X size={16} />
              <span>Close</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
