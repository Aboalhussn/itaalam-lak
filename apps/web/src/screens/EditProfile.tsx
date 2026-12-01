import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ar from '@itaalam/i18n';
import { editProfile, parseAge, PHOTO_MAX_CHARS } from '@itaalam/core';
import { useApp } from '../lib/store';
import { Foot, Header } from '../components/ui';
import { Avatar } from '../components/Avatar';
import { Icon } from '../components/Icon';

/** Centre-crop to a 256 px square JPEG data URI (stays small in local storage and the cloud backup). */
async function toAvatar(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    canvas.getContext('2d')!.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, 256, 256);
    return canvas.toDataURL('image/jpeg', 0.75);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function EditProfile() {
  const { state, update } = useApp();
  const nav = useNavigate();
  const file = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(state.profile.name);
  const [age, setAge] = useState(state.profile.age === null ? '' : String(state.profile.age));
  const [photo, setPhoto] = useState(state.profile.photo);
  const [err, setErr] = useState<string | null>(null);
  const pick = async (f: File | undefined) => {
    if (!f) return;
    setErr(null);
    try {
      const uri = await toAvatar(f);
      if (uri.length > PHOTO_MAX_CHARS) setErr(ar.photoTooBig);
      else setPhoto(uri);
    } catch {
      setErr(ar.photoTooBig);
    }
  };
  const save = () => {
    const a = parseAge(age);
    if (a === 'invalid') return setErr(ar.ageInvalid);
    const r = editProfile(state, { name, age: a, photo });
    if (!r.ok) return setErr(r.error === 'name' ? ar.nameRequired : r.error === 'age' ? ar.ageInvalid : ar.photoTooBig);
    update(() => r.state);
    nav('/profile');
  };
  return (
    <div className="screen has-foot">
      <Header title={ar.editProfile} back="/profile" />
      <div className="body" style={{ paddingTop: 24, gap: 22 }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <button type="button" aria-label={ar.changePhoto} onClick={() => file.current?.click()} style={{ position: 'relative', border: 0, background: 'none', padding: 0, cursor: 'pointer' }}>
            <Avatar name={name || state.profile.name} photo={photo} size={112} />
            <span style={{ position: 'absolute', bottom: 0, left: 0, width: 36, height: 36, borderRadius: '50%', background: 'var(--accent)', color: 'var(--onAccent)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '3px solid var(--page)' }}>
              <Icon name="pencil" size={16} />
            </span>
          </button>
          <input ref={file} type="file" accept="image/*" hidden aria-label={ar.photo} onChange={(e) => void pick(e.target.files?.[0])} />
          <div style={{ display: 'flex', gap: 16 }}>
            <button type="button" className="link-btn" onClick={() => file.current?.click()}>{ar.changePhoto}</button>
            {photo && <button type="button" className="link-btn" style={{ color: 'var(--alert)' }} onClick={() => setPhoto(null)}>{ar.removePhoto}</button>}
          </div>
        </div>
        <label className="label">
          <span className="d">{ar.yourName}</span>
          <input className="input" value={name} maxLength={30} placeholder={ar.namePlaceholder} autoComplete="given-name" onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="label">
          <span className="d">{ar.age}</span>
          <input className="input en" value={age} inputMode="numeric" maxLength={3} placeholder={ar.agePlaceholder} onChange={(e) => setAge(e.target.value)} />
        </label>
        {err && <p role="alert" style={{ color: 'var(--alert)', fontSize: 14 }}>{err}</p>}
      </div>
      <Foot>
        <button className="btn btn-primary" onClick={save}>{ar.save}</button>
      </Foot>
    </div>
  );
}
