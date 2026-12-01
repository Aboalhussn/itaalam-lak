import { describe, expect, it } from 'vitest';
import { createInitialState, editProfile, parseAge, PHOTO_MAX_CHARS } from '../src';

const s0 = createInitialState(Date.UTC(2026, 0, 1));

describe('profile editing', () => {
  it('saves a trimmed name, age and photo', () => {
    const r = editProfile(s0, { name: '  علي   حسن ', age: 24, photo: 'data:image/jpeg;base64,AAAA' });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.profile.name).toBe('علي حسن');
    expect(r.state.profile.age).toBe(24);
    expect(r.state.profile.photo).toMatch(/^data:image\/jpeg/);
  });
  it('rejects empty names, impossible ages and non-image or huge photos', () => {
    expect(editProfile(s0, { name: '   ' })).toEqual({ ok: false, error: 'name' });
    expect(editProfile(s0, { age: 3 })).toEqual({ ok: false, error: 'age' });
    expect(editProfile(s0, { age: 24.5 })).toEqual({ ok: false, error: 'age' });
    expect(editProfile(s0, { photo: 'https://example.com/a.png' })).toEqual({ ok: false, error: 'photo' });
    expect(editProfile(s0, { photo: 'data:image/png;base64,' + 'A'.repeat(PHOTO_MAX_CHARS) })).toEqual({ ok: false, error: 'photo' });
  });
  it('clears age and photo with null', () => {
    const r = editProfile(s0, { age: null, photo: null });
    expect(r.ok && r.state.profile.age).toBe(null);
  });
  it('parses ages typed with Arabic or Latin digits', () => {
    expect(parseAge('25')).toBe(25);
    expect(parseAge('٣٠')).toBe(30);
    expect(parseAge('')).toBe(null);
    expect(parseAge('abc')).toBe('invalid');
    expect(parseAge('120')).toBe('invalid');
  });
});
