// Siklus 807 — bubble autoTalk menampilkan nama proyek readabel (paritas
// badge proyek 797-806): segmen ' · Nama' setelah judul task.
import { describe, it, expect } from 'vitest';
import { autoTalkText, projectBubbleSegment } from '../scene/parts/dialog.js';
import { clip } from '../lib/clip.js';

const adToni = { agent: { name: 'Toni', role: 'DevOps' } };
const projects = [{ id: 6, name: 'bantuin.com' }, { id: '9', name: 'Kantor 3D' }];

describe('bubble project segment (807)', () => {
  it('id numerik → nama proyek readabel di bubble', () => {
    const rt = { byAgent: { t9: { id: 42, title: 'Deploy staging', project: '6' } } };
    const t = autoTalkText(adToni, rt, { TONI: 't9' }, Math, projects);
    expect(t).toBe('Task #42: Deploy staging · bantuin.com');
  });

  it('nama apa adanya; id tak dikenal fallback mentah; clip 24 char', () => {
    const rt = { byAgent: { t9: { id: 1, title: 'X', project: 'Kantor 3D' } } };
    expect(autoTalkText(adToni, rt, { TONI: 't9' }, Math, projects))
      .toBe('Task #1: X · Kantor 3D');
    const rt2 = { byAgent: { t9: { id: 2, title: 'Y', project: '777' } } };
    expect(autoTalkText(adToni, rt2, { TONI: 't9' }, Math, projects))
      .toBe('Task #2: Y · 777');
    expect(projectBubbleSegment('Nama proyek yang sangat panjang melebihi dua puluh empat', []))
      .toBe(' · ' + clip('Nama proyek yang sangat panjang melebihi dua puluh empat', 24));
  });

  it('tanpa project / tanpa daftar → tanpa segmen (bubble lama aman)', () => {
    const rt = { byAgent: { t9: { id: 3, title: 'Z' } } };
    expect(autoTalkText(adToni, rt, { TONI: 't9' }, Math, null))
      .toBe('Task #3: Z');
    expect(autoTalkText(adToni, rt, { TONI: 't9' }, Math, undefined))
      .toBe('Task #3: Z');
    expect(projectBubbleSegment(null, projects)).toBe('');
    expect(projectBubbleSegment('', projects)).toBe('');
  });
});
