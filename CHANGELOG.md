# GS App Frame (GAF) Changelog

All notable changes to GAF and its ChatUI (CUI) component layer are documented here.
Generated from [Conventional Commits](https://www.conventionalcommits.org/) by
`scripts/generate-changelog.py` — regenerate it instead of editing by hand.

Versions follow `<GAF version>-<CUI version>_<stage>`: `3.12-1.00_Alpha` is ChatUI 1.00
on top of GS App Frame 3.12, alpha stage.

## [3.16-1.01] - 2026-12-15

### Features

- **gaf**: Rename chatinfo class to gaf-chatinfo ([`cd7b28bf`](https://github.com/zzChumo/GAF/commit/cd7b28bfbb199de6ebeaaf3f41495a7f2187ead4))
- **gaf**: Rename button class to gaf-button and use disable attribute ([`e488f5ed`](https://github.com/zzChumo/GAF/commit/e488f5ed5b1f9a13eb7dcfaf68d418a624ad747b))
- **docs**: Sync sidebar active item with page scroll ([`7a7034b4`](https://github.com/zzChumo/GAF/commit/7a7034b474aa5980087732bd408cb0e108a8f474))

### Bug Fixes

- **gaf**: Make input fields full width on narrow screens ([`ecbf6ac0`](https://github.com/zzChumo/GAF/commit/ecbf6ac0689c54323bab94185fb874afce81e611))
- **docs**: Restore top bar after sidebar spacer syntax error ([`370a4aab`](https://github.com/zzChumo/GAF/commit/370a4aab3020543b0ad28a57779be5d2e2810723))
- **docs**: Keep sidebar scrollable with cached gaf.css ([`33ad1f5e`](https://github.com/zzChumo/GAF/commit/33ad1f5eabc1bdaf81933128e5f434194cde08e0))
- **gaf**: Contain wheel scrolling inside the sidebar ([`9ac83a34`](https://github.com/zzChumo/GAF/commit/9ac83a34d24137e81b64fff558c9ee0a19ef8249))
- **gaf**: Keep sidenav scroll area inside the viewport ([`1e8f5846`](https://github.com/zzChumo/GAF/commit/1e8f58461ba314c20cb8c069d39ff8b069923283))

### Documentation

- **readme**: Updated URL ([`a5f8e11e`](https://github.com/zzChumo/GAF/commit/a5f8e11e2f3675ff19d4e586aad57b4de526bb11))
- Render code blocks from raw snippets ([`21b315b9`](https://github.com/zzChumo/GAF/commit/21b315b947eac240c90b146c294aec66f665fdf9))
- Correct material-iconstop usage description ([`6e538eb5`](https://github.com/zzChumo/GAF/commit/6e538eb59cfb76001c3e88fab97b3b387e8bb5e0))
- Add two spacer lines below the sidebar items ([`aaf2419a`](https://github.com/zzChumo/GAF/commit/aaf2419a332ffd4d4234f4a55663efbb1acd8836))
- Rewrite documentation page copy in written Chinese ([`b04b413f`](https://github.com/zzChumo/GAF/commit/b04b413fdd8635b8c0e452095876d05592309c75))
- Add GAF component documentation page ([`4c3bca2b`](https://github.com/zzChumo/GAF/commit/4c3bca2b16dc43d876c0a73fc338990379a4936b))

### Miscellaneous

- **release**: Bump GAF version to 3.16-1.01 ([`797cb508`](https://github.com/zzChumo/GAF/commit/797cb5088bde20d18e250f4c62f5ab5630005a61))

## [3.15-1.01] - 2026-12-14

### Features

- **gaf**: Add JS-declared GAF.input / GAF.gafInput field API ([`bdee994c`](https://github.com/zzChumo/GAF/commit/bdee994cdaa385e2580a608e6aef6ab7d4ee094e))
- **gaf**: Enhance JS-declared GAF.codeBlock lifecycle and init support ([`a0aa8919`](https://github.com/zzChumo/GAF/commit/a0aa8919b9825c3fb787b064d9da9fb09d107ca5))

### Refactoring

- **gaf,cui**: Deduplicate DOM helpers, move CUI demo handlers out of core, and improve readability ([`b9b89600`](https://github.com/zzChumo/GAF/commit/b9b89600ee564de1fc3f7166f5a8d41d0d8474d7))

### Miscellaneous

- **release**: Bump GAF version to 3.15-1.01 ([`46c52a56`](https://github.com/zzChumo/GAF/commit/46c52a56ffc602ad6b0c205300d0847cc79f1f61))

## [3.14-1.00] - 2026-12-14

### Features

- **gaf**: Expose global gaf alias for gaf.version ([`b14d1035`](https://github.com/zzChumo/GAF/commit/b14d1035390de48e515bb58ca7e22f4935c28a31))
- **gaf**: Add auto syntax highlighting and XSS-safe escaping for gaf-code-classic=false ([`e903bcc1`](https://github.com/zzChumo/GAF/commit/e903bcc1e792fee19189ab4b52aa272338ef3f84))

### Miscellaneous

- **release**: Bump GAF version to 3.14 for 3.14-1.00 ([`4bc217ae`](https://github.com/zzChumo/GAF/commit/4bc217ae795903f2c058be69f7147fc234d29226))

## [3.13-1.00] - 2026-12-14

### Features

- **gaf**: Add JS-declared GAF.sideNav sidebar API ([`c7beb1d2`](https://github.com/zzChumo/GAF/commit/c7beb1d272fcec45fddd48637bc915a73fbbb19f))
- **gaf**: Add standardized .gaf-code code block component ([`388c10df`](https://github.com/zzChumo/GAF/commit/388c10dfe4b097b642fd45de004f73b87e9d9df6))

### Bug Fixes

- **gaf**: Make pill buttons inline-block with margin to prevent overlap ([`32c4e1ce`](https://github.com/zzChumo/GAF/commit/32c4e1ce6cd54834e329b80b476d985609b41f40))

### Miscellaneous

- **release**: Bump GAF version to 3.13 for 3.13-1.00 ([`19e05ce1`](https://github.com/zzChumo/GAF/commit/19e05ce1fac31ea0ed66e9bc7645483f65c77687))

## [3.12-1.00] - 2026-12-13

### Features

- **gaf**: Add JS declarative topBar API and switch demos to it ([`788640e3`](https://github.com/zzChumo/GAF/commit/788640e3024c1496416c1790bf963ae436efffdc))
- **gaf**: Auto-create a fresh backdrop layer whenever a gafalert appears ([`66f08d83`](https://github.com/zzChumo/GAF/commit/66f08d832288c4a6ab72521ba1344f04057bde4c))
- **gaf**: Support unlimited JS-declared GAF.backdrop instances ([`84ad144d`](https://github.com/zzChumo/GAF/commit/84ad144dc64fd1b61add116ae8c526308b5c2b58))
- **gaf**: Keep active green pill on bottom bar and default to first item ([`b8fdaab4`](https://github.com/zzChumo/GAF/commit/b8fdaab4ecd399c2806578044f81473fda63905e))
- **gaf**: Add JS declarative bottomBar API and switch demos to it ([`1edf7b27`](https://github.com/zzChumo/GAF/commit/1edf7b275697d667e972c539f2ccf1044237e706))
- **demo**: Add bottom bar to GAF demo and reserve footer clearance ([`e53bf424`](https://github.com/zzChumo/GAF/commit/e53bf424e2019c8128496ea5592500dd76cf0e73))

### Bug Fixes

- **gaf,cui**: Reserve top bar clearance in CSS and remove top br spacers ([`e0398daf`](https://github.com/zzChumo/GAF/commit/e0398dafe7dc82ffb2c903610c7bd53bb68d2ee2))
- **gaf**: Eliminate bottom gap between footer and 64px bottom bar ([`d6763a1d`](https://github.com/zzChumo/GAF/commit/d6763a1dc9c97fe1e7ca6e6b3830bafca575995e))
- **cui**: Keep top bar title accent color over scoped ul.top link rule ([`90d8eac6`](https://github.com/zzChumo/GAF/commit/90d8eac6ea98fa79f71232d0a1aee78c10c4c8f2))
- **gaf**: Remove inherited left padding on sidenav closebtn ([`f3daf2ae`](https://github.com/zzChumo/GAF/commit/f3daf2ae9ad461c7ae812a32c1f22dd503eb20e6))
- **gaf**: Center sidenav image and title relative to sidenav ([`407f3fec`](https://github.com/zzChumo/GAF/commit/407f3fec0d1483bd22fb5ad55b1047cc268cb151))
- **demo**: Remove ?v= query parameters from asset URLs ([`5e1d28fa`](https://github.com/zzChumo/GAF/commit/5e1d28fa87f16bb0289d5cc3a10262d628ee5d5f))
- **gaf**: Eliminate backdrop flash when opening the sidenav ([`d69a5527`](https://github.com/zzChumo/GAF/commit/d69a55276ec93b783bd2464eac60bd292b2dbf98))
- **gaf**: Align input label text with placeholder left edge ([`f227349c`](https://github.com/zzChumo/GAF/commit/f227349c238f62ddd9954d107a215e7aa590be9a))

### Refactoring

- **gaf**: Make topBar sidenav menu button an explicit action item ([`06549957`](https://github.com/zzChumo/GAF/commit/065499577e59fea50760d5252ccc28bcb49252d7))
- **gaf**: Unify top bar layout and 54px height from CUI into GAF ([`e06db8da`](https://github.com/zzChumo/GAF/commit/e06db8daed76186a85a7bd5629082ecde7aefe9b))
- **gaf**: Move bottom bar from CUI into GAF with JS item visibility control ([`200f0150`](https://github.com/zzChumo/GAF/commit/200f015058ed793283c7051291ace5d92ee36197))
- **cui**: Drive pane visibility from one data-tab attribute ([`b036fc86`](https://github.com/zzChumo/GAF/commit/b036fc86ee632b0a3990f475d0240d04615402bf))
- **css**: Scope the base typography to body.bg with :where() ([`9509d97a`](https://github.com/zzChumo/GAF/commit/9509d97aae8f8ca2f7c88e4144c370c7ac1d7938))
- **js**: Move Ripplet out of the core and stamp asset URLs from one place ([`3f826f36`](https://github.com/zzChumo/GAF/commit/3f826f36a1e91ee1350484dad4963ec3cce7ae34))
- **css**: Replace hard-coded colours, radii and z-index with tokens ([`9d356df6`](https://github.com/zzChumo/GAF/commit/9d356df68e7543716758ace3db896b32c4eb3053))
- **css**: Move the demo-only component rules out of the core ([`2b93b805`](https://github.com/zzChumo/GAF/commit/2b93b805a9a84b3508fc80848411d21bdadd538d))
- **css**: Declare the cascade order with @layer ([`e8c89fec`](https://github.com/zzChumo/GAF/commit/e8c89fec8c15fe057126d75f4034aa092201c390))

### Styles

- **gaf**: Set top bar title font size to 21px ([`16c21a7a`](https://github.com/zzChumo/GAF/commit/16c21a7a78185b82be1b42eabd585ed077597175))

### Documentation

- **demo**: Update GAF version label in V3 demo to V3.12 ([`318ef67d`](https://github.com/zzChumo/GAF/commit/318ef67d08bcc90d5dcc6374b74d988fd067a3a5))
- Improved readability ([`bb709b22`](https://github.com/zzChumo/GAF/commit/bb709b22100de9682346c76fde907288120a1af5))

### Build

- Add release CD workflow to build and attach min.js and min.css ([`6cc23dfd`](https://github.com/zzChumo/GAF/commit/6cc23dfd68cd42c598a17daeecb296e7fea5d7c0))
- Add GitHub Actions workflow for static verification ([`4af9471a`](https://github.com/zzChumo/GAF/commit/4af9471a276a763ca17bcd6f3c2302dbf3693d09))

### Miscellaneous

- **scripts**: Add a verification script for the static tree ([`4f014e26`](https://github.com/zzChumo/GAF/commit/4f014e267b664a397607de7c8f5be475832d666b))

## [3.12-1.00_Alpha] - 2026-12-10

### Features

- **cui**: Add setTitleShift() to calibrate the top bar title ([`c6cde310`](https://github.com/zzChumo/GAF/commit/c6cde3106b3f6415096d9620d06bfbd0c444846c))
- **cui**: Make the top-bar title shift tunable and add measureTopBar() ([`291a7ceb`](https://github.com/zzChumo/GAF/commit/291a7cebe6ccbe507630c3f24aad80329d5b04b8))
- **CUI-V3**: Add the wide-screen two-column layout as a responsive breakpoint ([`6b9ce9f3`](https://github.com/zzChumo/GAF/commit/6b9ce9f3acf72782025680d97afa02ec81857f90))
- **CUI-V3**: Merge GAF 3.12 framework updates into ChatUI 1.00 ([`a4a40cc3`](https://github.com/zzChumo/GAF/commit/a4a40cc3a6769cc2de41649dd48981b8a86b6860))
- **CUI-V2**: Replace static mock with the GAF CUI shell extracted from the zzChat APK ([`f468017e`](https://github.com/zzChumo/GAF/commit/f468017e7a9599cae2f017bc24dbdd818ae88b44))

### Bug Fixes

- **gaf,cui**: Put the top-bar title on the icon axis in both demos ([`1bd3db77`](https://github.com/zzChumo/GAF/commit/1bd3db77b19878927f9617fc5e10cd7057814a1b))
- **gaf,cui**: Align top bar title and build dialogs from JavaScript ([`385e9565`](https://github.com/zzChumo/GAF/commit/385e9565484378603c0d2a12d7294d6791d80cf1))
- **CUI-V3,V3**: Layer backdrop/alert above sidenav, cap alert width, and support backdrop dismiss ([`4157e7fe`](https://github.com/zzChumo/GAF/commit/4157e7fef42f7789c10e7e3607795b3f41ef7fd1))
- **CUI-V3**: Center right-pane hint text across wide viewports ([`7304a23e`](https://github.com/zzChumo/GAF/commit/7304a23e778b597a68a512254fd1dfb6a2c6ee5d))
- **CUI-V3**: Align top bar icons, equalize bottom spacing, and switch right pane on tab click ([`2b52173c`](https://github.com/zzChumo/GAF/commit/2b52173c76fedfdd6ddda2dff4485e617ca62acb))
- **CUI-V3**: Blend wide top bar, align more_vert icon, and keep bottom corners unclipped ([`ecffd805`](https://github.com/zzChumo/GAF/commit/ecffd805da95d41d61ac5453ff5aceaa4e742d6c))
- **CUI-V2**: Clip off-screen tab pages inside a fixed viewport container ([`8829a71a`](https://github.com/zzChumo/GAF/commit/8829a71a7ef86620cf8d41d3cad54a2841510e14))

### Refactoring

- **gaf,cui**: Align the top bar title with icon metrics instead of a pixel nudge ([`af2caef7`](https://github.com/zzChumo/GAF/commit/af2caef7db2e5004e3a31b4b7cb29627c0bde703))
- Modularize GAF and CUI into standalone CSS/JS libraries with opt-in wide mode ([`13116650`](https://github.com/zzChumo/GAF/commit/131166502a8d761e20c73e97932732d8522b44e2))
- Rename CUI-V2 to CUI-V3 ([`9f51b6bf`](https://github.com/zzChumo/GAF/commit/9f51b6bf108b9a1a596729d98360eb48620aea8d))
- Split demos into V3/ and CUI-V2/ directories ([`9d0a5c9f`](https://github.com/zzChumo/GAF/commit/9d0a5c9f496ad6dc50c4671f0a2e2de35b04963b))

### Styles

- **cui**: Vertically align top bar title with icon buttons ([`746d071b`](https://github.com/zzChumo/GAF/commit/746d071b9cc0b2a1bb5d2dbba78a145b84f14276))
- **CUI-V3**: Hide first bottom-bar tab on wide screens and align sidenav icon ([`4ef47ab9`](https://github.com/zzChumo/GAF/commit/4ef47ab942d131908f335b8e5bfedf305d65b92d))
- **CUI-V3**: Use 2% horizontal margins on the wide right pane ([`7960cf39`](https://github.com/zzChumo/GAF/commit/7960cf39a1b685ed270fda25a2bdffc610b65c70))

### Miscellaneous

- **demo**: Refetch assets under a new version tag ([`3892a1f7`](https://github.com/zzChumo/GAF/commit/3892a1f73056ecb2851a737e6dc4bdc99f022f63))
- Relicense from MIT to WTFPL ([`915e3cdf`](https://github.com/zzChumo/GAF/commit/915e3cdf3aff8fe9edfba0646c43bf4763e15d3e))
