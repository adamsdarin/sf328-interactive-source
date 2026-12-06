# Build facts (generated, do not hand-edit)

Produced by `01_TOOL/make_build_facts.py` on 2026-12-06. Every value is read from
the build, from a test run of it, or from the script that owns it.

| | |
|---|---|
| **File** | `SF328_Interactive_v1.0.0.HTM` |
| **Release** | `1.0.0` |
| **Form** | SF 328 (Rev. 7/2026) |
| **Size** | 768,139 bytes |
| **SHA-256** | `15e92f4f5f2cca9fe01524ed2fc93fcae7f3399086604b32afcd31ae82b2a389` |
| **Regression assertions** | 186 |

## Component split

Shares are of the shipped file. The form is stored base64-encoded, which is
larger than the PDF it decodes to; both sizes are given.

| Component | In the file | Decoded | Share of file |
|---|---|---|---|
| pdf-lib 1.17.1 (MIT) | 525,667 UTF-8 bytes | | 68.4% |
| SF 328, dynamic XFA, decrypted | 83,656 chars | 62,741 bytes | 10.9% |
| **Application code** | **144,798 UTF-8 bytes** | | **18.9%** |
| Markup and CSS | 14,018 UTF-8 bytes | | 1.8% |

Not the author's code: **79.3%** of the file.

## Component hashes

```
pdf-lib block (as embedded)       1cd7d1f51f15de482b8e9cb7712539632a0ddefc289aa93fea9f2b145f78c9fb
SF328_XFA_B64 (decoded)           6d32c58fdcaf0d9ae857a6621d84ec8a2aa107bc8a5ac1d82c1df385779b9c9e
Official download (dcsa.mil)      6ba83c447c0f926caa1eb9be09058f180f6adf27ed72f6f148d64908bb68a3ab  (57,143 bytes, encrypted)
```

The decoded form is the official download with its empty-password encryption
removed and nothing else changed; `official_form/prepare_official_form.py`
reproduces it from your own download. `rebuild_kit/verify_pdflib.py` compares
the library with the npm release.

## Regenerate

```
cd 01_TOOL
node sf328_regression.js > TEST_RESULT.txt
python make_build_facts.py
```
