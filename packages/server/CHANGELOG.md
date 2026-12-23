# Changelog

## [0.11.1](https://github.com/chemodun/X4CodeSense/compare/x4-script-language-server@v0.11.0...x4-script-language-server@v0.11.1) (2026-12-23)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * x4-script-core bumped from 0.12.0 to 0.13.0

## [0.11.0](https://github.com/chemodun/X4CodeSense/compare/x4-script-language-server@v0.10.0...x4-script-language-server@v0.11.0) (2026-10-24)


### Features

* code lens with reference counts ([ddfb082](https://github.com/chemodun/X4CodeSense/commit/ddfb0828b5d97ee9efe461bf0a86571096f87b23))
* follow fields, globals and modules of the extension in ReadText ([711119b](https://github.com/chemodun/X4CodeSense/commit/711119b317de3bd7c24f0efe08494665a840fa3b))
* go to the text and complete pages and ids in ReadText of Lua files ([93a9c04](https://github.com/chemodun/X4CodeSense/commit/93a9c0478c27c43f90b9840d2ec25b813939fd6f))
* library files are checked against the schema their root names ([0b42a67](https://github.com/chemodun/X4CodeSense/commit/0b42a67ae254dc16fbcca1b2efdb917048b35a45))
* patches and merge files of library files are checked against their game file's schema ([84e8cad](https://github.com/chemodun/X4CodeSense/commit/84e8cadcbb557a9ad2524596befc94fa5f0cf29b))
* warn about texts ReadText reads that no text file defines ([1820f10](https://github.com/chemodun/X4CodeSense/commit/1820f1070833ba7f979e4114f7c1d17cfa7444b2))


### Bug Fixes

* name the code lens setting in the server's settings log ([3437387](https://github.com/chemodun/X4CodeSense/commit/3437387372101400aaf31b77ac0bdbc09cbf1cb6))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * x4-script-core bumped from 0.11.0 to 0.12.0

## [0.10.0](https://github.com/chemodun/X4CodeSense/compare/x4-script-language-server@v0.9.2...x4-script-language-server@v0.10.0) (2026-10-06)


### Features

* folding in scripts and patches: elements up to their end tag, comments and #region blocks ([1f2f811](https://github.com/chemodun/X4CodeSense/commit/1f2f811d6ba54f438893f53a2fc80b85e7496376))
* inlay hints: the text after a text reference, a variable's type where it is set ([51640f8](https://github.com/chemodun/X4CodeSense/commit/51640f8623ba71dd91a33f5c6ecdb331fa252910))
* the mods installed in the game that the extensions need are read, packed ones from their catalogs ([8148bde](https://github.com/chemodun/X4CodeSense/commit/8148bde0b8c565c3eb88b6fb3c8a3ba64910bbb3))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * x4-script-core bumped from 0.10.1 to 0.11.0

## [0.9.2](https://github.com/chemodun/X4CodeSense/compare/x4-script-language-server@v0.9.1...x4-script-language-server@v0.9.2) (2026-10-03)


### Bug Fixes

* agents told when to use the MCP tools, each call logged, the server in the MCP Registry; the tests type-checked ([0476e6d](https://github.com/chemodun/X4CodeSense/commit/0476e6d625265b000644070a471b3ad732f6dbe6))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * x4-script-core bumped from 0.10.0 to 0.10.1

## [0.9.1](https://github.com/chemodun/X4CodeSense/compare/x4-script-language-server@v0.9.0...x4-script-language-server@v0.9.1) (2026-10-03)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * x4-script-core bumped from 0.9.0 to 0.10.0

## [0.9.0](https://github.com/chemodun/X4CodeSense/compare/x4-script-language-server@v0.8.0...x4-script-language-server@v0.9.0) (2026-10-02)


### Features

* patches and merge files of the game's library files ([628a5b6](https://github.com/chemodun/X4CodeSense/commit/628a5b631284c12340f5aca8ca75d6bbcd86a861))
* the extension brings the checker along, settings of another type and deleted folders no longer stop or fool the server ([de1f609](https://github.com/chemodun/X4CodeSense/commit/de1f609b592d9dfe91e37c5d3500e8f08d8d772e))
* variable types from what sets them, guessed for actions from the schema's words ([fabb120](https://github.com/chemodun/X4CodeSense/commit/fabb120462e7c7d10f2b1197c45a766375611f2b))
* well-formedness the game's parser checks, a script whose root lost its &gt; stays checked ([ddccfb4](https://github.com/chemodun/X4CodeSense/commit/ddccfb4e759a3aa5c38be77191e0630e01fd9ece))


### Bug Fixes

* what libraries set is followed across scripts, other documents wait for a pause ([85293fa](https://github.com/chemodun/X4CodeSense/commit/85293fa7145aa67a96fb8bd1d5210979b732cf9d))


### Performance Improvements

* keep parsed expressions from one keystroke to the next ([9cb0853](https://github.com/chemodun/X4CodeSense/commit/9cb08531fbff060c94a89cdce0550abe324e4af0))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * x4-script-core bumped from 0.8.0 to 0.9.0

## [0.8.0](https://github.com/chemodun/X4CodeSense/compare/x4-script-language-server@v0.7.0...x4-script-language-server@v0.8.0) (2026-10-01)


### Features

* an installed game read in place, and the checker's --game ([cdb2868](https://github.com/chemodun/X4CodeSense/commit/cdb286845bcbb176007444708106e3ca58437c69))
* the installed game in the extension, its files as read-only documents ([a02bc0b](https://github.com/chemodun/X4CodeSense/commit/a02bc0b99ccb8edae7e7b4b91d002e847b0329cd))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * x4-script-core bumped from 0.7.0 to 0.8.0

## [0.7.0](https://github.com/chemodun/X4CodeSense/compare/x4-script-language-server@v0.6.0...x4-script-language-server@v0.7.0) (2026-10-01)


### Features

* quick fixes that create what nothing defines ([ae8a7d1](https://github.com/chemodun/X4CodeSense/commit/ae8a7d1c7647764cc88687cbff360b29cb0b8387))
* signature help for the arguments of a format ([f2bb4fb](https://github.com/chemodun/X4CodeSense/commit/f2bb4fb8ca76a08a1683682e23ab16919f7688ac))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * x4-script-core bumped from 0.6.0 to 0.7.0

## [0.6.0](https://github.com/chemodun/X4CodeSense/compare/x4-script-language-server@v0.5.0...x4-script-language-server@v0.6.0) (2026-10-01)


### Features

* choose which scripts show problems from the status bar ([2df0a7a](https://github.com/chemodun/X4CodeSense/commit/2df0a7a1fef946361af122ce83fb3581e9dc27c0))
* the workspace's problems, fix all, and unknown script names ([d61d1f4](https://github.com/chemodun/X4CodeSense/commit/d61d1f494e7f5ca6626991d35d6bdc91bb74148a))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * x4-script-core bumped from 0.5.0 to 0.6.0

## [0.5.0](https://github.com/chemodun/X4CodeSense/compare/x4-script-language-server@v0.4.1...x4-script-language-server@v0.5.0) (2026-10-01)


### Features

* AI script names and order ids in calls ([14f3af5](https://github.com/chemodun/X4CodeSense/commit/14f3af585fe529c584e7d3202581b81bbd0caf14))
* Go to Symbol in Workspace ([8b66c33](https://github.com/chemodun/X4CodeSense/commit/8b66c33e14a89ecbe049c7738b5db61b0f3db1b1))
* the parameters of calls, and param-unknown ([190388a](https://github.com/chemodun/X4CodeSense/commit/190388a9486fce2681443ae93db40e4a9aaeeb34))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * x4-script-core bumped from 0.4.1 to 0.5.0

## [0.4.1](https://github.com/chemodun/X4CodeSense/compare/x4-script-language-server@v0.4.0...x4-script-language-server@v0.4.1) (2026-10-01)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * x4-script-core bumped from 0.4.0 to 0.4.1

## [0.4.0](https://github.com/chemodun/X4CodeSense/compare/x4-script-language-server@v0.3.0...x4-script-language-server@v0.4.0) (2026-10-01)


### Features

* the script's features in both sides of a patch's diff ([cf89d4b](https://github.com/chemodun/X4CodeSense/commit/cf89d4bd8a16afdc63291ef348db369887970361))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * x4-script-core bumped from 0.3.0 to 0.4.0

## [0.3.0](https://github.com/chemodun/X4CodeSense/compare/x4-script-language-server@v0.2.1...x4-script-language-server@v0.3.0) (2026-09-30)


### Features

* edit a patch above the file it changes, both ways ([5d5d260](https://github.com/chemodun/X4CodeSense/commit/5d5d260c917c03b3fe771e94890249609e348ba8))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * x4-script-core bumped from 0.2.1 to 0.3.0

## [0.2.1](https://github.com/chemodun/X4CodeSense/compare/x4-script-language-server@v0.2.0...x4-script-language-server@v0.2.1) (2026-09-30)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * x4-script-core bumped from 0.2.0 to 0.2.1

## [0.2.0](https://github.com/chemodun/X4CodeSense/compare/x4-script-language-server@v0.1.1...x4-script-language-server@v0.2.0) (2026-09-30)


### Features

* semantic highlighting of script expressions ([9869769](https://github.com/chemodun/X4CodeSense/commit/986976988bcbcfaf10298719a0e7674fc217555f))
* show the text of ReadText calls in Lua files ([8f1baf1](https://github.com/chemodun/X4CodeSense/commit/8f1baf14918ca947bdb3c917f6a02e1bec1693d2))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * x4-script-core bumped from 0.1.1 to 0.2.0

## [0.1.1](https://github.com/chemodun/X4CodeSense/compare/x4-script-language-server@v0.1.0...x4-script-language-server@v0.1.1) (2026-09-29)


### Documentation

* **readme:** drop the first-publication instructions ([3cd1368](https://github.com/chemodun/X4CodeSense/commit/3cd1368860974ecf5f25cf5725fbebd1c237de95))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * x4-script-core bumped from 0.1.0 to 0.1.1

## 0.1.0 (2026-09-29)


### Features

* apply patch documents to the files they change ([d79442e](https://github.com/chemodun/X4CodeSense/commit/d79442eed4861d93e0f543df6acaf25a07343582))
* check what a patch brings in where it lands ([9ced0ec](https://github.com/chemodun/X4CodeSense/commit/9ced0ece4f7801ab337666fcf924378a888c8d23))
* **core:** check property chains against scriptproperties.xml ([2afe69e](https://github.com/chemodun/X4CodeSense/commit/2afe69eebf7031be2155ba63c700d2f34e3ae493))
* **core:** completion, hover and definition from schemas and scriptproperties.xml ([b889e0e](https://github.com/chemodun/X4CodeSense/commit/b889e0eda0bb82eb21a09c20088c2233c01e3e21))
* **core:** labels, cues and interrupt library items in one script ([e1722d2](https://github.com/chemodun/X4CodeSense/commit/e1722d213d9d1949b83621b417eca74a691ced80))
* **core:** tolerant XML structure scanner with well-formedness diagnostics ([d889b68](https://github.com/chemodun/X4CodeSense/commit/d889b68122a598c80b08fe6f9426a45e69047987))
* **core:** validate scripts against the game XSD schemas with an own schema engine ([5926e00](https://github.com/chemodun/X4CodeSense/commit/5926e006a0ab4b822110d60dac2620c1089ca916))
* **core:** variables with cue namespaces, references and rename ([d1da9c9](https://github.com/chemodun/X4CodeSense/commit/d1da9c9ce9c389b970e143d6a48e3eb8fbbca9b6))
* editor features in patch documents ([87a62a9](https://github.com/chemodun/X4CodeSense/commit/87a62a96e9063bbf2021d2ce15d6c7a0c22da433))
* extension load order, text patches and a workspace-relative extensions folder ([e4e2556](https://github.com/chemodun/X4CodeSense/commit/e4e25561e89943fcc4439f637f4a09849cafd608))
* find references and rename across scripts ([79ae3e5](https://github.com/chemodun/X4CodeSense/commit/79ae3e57f47a8983469ef1aabb65794c09fd9036))
* outline of scripts and patches ([e35306c](https://github.com/chemodun/X4CodeSense/commit/e35306c3110d49bdedc6dbdfbb15b32c86c0d2df))
* quick fixes for the diagnostics with an obvious fix ([4826432](https://github.com/chemodun/X4CodeSense/commit/48264322b4ae3d4188e86711317e4f7e9ccd21bd))
* scaffold X4CodeSense workspace ([cd53c28](https://github.com/chemodun/X4CodeSense/commit/cd53c284d3690db00b33aa4ce7e5299348723f03))
* script index across the game, its DLCs and the extensions ([6c959d8](https://github.com/chemodun/X4CodeSense/commit/6c959d8f0784303736a5a45791e31042f294bf48))
* status bar, commands and patch comparison in the client ([ce349c3](https://github.com/chemodun/X4CodeSense/commit/ce349c3490b10680aee53203a6f4f069b2bf8dc7))
* text lookups for {page, id} references ([8463b72](https://github.com/chemodun/X4CodeSense/commit/8463b72643ac789ef170494665d4ca1eda3d17b3))
* variables across scripts ([415e62f](https://github.com/chemodun/X4CodeSense/commit/415e62fe22b4c29d9191e228658b74a965268927))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * x4-script-core bumped from 0.0.0 to 0.1.0
