# MeloTTS Spanish evaluation

Status: **owner-approved for the first Spanish pronunciation models (2026-11-28).** The project owner listened to the four exact candidate files below and approved their sound. These exact WAV bytes are now bundled at `assets/audio/es/` and indexed by `assets/audio/manifest.json`; they were copied byte-for-byte without re-encoding. Playback has not been device/browser verified.

## Review files

WAVs are in `/home/akemp121/projects/melo-tts/review/`:

| Target | Candidate | SHA-256 |
| --- | --- | --- |
| `hola` | `ES_hola.wav` | `5451879af253ccd33d72cd9161b21465c44a84f4d132a63353048e87921bfc72` |
| `casa` | `ES_casa.wav` | `86d3658b8f90fb541847ff9d4031581daf4fde088030f0403fbdee0d42f085a5` |
| `niño` | `ES_niño.wav` | `a6017a69408699f56eb15fb029198e45c9691eb1fffb44d4ae950f2c53eb269e` |
| `está` | `ES_está.wav` | `52bd1de9bef53e81379e9f8c637779070485b7d090a0b56419ddb692cf659dec` |

All are 44.1 kHz, mono, 16-bit PCM WAV. The generator verifies the final 13,230 samples are zero-valued, exactly 300 ms at 44.1 kHz. It removes MeloTTS's built-in final 50 ms segment pad, then appends the requested 300 ms. It does no speech trimming, normalization, or text alterations. The project owner approved the pronunciation and endings for these exact hashes. Any later re-generation, format conversion, or audio edit creates new assets that must be re-reviewed before replacing these files.

Generator and run command:

```bash
cd /home/akemp121/projects/melo-tts
.venv/bin/python generate_review.py --out review
```

`generate_review.py` supports selecting a subset with `--words hola niño` and uses MeloTTS's documented Spanish setup: `TTS(language="ES", device="cpu")`, speaker key `ES`, speed `1.0`.

## In-repo candidate generation

The pinned, tool-only workflow now lives under [`tools/audio/`](../../tools/audio/README.md).
From the repository root, run `python3 tools/audio/run.py` for all curated entries,
or add `--ids es-ch01-hola-isolated-v1` for selected candidates. It uses uv and
Python 3.9.25 in an external environment and writes only to ignored staging;
it never replaces these approved review files or shipped assets. The seeded
workflow produces new candidates requiring fresh listening review, not the
unrecorded random state of the evaluation. See the tool README for pins,
isolation, outputs, and verification limitations.

## Reproduction provenance

- MeloTTS repository: `myshell-ai/MeloTTS`, code revision `209145371cff8fc3bd60d7be902ea69cbdb7965a`; package version from `setup.py`: `0.1.2`.
- Spanish Hugging Face model: `myshell-ai/MeloTTS-Spanish`, downloaded revision `dbb5496df39d11a66c1d5f5a9ca357c3c9fb95fb`; config identifies speaker `ES` as ID `0` and output sample rate 44,100 Hz.
- Python: `3.9.25`, matching the upstream install guide's stated tested version (Ubuntu 20.04/Python 3.9). Python 3.9 is end-of-life; keep this strictly as an isolated generation environment and revisit a supported interpreter before making the workflow durable.
- Installed core versions: PyTorch `2.8.0`, torchaudio `2.8.0`, Transformers `4.27.4`, librosa `0.9.1`, NumPy `1.26.4`, SoundFile `0.13.1`, UniDic `1.1.0` / dictionary `3.1.0+2021-08-31`, setuptools `80.10.2`, boto3/botocore `1.35.99`.
- Followed upstream `pip install -e .` and `python -m unidic download`. Current loose transitive dependencies initially selected an incompatible boto3/botocore pair; generation required updating both to `1.35.99`. Setuptools also needed pinning below 81 because the repository's librosa imports `pkg_resources`. Preserve these environment pins if this generator is adopted. CPU inference worked; install emitted upstream deprecation/EOL warnings but no synthesis errors.
- Audio generation was CPU-only. Exact text for each separate synthesis: `hola`, `casa`, `niño`, `está`; `ES` speaker; speed `1.0`; no prosody instructions.

## License/source notes

The official [MeloTTS repository](https://github.com/myshell-ai/MeloTTS) and [Spanish model card](https://huggingface.co/myshell-ai/MeloTTS-Spanish) identify MIT licensing. Distribution decision for this phase: use the owner-approved generated WAV clips as lesson assets; do not ship the MeloTTS Python environment, model weights, or generator dependencies in the app. This is a record of upstream license declarations, not legal advice or a definitive legal determination about rights in generated audio. If the generation tool or its environment is later redistributed, review and include notices for its separate dependencies. Do not label the clips as FSI audio.

## References

- [Official MeloTTS installation and Spanish usage](https://github.com/myshell-ai/MeloTTS/blob/main/docs/install.md)
- [Official MeloTTS requirements](https://github.com/myshell-ai/MeloTTS/blob/main/requirements.txt)
- [Spanish model card](https://huggingface.co/myshell-ai/MeloTTS-Spanish)
- [Spanish model config](https://huggingface.co/myshell-ai/MeloTTS-Spanish/blob/main/config.json)

## Decision

Kokoro was rejected and its generated comparison artifacts were deleted. MeloTTS Spanish speaker `ES` is approved for the first lesson's pronunciation models. These exact files are approved and stored under `assets/audio/`; they still need shared app playback integration and device/browser verification before the practice gate can be removed.
