/**
 * The game and the extensions the tools answer from. They are loaded as the checker loads them, and kept
 * up to date with the extensions' files on disk, which an agent changes between its calls: watchers of
 * the extension folders name the files changed, and a call first reads those again.
 */
import { realpathSync, statSync, watch, type FSWatcher } from 'node:fs';
import * as path from 'node:path';
import { pathToFileURL } from 'node:url';
import { TextDocument } from 'vscode-languageserver-textdocument';
import {
  analyzeDocument,
  diskFiles,
  extensionsIn,
  isInside,
  isInstalledGame,
  isSearchedFolder,
  languageOfTextFile,
  loadGameData,
  openInstalledGame,
  withInstalledMods,
  scriptFolders,
  textFolders,
  xmlFilesOf,
  type AnalysisContext,
  type DocumentAnalysis,
  type FileSource,
  type GameData,
  type LibraryPatchUnknownElements,
  type ScriptFolder,
} from 'x4-script-core';

export interface WorkspaceOptions {
  /** The extracted game files, whose `libraries` folder holds the schemas. */
  unpacked?: string;
  /** The installed game, read from its catalogs when no extracted files are given. */
  game?: string;
  /** The folders of the extensions written and of those they refer to: each an extension or a folder of extensions. */
  extensions: string[];
  /** The language number texts are shown in first. */
  language: string;
  /** Check the order and completeness of child elements. */
  structure: boolean;
  /** Guess what actions write into variables from their names and documentation. */
  typeGuesses: boolean;
  /** The severity of an element a patch brings into a library file that its schema does not declare; `warning` when absent. */
  libraryPatchUnknownElements?: LibraryPatchUnknownElements;
  /** With `game`, also the names and texts of the installed mods the extensions depend on, not only their patches. */
  installedDependencies?: boolean;
}

/** A file as last read: its path, and its modification time and size. */
interface Stamp {
  file: string;
  stamp: string;
}

/** The script and text folders of the game and the extensions. */
interface Layout {
  scripts: ScriptFolder[];
  texts: string[];
}

/** What a change in the extension folders asks for: one file read again, the files of a folder, or a look at everything. */
type Effect = 'file' | 'folder' | 'everything' | undefined;

/** An analysis kept for the next question about the same file, with what it was made from. */
interface KeptAnalysis {
  key: string;
  text: string;
  context: AnalysisContext;
  indexVersion: number;
  textsVersion: number;
  analysis: DocumentAnalysis;
}

/** The most analyses kept: an agent asks about one file, or goes back and forth between two. */
const analysesKept = 2;

/** The folders in an extension that make it one without a `content.xml`. */
const extensionParts: ReadonlySet<string> = new Set(['t', 'md', 'aiscripts']);

/** A path as the sets of this module hold it. */
function keyOf(file: string): string {
  return path.resolve(file).toLowerCase();
}

/** Where a path leads once its links are followed, as a key; undefined when it is not there. */
function realKeyOf(file: string): string | undefined {
  try {
    return realpathSync.native(file).toLowerCase();
  } catch {
    return undefined;
  }
}

export class Workspace {
  /** Undefined without game files, or when they could not be read. */
  game: GameData | undefined;
  context: AnalysisContext = {};
  /** The extension folders, resolved. */
  readonly extensionFolders: string[];
  /** What went wrong reading the game and the extensions. */
  problems: string[] = [];
  /** How long the last full load took, in milliseconds. */
  loadTime = 0;
  /** Called after each full load, for the log. */
  onLoad: (() => void) | undefined;
  private loaded = false;
  /** The installed game's catalogs, opened once: they do not change while the server runs. */
  private installedGame: FileSource | undefined;
  /** The script and text folders of the extensions, as last read; when they change, everything is read again. */
  private layout = '';
  /** The extensions found in the extension folders, by key. */
  private extensions = new Map<string, string>();
  /** The extensions' script and text folders, by key, whose XML files are read again when they change. */
  private watchedFolders = new Map<string, string>();
  /** The files of those folders, by key, with their modification time and size when last read. */
  private stamps = new Map<string, Stamp>();
  /** The folders watched, with where each leads. */
  private watchers = new Map<string, { watcher: FSWatcher; real: string }>();
  /**
   * What the watchers reported since the last call, each path with whether it came, went or was renamed
   * rather than changed; `all` when they could not say, or there are none.
   */
  private changed: Map<string, boolean> | 'all' = 'all';
  private analyses: KeptAnalysis[] = [];

  constructor(readonly options: WorkspaceOptions) {
    this.extensionFolders = options.extensions.map((folder) => path.resolve(folder));
  }

  /** The game folder, when one is given. */
  get gameFolder(): string | undefined {
    const folder = this.options.unpacked ?? this.options.game;
    return folder === undefined ? undefined : path.resolve(folder);
  }

  /** Reads the game and the extensions on the first call, what changed in the extensions on the others. */
  current(): void {
    if (this.loaded) {
      this.refresh();
    } else {
      this.load();
    }
  }

  /** Stops watching. */
  dispose(): void {
    for (const { watcher } of this.watchers.values()) {
      watcher.close();
    }
    this.watchers.clear();
    this.changed = 'all';
  }

  /** Reads the game and the extensions; once the game is read, only the extensions again. */
  load(): void {
    const started = performance.now();
    this.loaded = true;
    this.read();
    this.loadTime = performance.now() - started;
    this.onLoad?.();
  }

  private read(): void {
    const previous = this.game;
    this.game = undefined;
    this.problems = [];
    this.context = {
      validateStructure: this.options.structure,
      guessVariableTypes: this.options.typeGuesses,
      ...(this.options.libraryPatchUnknownElements ? { libraryPatchUnknownElements: this.options.libraryPatchUnknownElements } : {}),
    };
    this.layout = '';
    this.extensions = new Map();
    this.watchedFolders = new Map();
    this.stamps = new Map();
    this.analyses = [];
    const gameFolder = this.gameFolder;
    let files: FileSource = diskFiles;
    if (this.options.unpacked !== undefined && gameFolder !== undefined) {
      const libraries = path.join(gameFolder, 'libraries');
      if (!diskFiles.isDirectory(libraries)) {
        this.problems.push(`Not a folder: ${libraries}`);
        return;
      }
    } else if (gameFolder !== undefined) {
      if (!isInstalledGame(gameFolder)) {
        this.problems.push(`Not an installed game, it has no 01.cat: ${gameFolder}`);
        return;
      }
      files = this.installedGame ??= openInstalledGame(gameFolder);
    }
    // The mods installed in the game, for the extensions that depend on them or patch their files.
    const installed = this.options.game === undefined ? undefined : path.resolve(this.options.game);
    if (installed !== undefined && isInstalledGame(installed)) {
      files = withInstalledMods(installed, files, this.options.installedDependencies === true);
    }
    for (const folder of this.extensionFolders) {
      if (!diskFiles.isDirectory(folder)) {
        this.problems.push(`Not a folder: ${folder}`);
      }
    }
    if (gameFolder === undefined) {
      return;
    }
    // Before reading: what changes meanwhile is read again on the next call.
    this.watch();
    const game = loadGameData(gameFolder, {
      files,
      extensionFolders: this.extensionFolders,
      index: true,
      gameLanguages: new Set([this.options.language, '44']),
      ...(previous ? { previous } : {}),
    });
    this.problems.push(...game.problems);
    if (Object.keys(game.schemas.schemas).length === 0) {
      return;
    }
    this.game = game;
    this.context.schemas = game.schemas;
    this.context.texts = game.texts;
    if (game.index) {
      this.context.index = game.index;
    }
    if (game.properties) {
      this.context.properties = game.properties;
    }
    const layout = this.currentLayout(game);
    this.layout = JSON.stringify(layout);
    this.extensions = extensionsOf(layout);
    this.watchedFolders = this.foldersToWatch(layout);
    this.watchLinks();
    this.stamps = this.currentStamps();
  }

  /** Watches the extension folders, once; without watchers every call looks at every file. */
  private watch(): void {
    if (this.watchers.size > 0) {
      return;
    }
    this.changed = new Map();
    for (const folder of this.extensionFolders) {
      if (!this.watchFolder(folder)) {
        return;
      }
    }
  }

  /** Watches a folder and what is in it; returns false, with every watcher stopped, when that is not possible. */
  private watchFolder(folder: string): boolean {
    try {
      const watcher = watch(folder, { recursive: true }, (event, name) => {
        if (name === null) {
          this.changed = 'all';
        } else if (this.changed !== 'all') {
          const file = path.join(folder, name.toString());
          this.changed.set(file, event === 'rename' || this.changed.get(file) === true);
        }
      });
      watcher.on('error', () => {
        this.changed = 'all';
      });
      // The server ends when its client goes; a watcher does not keep it.
      watcher.unref();
      this.watchers.set(folder, { watcher, real: realKeyOf(folder) ?? keyOf(folder) });
      return true;
    } catch {
      this.dispose();
      return false;
    }
  }

  /** Watches the extensions, and their script and text folders, that are links: the watcher of a folder does not follow those in it. */
  private watchLinks(): void {
    for (const folder of [...this.extensions.values(), ...this.watchedFolders.values()]) {
      if (this.watchers.size === 0) {
        return;
      }
      // A mod installed in the game, read because an extension needs it, lies elsewhere and is not being written.
      if (!this.extensionFolders.some((given) => isInside(folder, given))) {
        continue;
      }
      const real = realKeyOf(folder);
      const followed = [...this.watchers].some(
        ([watched, known]) =>
          (keyOf(watched) === keyOf(folder) || isInside(folder, watched)) && real === path.join(known.real, path.relative(watched, folder)).toLowerCase()
      );
      if (real !== undefined && !followed) {
        this.watchFolder(folder);
      }
    }
  }

  /**
   * Reads what changed in the extensions since the last call: the XML files of their script and text
   * folders the watchers named; every file when what they named may be an extension or a script folder
   * that came or went, or a `content.xml`; and everything when the extensions' folders changed, an
   * extension added or its `content.xml` naming other dependencies.
   */
  refresh(): void {
    const game = this.game;
    const changed = this.watchers.size > 0 ? this.changed : 'all';
    if (!game || (changed !== 'all' && changed.size === 0)) {
      return;
    }
    this.changed = this.watchers.size > 0 ? new Map() : 'all';
    const files = changed === 'all' ? undefined : this.filesToRead(changed);
    if (files) {
      this.touch(files);
      return;
    }
    if (JSON.stringify(this.currentLayout(game)) !== this.layout) {
      this.load();
      return;
    }
    const current = this.currentStamps();
    for (const [key, { file, stamp }] of current) {
      if (this.stamps.get(key)?.stamp !== stamp) {
        this.reread(game, file, true);
      }
    }
    for (const [key, { file }] of this.stamps) {
      if (!current.has(key)) {
        this.reread(game, file, false);
      }
    }
    this.stamps = current;
  }

  /** The files to read again for what the watchers named; undefined when everything has to be looked at. */
  private filesToRead(changed: ReadonlyMap<string, boolean>): string[] | undefined {
    const files: string[] = [];
    for (const [file, moved] of changed) {
      const effect = this.effectOf(file, moved);
      if (effect === 'everything') {
        return undefined;
      }
      if (effect === 'file') {
        files.push(file);
      } else if (effect === 'folder') {
        const key = keyOf(file);
        files.push(
          ...xmlFilesOf(diskFiles, file),
          ...[...this.stamps.values()].filter((stamp) => keyOf(path.dirname(stamp.file)) === key).map((stamp) => stamp.file)
        );
      }
    }
    return files;
  }

  /**
   * Reads the XML files of the watched folders among these again, those changed, created or deleted since
   * they were last read. A call does so for the files it names: they are current even before a watcher
   * tells of them.
   */
  touch(files: Iterable<string>): void {
    const game = this.game;
    if (!game) {
      return;
    }
    for (const given of files) {
      const file = path.resolve(given);
      const key = keyOf(file);
      if (!this.watchedFolders.has(keyOf(path.dirname(file))) || !key.endsWith('.xml')) {
        continue;
      }
      const stamp = stampOf(file);
      if (stamp === this.stamps.get(key)?.stamp) {
        continue;
      }
      this.reread(game, file, stamp !== undefined);
      if (stamp === undefined) {
        this.stamps.delete(key);
      } else {
        this.stamps.set(key, { file, stamp });
      }
    }
  }

  /**
   * What a path a watcher named asks for. Most ask for nothing: a file of another kind, the temporary file
   * an agent or an editor writes before it takes the file's name, a folder something was written in, which
   * is named itself. Everything is looked at for a `content.xml` that is an extension's or may make one,
   * for a folder that came and may be or hold an extension, its texts or its patches of another, and for
   * one that went with a script or text folder in it.
   */
  private effectOf(file: string, moved: boolean): Effect {
    // The innermost of the extension folders given: one may lie in another.
    const root = this.extensionFolders.filter((folder) => isInside(file, folder) || keyOf(file) === keyOf(folder)).sort((a, b) => b.length - a.length)[0];
    const segments = root === undefined ? [] : path.relative(root, file).split(path.sep);
    // Hidden folders, `.git` and others, hold nothing the game reads.
    if (root === undefined || segments.some((segment) => segment.startsWith('.'))) {
      return undefined;
    }
    const name = path.basename(file).toLowerCase();
    if (name === 'content.xml') {
      return this.mayBeExtension(path.dirname(file), root) ? 'everything' : undefined;
    }
    if (name.endsWith('.xml')) {
      return 'file';
    }
    if (!moved) {
      return undefined;
    }
    const key = keyOf(file);
    let directory: boolean;
    try {
      directory = statSync(file).isDirectory();
    } catch {
      return [...this.watchedFolders.keys()].some((folder) => folder === key || folder.startsWith(key + path.sep)) ? 'everything' : undefined;
    }
    if (!directory) {
      return undefined;
    }
    if (this.watchedFolders.has(key)) {
      return 'folder';
    }
    const holder = this.extensionHolding(file, root);
    if (holder !== undefined) {
      const inside = path.relative(holder, file).toLowerCase().split(path.sep);
      return (inside.length === 1 && inside[0] === 't') || inside[0] === 'extensions' ? 'everything' : undefined;
    }
    return this.mayBeExtension(file, root) && (this.extensions.has(key) || extensionParts.has(name) || extensionsIn(file).length > 0)
      ? 'everything'
      : undefined;
  }

  /** The extension a path lies in, of those in the extension folder given; undefined for the extension's own folder. */
  private extensionHolding(file: string, root: string): string | undefined {
    return [...this.extensions.values()].find((extension) => isInside(file, extension) && (keyOf(extension) === keyOf(root) || isInside(extension, root)));
  }

  /** True when a folder is an extension or would be found as one: extensions are not looked for in others, nor where builds and packages lie. */
  private mayBeExtension(folder: string, root: string): boolean {
    if (this.extensions.has(keyOf(folder)) || keyOf(folder) === keyOf(root)) {
      return true;
    }
    return this.extensionHolding(folder, root) === undefined && path.relative(root, folder).split(path.sep).every(isSearchedFolder);
  }

  /** The folders whose files are watched, the extensions' own: the game's and its DLCs' do not change. */
  private foldersToWatch(layout: Layout): Map<string, string> {
    const scripts = layout.scripts.filter((folder) => folder.source !== 'game' && !folder.bundled).map((folder) => folder.folder);
    const texts = layout.texts.filter((folder) => this.extensionFolders.some((extensions) => isInside(folder, extensions)));
    return new Map([...scripts, ...texts].map((folder) => [keyOf(folder), folder]));
  }

  private currentLayout(game: GameData): Layout {
    return {
      scripts: scriptFolders(game.folder, this.extensionFolders, game.files),
      texts: textFolders(game.folder, this.extensionFolders, game.files),
    };
  }

  /** The XML files of the watched folders on disk, by key, with their modification time and size. */
  private currentStamps(): Map<string, Stamp> {
    const stamps = new Map<string, Stamp>();
    for (const folder of this.watchedFolders.values()) {
      for (const file of xmlFilesOf(diskFiles, folder)) {
        const stamp = stampOf(file);
        if (stamp !== undefined) {
          stamps.set(keyOf(file), { file: path.resolve(file), stamp });
        }
      }
    }
    return stamps;
  }

  /** Reads a file of the index or the texts again from disk, or forgets it. */
  private reread(game: GameData, file: string, exists: boolean): void {
    let text: string | undefined;
    try {
      text = exists ? diskFiles.readText(file) : undefined;
    } catch {
      text = undefined;
    }
    const isText = languageOfTextFile(path.basename(file)) !== undefined && path.basename(path.dirname(file)).toLowerCase() === 't';
    if (isText) {
      if (text === undefined) {
        game.texts.removeFile(file);
      } else {
        game.texts.setFile(file, text);
      }
    }
    const source = game.index?.sourceOf(file);
    if (game.index && source !== undefined) {
      if (text === undefined) {
        game.index.removeFile(file);
      } else {
        game.index.setText(file, text, source);
      }
    }
  }

  /**
   * The analysis of a file with a text, for questions about places in it: the one made for the last
   * question while the text, the scripts and the texts are the same. A large script of the game takes a
   * quarter of a second to analyse, and a question about it a millisecond.
   */
  analysisOf(file: string, text: string): DocumentAnalysis {
    const key = keyOf(file);
    const context = this.context;
    // Read before the analysis: making it may read more, which does not make it out of date.
    const indexVersion = context.index?.version ?? 0;
    const textsVersion = context.texts?.version ?? 0;
    const known = this.analyses.find((kept) => kept.key === key);
    this.analyses = this.analyses.filter((kept) => kept !== known);
    const current =
      known && known.text === text && known.context === context && known.indexVersion === indexVersion && known.textsVersion === textsVersion
        ? known
        : {
            key,
            text,
            context,
            indexVersion,
            textsVersion,
            analysis: analyzeDocument(TextDocument.create(pathToFileURL(path.resolve(file)).toString(), 'xml', 0, text), context),
          };
    this.analyses = [current, ...this.analyses].slice(0, analysesKept);
    return current.analysis;
  }
}

/** The folders of the extensions of a layout that are not part of the game, by key: each has its `libraries` listed. */
function extensionsOf(layout: Layout): Map<string, string> {
  return new Map(
    layout.scripts
      .filter((folder) => folder.library && folder.source !== 'game' && !folder.bundled)
      .map((folder) => path.dirname(folder.folder))
      .map((folder) => [keyOf(folder), folder])
  );
}

/** A file's modification time and size; undefined when it is gone. */
function stampOf(file: string): string | undefined {
  try {
    const stat = statSync(file);
    return `${stat.mtimeMs}:${stat.size}`;
  } catch {
    return undefined;
  }
}
