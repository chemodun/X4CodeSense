/**
 * What the workspace reads again after changes in the extension folders: no more than the files changed
 * for nearly all of them, everything for an extension or a script folder that comes or goes.
 */
import { cpSync, mkdirSync, mkdtempSync, renameSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Workspace } from '../src/workspace';

const fixtureUnpacked = fileURLToPath(new URL('../../core/tests/fixtures/unpacked', import.meta.url));

let workDir: string;
let extensions: string;
let mod: string;
let workspace: Workspace;
/** Calls of the workspace's own steps: the look at every folder and file, and the full load. */
let looks: ReturnType<typeof vi.spyOn>;
let loads: ReturnType<typeof vi.spyOn>;

const content = (id: string, more = ''): string => `<content id="${id}" name="${id}" version="100">${more}</content>\n`;
const script = (name: string, cue: string): string => `<mdscript name="${name}">\n  <cues>\n    <cue name="${cue}" />\n  </cues>\n</mdscript>\n`;
const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 200));
const cues = (name: string): string[] => (workspace.game?.index?.scripts('md', name) ?? []).flatMap((entry) => entry.cues.map((cue) => cue.name));

/** What the next call does after a change on disk. */
async function after(change: () => void): Promise<{ looked: boolean; loaded: boolean }> {
  looks.mockClear();
  loads.mockClear();
  change();
  await settled();
  workspace.current();
  return { looked: looks.mock.calls.length > 0, loaded: loads.mock.calls.length > 0 };
}

beforeEach(async () => {
  workDir = mkdtempSync(path.join(tmpdir(), 'x4codesense-workspace-'));
  const unpacked = path.join(workDir, 'unpacked');
  cpSync(fixtureUnpacked, unpacked, { recursive: true });
  extensions = path.join(workDir, 'extensions');
  mod = path.join(extensions, 'mod_a');
  for (const folder of ['md', 'ui', 'dist', '.git']) {
    mkdirSync(path.join(mod, folder), { recursive: true });
  }
  writeFileSync(path.join(mod, 'content.xml'), content('mod_a'));
  writeFileSync(path.join(mod, 'md', 'a.xml'), script('A', 'First'));
  writeFileSync(path.join(mod, 'ui', 'a.lua'), 'x');
  workspace = new Workspace({ unpacked, extensions: [extensions], language: '44', structure: true, typeGuesses: true });
  const steps = workspace as unknown as { currentLayout: () => unknown; load: () => void };
  looks = vi.spyOn(steps, 'currentLayout') as unknown as typeof looks;
  loads = vi.spyOn(steps, 'load') as unknown as typeof loads;
  workspace.current();
  await settled();
  workspace.current();
});

afterEach(() => {
  workspace.dispose();
  rmSync(workDir, { recursive: true, force: true });
});

describe('changes that concern no more than a file', { timeout: 30_000 }, () => {
  const none = { looked: false, loaded: false };

  it('reads a script again that was written in place, or by a temporary file that takes its name', async () => {
    const file = path.join(mod, 'md', 'a.xml');
    expect(await after(() => writeFileSync(file, script('A', 'Second')))).toEqual(none);
    expect(cues('A')).toEqual(['Second']);
    const written = (): void => {
      writeFileSync(`${file}.tmp.1`, script('A', 'Third_one'));
      renameSync(`${file}.tmp.1`, file);
    };
    expect(await after(written)).toEqual(none);
    expect(cues('A')).toEqual(['Third_one']);
  });

  it('sees scripts created and deleted', async () => {
    const file = path.join(mod, 'md', 'b.xml');
    expect(await after(() => writeFileSync(file, script('B', 'InB')))).toEqual(none);
    expect(cues('B')).toEqual(['InB']);
    expect(await after(() => unlinkSync(file))).toEqual(none);
    expect(cues('B')).toEqual([]);
  });

  it('leaves everything alone for files and folders the game reads no scripts from', async () => {
    const lua = path.join(mod, 'ui', 'a.lua');
    const changes: [string, () => void][] = [
      ['Lua in place', () => writeFileSync(lua, 'y')],
      ['Lua by a temporary file', () => (writeFileSync(`${lua}.tmp`, 'z'), renameSync(`${lua}.tmp`, lua))],
      ['a file created', () => writeFileSync(path.join(mod, 'README.md'), 'y')],
      ['a file deleted', () => unlinkSync(path.join(mod, 'README.md'))],
      ['a folder created', () => mkdirSync(path.join(mod, 'assets'))],
      ['a folder deleted', () => rmSync(path.join(mod, 'assets'), { recursive: true })],
      ['a build', () => cpSync(path.join(mod, 'md'), path.join(mod, 'dist', 'out', 'mod_a', 'md'), { recursive: true })],
      ['a build’s content.xml', () => writeFileSync(path.join(mod, 'dist', 'out', 'mod_a', 'content.xml'), content('mod_a'))],
      ['git', () => writeFileSync(path.join(mod, '.git', 'index'), 'y')],
      ['a folder beside the extensions', () => mkdirSync(path.join(extensions, 'notes'))],
    ];
    for (const [name, change] of changes) {
      expect(await after(change), name).toEqual(none);
    }
  });

  it('reads the scripts of a folder that takes the name md, and forgets those that were there', async () => {
    const other = path.join(mod, 'md_new');
    mkdirSync(other);
    writeFileSync(path.join(other, 'c.xml'), script('C', 'InC'));
    await after(() => undefined);
    await after(() => {
      renameSync(path.join(mod, 'md'), path.join(mod, 'md_old'));
      renameSync(other, path.join(mod, 'md'));
    });
    expect([cues('A'), cues('C')]).toEqual([[], ['InC']]);
  });
});

describe('changes of the extensions', { timeout: 30_000 }, () => {
  it('looks at everything for a content.xml, and loads again only when it changes the order or the names', async () => {
    const file = path.join(mod, 'content.xml');
    expect(await after(() => writeFileSync(file, content('mod_a').replace('100', '101')))).toEqual({ looked: true, loaded: false });
    expect(await after(() => writeFileSync(file, content('mod_a_new')))).toEqual({ looked: true, loaded: true });
    expect(workspace.game?.index?.scripts('md', 'A')[0]?.source).toBe('mod_a_new');
  });

  it('keeps what it read of the game when it loads again', async () => {
    const before = workspace.game;
    await after(() => writeFileSync(path.join(mod, 'content.xml'), content('mod_a_new')));
    expect(workspace.game).not.toBe(before);
    expect(workspace.game?.schemas).toBe(before?.schemas);
    expect(workspace.game?.properties).toBe(before?.properties);
    expect(workspace.game?.texts.texts(1001, 1)[0]).toBe(before?.texts.texts(1001, 1)[0]);
  });

  it('finds an extension created, moved in, renamed and deleted', async () => {
    const outside = path.join(workDir, 'mod_b');
    mkdirSync(path.join(outside, 'md'), { recursive: true });
    writeFileSync(path.join(outside, 'content.xml'), content('mod_b'));
    writeFileSync(path.join(outside, 'md', 'b.xml'), script('B', 'InB'));
    const inside = path.join(extensions, 'mod_b');
    expect((await after(() => cpSync(outside, inside, { recursive: true }))).loaded).toBe(true);
    expect(cues('B')).toEqual(['InB']);
    expect((await after(() => rmSync(inside, { recursive: true }))).loaded).toBe(true);
    expect(cues('B')).toEqual([]);
    expect((await after(() => renameSync(outside, inside))).loaded).toBe(true);
    expect(cues('B')).toEqual(['InB']);
    expect((await after(() => renameSync(inside, path.join(extensions, 'mod_c')))).loaded).toBe(true);
    expect(workspace.game?.index?.scripts('md', 'B').map((entry) => path.relative(extensions, entry.file))).toEqual([path.join('mod_c', 'md', 'b.xml')]);
  });

  it('finds the texts and the patches of another extension that one gets', async () => {
    const texts = (): void => {
      mkdirSync(path.join(mod, 't'));
      writeFileSync(path.join(mod, 't', '0001-l044.xml'), '<language><page id="77001"><t id="1">Ours</t></page></language>');
    };
    expect((await after(texts)).loaded).toBe(true);
    expect(workspace.game?.texts.has(77001, 1)).toBe(true);
    const patches = path.join(mod, 'extensions', 'mod_x', 'md');
    expect((await after(() => mkdirSync(patches, { recursive: true }))).loaded).toBe(true);
  });

  it('sees changes in an extension that is a link to a folder elsewhere', async () => {
    const elsewhere = path.join(workDir, 'elsewhere');
    mkdirSync(path.join(elsewhere, 'md'), { recursive: true });
    writeFileSync(path.join(elsewhere, 'content.xml'), content('linked'));
    writeFileSync(path.join(elsewhere, 'md', 'l.xml'), script('Linked', 'Before'));
    expect((await after(() => symlinkSync(elsewhere, path.join(extensions, 'linked'), 'junction'))).loaded).toBe(true);
    expect(cues('Linked')).toEqual(['Before']);
    expect(await after(() => writeFileSync(path.join(elsewhere, 'md', 'l.xml'), script('Linked', 'After')))).toEqual({ looked: false, loaded: false });
    expect(cues('Linked')).toEqual(['After']);
  });
});

describe('the analyses kept', { timeout: 30_000 }, () => {
  it('answers from the last analysis until the text, another script or a text changes', () => {
    const file = path.join(mod, 'md', 'a.xml');
    const text = script('A', 'First');
    const first = workspace.analysisOf(file, text);
    expect(workspace.analysisOf(file, text)).toBe(first);
    const typed = workspace.analysisOf(file, `${text}<!-- typed -->`);
    expect(typed).not.toBe(first);
    expect(workspace.analysisOf(file, `${text}<!-- typed -->`)).toBe(typed);
    const other = path.join(mod, 'md', 'b.xml');
    writeFileSync(other, script('B', 'InB'));
    workspace.touch([other]);
    const again = workspace.analysisOf(file, text);
    expect(workspace.analysisOf(file, text)).toBe(again);
    workspace.game?.texts.setFile(path.join(mod, 't', '0001-l044.xml'), '<language><page id="77001"><t id="1">Ours</t></page></language>');
    expect(workspace.analysisOf(file, text)).not.toBe(again);
  });

  it('keeps those of two files', () => {
    const [a, b, c] = ['a.xml', 'b.xml', 'c.xml'].map((name) => path.join(mod, 'md', name));
    const text = script('A', 'First');
    const first = workspace.analysisOf(a, text);
    workspace.analysisOf(b, text);
    expect(workspace.analysisOf(a, text)).toBe(first);
    workspace.analysisOf(b, text);
    workspace.analysisOf(c, text);
    expect(workspace.analysisOf(a, text)).not.toBe(first);
  });
});
