# x4-script-mcp

MCP server for X4: Foundations scripts (AI scripts and Mission Director scripts), built on `x4-script-core`. It gives AI agents that write scripts what the X4CodeSense VS Code extension knows from the game's own files: the checks with their quick fixes, the elements and attributes of the schemas, the types and properties of expressions, the scripts, cues and texts of the game, its DLCs and the extensions. Its tools only read; the agent writes the files.

The X4CodeSense extension brings it along and offers it to VS Code's agents (Copilot's agent mode) on the game files and extensions set in its settings, with nothing to set up; its command **X4CodeSense: Start MCP Server** serves it at `http://127.0.0.1:47400/mcp` for other agents, Copilot CLI sessions among them. Other agents also start it from npm:

```powershell
# Claude Code
claude mcp add x4 -- npx -y x4-script-mcp --game "C:\Games\X4 Foundations" --extensions C:\mods
```

```json
{
  "mcpServers": {
    "x4": {
      "command": "npx",
      "args": ["-y", "x4-script-mcp", "--unpacked", "C:\\X4\\extracted", "--extensions", "C:\\mods"]
    }
  }
}
```

The second is the configuration of Claude Desktop, Cursor and others that take one in that form. It needs Node.js 22 or later. It is also in the [MCP Registry](https://registry.modelcontextprotocol.io) as `io.github.chemodun/x4-script-mcp`, which catalogs such as VS Code's MCP server gallery read; with the X4CodeSense extension installed there is no need to add it from there, which would run a second copy.

Started this way, every session of an agent runs a server of its own, and each that is used holds the game in memory, some 500 MB. With several sessions at a time, run one server for all of them, `npx -y x4-script-mcp --port 47400 --game ... --extensions ...` or **X4CodeSense: Start MCP Server** in VS Code, and give the agents its URL: `claude mcp add --transport http x4 http://127.0.0.1:47400/mcp`. The game is then read once, before the first call.

Agents use the tools they are told about: say in your agent's instructions (`CLAUDE.md`, `.github/copilot-instructions.md`, `AGENTS.md`) to ask `describe_element` and `expression_type` before writing an element or an expression, rather than searching the game's `.xsd` files and `scriptproperties.xml`, and to run `check` after every change to a script. Each call is logged on standard error, which clients show as the server's log: the tool, its arguments, the time and the size of the answer.

Options:

- `--game <folder>` - the installed game, the folder of `X4.exe`. Its files and those of its DLCs are read from their catalogs where they lie: nothing is extracted. Used when `--unpacked` is not given. Also beside `--unpacked`, the mods installed there that the extensions depend on or patch are read from it for the patches, packed ones from their catalogs.
- `--installed-dependencies` - with `--game`, the installed mods the extensions depend on count as a whole: their cues, scripts and texts resolve.
- `--unpacked <folder>` - the extracted vanilla game files, the folder holding `libraries`, `md`, `aiscripts` and `t`.
- Without `--game` and `--unpacked`, the `X4_UNPACKED` environment variable gives the extracted files, else `X4_GAME` the installed game; either option given wins over both variables.
- `--extensions <folder>` - an extension, or a folder of extensions: those the agent writes and those they refer to. Their scripts and texts are read besides the game's. May be given several times; without it, the current folder.
- `--language <number>` - the language texts are shown in, `44` (English) by default; the game's `libraries/languages.xml` lists the numbers. Of the game's texts, which every language has in full, only this language and English are read; another when a call of `text` asks for it. The extensions' texts are read in all their languages.
- `--no-structure` - report unknown elements, attributes and values, missing required attributes and text inside elements only, not the order and completeness of child elements.
- `--no-type-guesses` - type variables only by what the scripts and the schemas state, not by guesses from the names and documentation of actions (`create_ship` a ship).
- `--library-patch-unknown-elements <severity>` - how severe an element is that a patch of a library file brings in where the file's schema does not declare it: `error`, `warning` (default) or `info`. The library schemas lag behind the files: every DLC adds `<extension>` to a module's `<category>`, which no schema declares.
- `--port <number>` - serve Streamable HTTP at `http://127.0.0.1:<port>/mcp` instead of standard input and output, for agents that are given a URL; `0` picks a free port. The game files are then read at once, and every client shares them. Only clients on this machine are served: a request naming another host, or from a web page of another site, is refused. A port in use ends it with exit code 1.
- `-h`, `--help` - usage.

The game files are read on the first call that needs them, a few seconds: a session that makes none costs next to nothing. The extensions' files are watched, also those of an extension that is a link to a folder elsewhere: a script or text file the agent writes, changes or deletes is read again before the next call, only that file, and a file a call names is always taken as it is on disk. Other files, such as Lua, builds or `.git`, cost nothing. An extension added or removed, or a `content.xml` whose id or dependencies changed, reads the extensions again, not the game.

## Tools

Lines and columns count from 1, columns in UTF-16 code units, as editors count them. A place is given as `file`, `line`, `column`, `endLine`, `endColumn`, with `text`, the line it is on, and `game: true` for a file of the game or a DLC, which may lie in the catalogs only. Answers are JSON; a tool that cannot answer says why, as an error. Long lists are cut and say how many more there are, or that there are more.

An argument a tool does not have is an error that lists those it takes, rather than being ignored. A few names agents often guess are taken for the right ones: `path`, `file` and `files` for `paths` of `check`, `path` for `file`, `element` and `schema` for `name` and `script` or `library`, `type` for `datatype`, `name` and `search` for `query` of `find`, `ids` and `query` for `id` and `search` of `text`.

- `check` - `paths`: files and folders; `text`: what to check instead of the one file in `paths` as it is on disk; `severity`: the least severe finding to report. A folder is checked as [x4-script-check](https://www.npmjs.com/package/x4-script-check) checks it: the `md`, `aiscripts` and `libraries` folders in it and one level deeper. The findings with their quick fixes (edits that do not overlap, `preferred` for the one an editor applies on its own), in the shape of the checker's JSON, and their counts.
- `describe_element` - `name`, `script` (`md` or `aiscripts`) or `library` (the schema a library file names, by its file name: `libraries` for `jobs.xml`, `unlocks`), `parent` for an element declared differently in different places (`param`, `actions`), `attribute` for one attribute in full. The element's documentation; its attributes, a line each: the type, `required`, the default, whether the value is an expression, the first of the allowed values, the documentation (`operation: valueoperation, one of set|add|subtract - ...`; as an object with all values and their documentation for one attribute in full); the child elements it allows, 60 at most. For a name the schema does not know, similar ones.
- `expression_type` - `expression`, a keyword and its properties such as `player.ship.sector`, or `datatype`, such as `ship`; `script`; `filter`. Each step with what it resolved to, its type and description; the datatype of the result with its supertypes, and its properties as `name → type`, with how many those of the types derived from it add. With `filter`, the properties whose names contain it, those of the derived types too, with their descriptions. A variable has no type here: the step after it is matched against every datatype's properties.
- `find` - `query`, `limit`. Mission Director scripts, AI scripts, cues, libraries and interrupt library items by name: whole names first, then those that start with the query, then those that contain it; a query with a dot matches qualified names, `md.Setup.Start`. `names` with their places, 25 unless `limit` says otherwise, and a `note` when there are more, or when no name contains the query.
- `definition`, `references` - `file`, `line`, `column`. Where what is named there is defined, or every place that names it, in the game, its DLCs and the extensions: cues, scripts, libraries, labels, variables, orders, texts; a definition also in the schemas and `scriptproperties.xml`.
- `hover` - `file`, `line`, `column`. What the editor's hover shows there, as Markdown, with the range it covers: an element or attribute with its documentation, a step of a property chain with its type, a variable with its type and where it is set, a cue or script with where it is defined, a `{page, id}` text as the game shows it. In patches too, for what they bring in.
- `text` - `page` and `id`, one or a list of them, or `page` alone for its texts, or `search` for the texts that hold all its words, on one page when `page` is given too; `language`, a number; `limit`. The text as the game shows it, references resolved; for a single one also as it is written when that differs, the file it comes from and, for an extension's, the languages it exists in.
- `status` - the game folder, the extension folders, how many scripts and texts were read, and the problems met reading them.

Part of [X4CodeSense](https://github.com/chemodun/X4CodeSense). Apache License 2.0.
