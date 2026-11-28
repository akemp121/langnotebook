# Offline pronunciation generation (not an app dependency)

Prerequisites: `uv` (tested 0.13.10), Git, network access for the first run, and
Linux x86_64 (the evaluated platform). Python **3.9.25** is fetched by uv. It is
end-of-life: use this environment only for trusted offline generation, not as an
app service. Other operating systems/interpreters are not verified by this lock.

From the repository root, regenerate **all** curated entries:

```sh
python3 tools/audio/run.py
```

Or select stable IDs (not words, preserving contexts/diacritics):

```sh
python3 tools/audio/run.py --ids es-ch01-hola-isolated-v1 es-ch01-nino-isolated-v1
```

Use `--dry-run` with either command to validate/list without installing,
downloading, or writing anything. Unknown/duplicate IDs and unsupported catalog
models/settings fail before synthesis. The manifest is curated; this does not
scrape lessons or modify `pronunciations.json`/its existing approvals.

## Isolation and pins

`run.py` uses `uv venv`, `uv pip sync`, and `uv run --no-project` with explicit
Python/environment paths. It ignores an activated environment and never installs
into the Expo app, system Python, or the repository's existing `.venv`.
The venv, uv downloads/builds, Hugging Face models, Torch and NLTK caches live in
`~/.cache/langnotebook-audio/`. Set `LANGNOTEBOOK_AUDIO_HOME` to another **external**
absolute directory if needed; paths resolving inside this repo are rejected.
Expect several GB of downloads, including the evaluated PyTorch distribution's
CUDA dependencies even though inference is CPU-only. Delete the external directory
to remove everything. No credentials are needed for these public models; implicit
Hugging Face token use is disabled. Do not put tokens or weights in this repo.

`requirements.txt` snapshots the evaluation sandbox's complete installed versions,
replacing its editable MeloTTS path with the exact Git commit, and adds pinned
wheel for isolated tool builds. Builds use pinned setuptools/wheel, not unpinned
build isolation. This is a version lock for the tested platform, not a
cross-platform or cryptographic package lock. One inherited metadata conflict is
retained deliberately rather than silently changing the evaluated pins:
`uv pip check` reports Gradio 4.44.1 wants urllib3 2.x, whereas the tested
boto3/botocore environment uses urllib3 1.26.20. Gradio is an unused upstream UI
dependency; this batch path never imports or starts it. Do not use this environment
to run the upstream web UI. Both fresh installation and batch generation were
verified despite that optional-UI metadata conflict. The model config and checkpoint
are fetched at `dbb5496df39d11a66c1d5f5a9ca357c3c9fb95fb` and passed directly to
MeloTTS, bypassing its mutable default downloads. Tokenizer revisions (including
unused languages imported by upstream) and checksums for import-time NLTK data
are pinned in `generate.py`. The unused Japanese importer uses pinned
`unidic-lite` rather than downloading a full dictionary; Spanish processing is
unchanged. No runtime TTS, JS dependencies, app imports, or asset writes are added.

## Candidates and reproducibility

Every invocation creates a **new** ignored `tools/audio/staging/candidates-*/`
directory. There is deliberately no output-path or overwrite flag. Existing
candidates, the approved external WAVs, and `assets/` are never targets. Outputs
are mono 44.1 kHz PCM16 WAV, with Melo's final 50 ms pad removed and exactly
13,230 zero samples (300 ms) appended and checked after encoding. There is no
speech trimming, normalization, respelling, or MP3 conversion in this task.

Generation uses explicit evaluated defaults (`sdp_ratio=0.2`, `noise_scale=0.6`,
`noise_scale_w=0.8`, speed 1), CPU deterministic algorithms, one Torch thread,
and a per-ID seed derived from SHA-256. All/subset selection or ordering therefore
does not change a clip's random seed. `generation.json` records seeds, revisions,
settings, environment, input/version-lock hashes and output SHA-256s.
The evaluation did **not** record a seed; these are new reproducible candidates,
not a promise to reproduce the already-approved hashes. Byte identity is only
expected on the same pinned environment/hardware; changes in CPU math/platform
can still matter. Re-review every generated/final-encoded file before promotion;
this tool neither approves candidates nor changes practice gates.

Approval, original hashes, provenance and distribution terms:
[`docs/audio/README.md`](../../docs/audio/README.md). Asset conversion/promotion
and app playback remain separate tasks.

Dependency-free tool tests:

```sh
python3 -m unittest discover -s tests -p 'test_audio_generation.py'
```

## Verification in this checkout

- Fresh external environment bootstrap + selected `hola` generation: passed.
- `python3 tools/audio/run.py`: generated all four WAVs, validating their encoded
  sample rate, mono format and silent tail.
- Repeated command selecting `niño` then `hola`: passed; both SHA-256s exactly
  matched the all-entry run. The original evaluation environment also produced
  the same seeded `hola` bytes. Each invocation used a separate staging directory.
- Original four approved WAV hashes still match the provenance table; no shipped
  assets, app dependencies, or runtime files changed. No new listening approval
  or device/playback verification is claimed.
- Tool unit tests: 8 passed. `npx expo lint`, `npx tsc --noEmit`, and
  `node --test tests/*.test.cjs` (88 tests): passed. `git diff --check`: passed.
- Full Python discovery was attempted: the tool tests pass, but six existing
  harness-test modules cannot import `run_harness`, which is absent from this
  checkout. The optional `uv pip check` reports the inherited Gradio conflict
  described above. Neither failure is represented as a passing check.
