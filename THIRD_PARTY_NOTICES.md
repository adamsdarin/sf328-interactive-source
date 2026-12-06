# Third-party notices

The shipped `SF328_Interactive_vX.Y.Z.HTM` embeds third-party code and a U.S.
Government form. This file carries their notices, as their licences require,
and says how to confirm that what is embedded is what it claims to be.

The comment above the library block inside the HTML points here. If you
arrived from there, [Proving the pdf-lib block](#proving-the-pdf-lib-block)
is what you came for.

---

## pdf-lib 1.17.1 (MIT)

- Upstream: <https://github.com/Hopding/pdf-lib>
- Package: <https://www.npmjs.com/package/pdf-lib/v/1.17.1>
- Embedded file: `dist/pdf-lib.min.js`

Embedded rather than linked because the tool must run from `file://` with no
network and no install. A CDN reference or a `node_modules` dependency would
leave it non-functional for the people it is for.

```
MIT License

Copyright (c) 2019 Andrew Dillon

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### Components bundled inside that file

`dist/pdf-lib.min.js` is a bundle. These are compiled into it and are not
separately visible in the shipped HTML. The versions are the ranges pdf-lib
1.17.1 declares; the minified bundle does not record which exact release of
each was compiled in.

| Component | Declared by pdf-lib 1.17.1 | Licence | Upstream |
|---|---|---|---|
| `tslib` | `^1.11.1` | Apache-2.0 as embedded, see below | <https://github.com/microsoft/tslib> |
| `@pdf-lib/standard-fonts` | `^1.0.0` | MIT | <https://github.com/Hopding/standard-fonts> |
| `@pdf-lib/upng` | `^1.0.1` | MIT | <https://github.com/Hopding/UPNG.js> |
| `pako` | `^1.0.11` | MIT AND Zlib | <https://github.com/nodeca/pako> |

**tslib.** The helpers compiled into the bundle carry the Apache-2.0 notice
below. Microsoft later relicensed tslib to 0BSD (from 1.14.0); that does not
change the notice embedded in this bundle, so the Apache-2.0 text is the one
reproduced.

The notice is in the shipped file exactly as quoted here, immediately after
the library's opening wrapper. `.github/scripts/check_documentation.py` fails
the build if this quotation and the file ever differ.

```
/*! *****************************************************************************
    Copyright (c) Microsoft Corporation. All rights reserved.
    Licensed under the Apache License, Version 2.0 (the "License"); you may not use
    this file except in compliance with the License. You may obtain a copy of the
    License at http://www.apache.org/licenses/LICENSE-2.0

    THIS CODE IS PROVIDED ON AN *AS IS* BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
    KIND, EITHER EXPRESS OR IMPLIED, INCLUDING WITHOUT LIMITATION ANY IMPLIED
    WARRANTIES OR CONDITIONS OF TITLE, FITNESS FOR A PARTICULAR PURPOSE,
    MERCHANTABLITY OR NON-INFRINGEMENT.

    See the Apache Version 2.0 License for specific language governing permissions
    and limitations under the License.
    ***************************************************************************** */
```

Full Apache-2.0 text: <https://www.apache.org/licenses/LICENSE-2.0>

---

## Proving the pdf-lib block

The embedded block is byte-identical to the published `pdf-lib@1.17.1`
`dist/pdf-lib.min.js` once the header comment this project adds (the MIT
notice and a pointer here) is removed and the block's edge whitespace is
normalised to a single trailing newline.

Expected, for the upstream file:

```
sha256  0f9a5cad07941f0826586c94e089d89b918c46e5c17cf2d5a3c6f666e3bc694f
bytes   525099
```

Get the upstream file from npm and hash it yourself; do not trust the value
above:

```bash
npm pack pdf-lib@1.17.1
tar xzf pdf-lib-1.17.1.tgz
sha256sum package/dist/pdf-lib.min.js
```

Then confirm the shipped HTML contains exactly that:

```bash
python3 01_TOOL/rebuild_kit/verify_pdflib.py
```

The script extracts the block with the same code `split.py` uses, applies
that normalisation and nothing else, and compares. It exits non-zero on any
mismatch, and it runs on every push.

If it fails, check the ordinary cause first: the library was upgraded and the
constant in the script was not. `01_TOOL/CHANGELOG.md` will say.

---

## SF 328

One copy of the form is embedded. It is a work of the U.S. Government and is
not subject to copyright in the United States.

- Published by DCSA: <https://www.dcsa.mil/Industrial-Security/Foreign-Ownership-Control-or-Influence/>
- Form: <https://www.dcsa.mil/Portals/128/Documents/CTP/FOCI/sf-328%20(Aug%202026).pdf>

The copy embedded is that download with its empty-password encryption removed
and nothing else changed. [VERIFY.md](VERIFY.md#3-the-embedded-form) shows how
to reproduce it from your own download.

Embedding the form is not an endorsement by, and implies no relationship with,
DCSA, the Department of Defense or any other agency.
