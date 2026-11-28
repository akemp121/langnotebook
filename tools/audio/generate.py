#!/usr/bin/env python3
"""Generate unapproved Spanish WAV candidates, never shipped/approved assets."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import random
import re
import sys
import tempfile
import unicodedata
import urllib.request

TOOLS = Path(__file__).resolve().parent
REPO = TOOLS.parent.parent
MODEL_REVISION = "dbb5496df39d11a66c1d5f5a9ca357c3c9fb95fb"
CODE_REVISION = "209145371cff8fc3bd60d7be902ea69cbdb7965a"
# Upstream imports tokenizers for every language, even for Spanish synthesis.
TOKENIZERS = {
    "bert-base-uncased": "86b5e0934494bd15c9632b12f734a8a67f723594",
    "bert-base-multilingual-uncased": "7cbf9a625e29989f6b9c6c2fa68234c304f7e38f",
    "dccuchile/bert-base-spanish-wwm-uncased": "d1c9c4565c9d6731e57ed7f027b802697bad861e",
    "dbmdz/bert-base-french-europeana-cased": "b895c3cf291f7bf4c15639078a6bee0b3e272c5b",
    "kykim/bert-kor-base": "1779cc0982ada0216dd6de0dd4e86fb78201926d",
    "tohoku-nlp/bert-base-japanese-v3": "65243d6e5629b969c77309f217bd7b1a79d43c7e",
}
SYNTHESIS = {"sdp_ratio": 0.2, "noise_scale": 0.6, "noise_scale_w": 0.8}


def selected_clips(ids):
    clips = json.loads((TOOLS / "pronunciations.json").read_text(encoding="utf-8"))["clips"]
    by_id = {c["id"]: c for c in clips}
    if len(by_id) != len(clips):
        raise ValueError("Duplicate catalog IDs")
    if ids and (len(set(ids)) != len(ids) or set(ids) - by_id.keys()):
        raise ValueError("Unknown or duplicate selected IDs")
    selected = [by_id[i] for i in ids] if ids else clips
    for c in selected:
        s = c["settings"]
        if not re.fullmatch(r"[a-z0-9][a-z0-9-]*", c["id"]):
            raise ValueError("Unsafe clip ID")
        if not c["text"] or unicodedata.normalize("NFC", c["text"]) != c["text"]:
            raise ValueError("Expected nonempty NFC text")
        if (c["model"]["revision"] != MODEL_REVISION or c["model"]["codeRevision"] != CODE_REVISION
                or c["model"]["engine"] != "MeloTTS" or c["model"]["packageVersion"] != "0.1.2"
                or c["model"]["repository"] != "https://huggingface.co/myshell-ai/MeloTTS-Spanish"
                or c["voice"] != {"speakerKey": "ES", "speakerId": 0, "revision": MODEL_REVISION}
                or s != {"language": "ES", "device": "cpu", "speed": 1.0,
                         "inputType": "plain_text", "prosodyInstructions": None,
                         "randomSeed": None, "synthesisOverrides": None,
                         "postprocessing": {"removeBuiltInFinalSegmentPadMs": 50,
                             "appendSilenceMs": 300, "appendSilenceSamples": 13230,
                             "trimSpeech": False, "normalizeAudio": False, "alterText": False}}
                or c["outputFormat"] != {"container": "wav", "codec": "pcm_s16le",
                                         "sampleRateHz": 44100, "channels": 1, "bitDepth": 16}):
            raise ValueError("Unsupported catalog model/voice/settings/format; update generator explicitly")
    return selected


def prepare_imports():
    # These English resources are needed at import time, not used for Spanish.
    root = Path(os.environ["NLTK_DATA"])
    for name, digest in {
        "corpora/cmudict": "d07cca47fd72ad32ea9d8ad1219f85301eeaf4568f8b6b73747506a71fb5afd6",
        "taggers/averaged_perceptron_tagger": "e1f13cf2532daadfd6f3bc481a49859f0b8ea6432ccdcd83e6a49a5f19008de9",
    }.items():
        path = root / (name + ".zip")
        if not path.exists():
            path.parent.mkdir(parents=True, exist_ok=True)
            data = urllib.request.urlopen("https://raw.githubusercontent.com/nltk/nltk_data/gh-pages/packages/" + name + ".zip").read()
            if hashlib.sha256(data).hexdigest() != digest:
                raise ValueError("NLTK resource hash mismatch")
            path.write_bytes(data)
        if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
            raise ValueError("NLTK resource hash mismatch")
    # Avoid downloading the large full Japanese dictionary for an unused language.
    import unidic
    import unidic_lite
    unidic.DICDIR = unidic_lite.DICDIR
    import transformers
    original = transformers.AutoTokenizer.from_pretrained
    def pinned(name, *args, **kwargs):
        # The upstream Japanese tokenizer uses the old alias.
        if name == "cl-tohoku/bert-base-japanese-v3":
            name = "tohoku-nlp/bert-base-japanese-v3"
        kwargs["revision"] = TOKENIZERS[name]  # fail closed for unpinned downloads
        return original(name, *args, **kwargs)
    transformers.AutoTokenizer.from_pretrained = pinned


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ids", nargs="+", help="Stable catalog IDs; omit for all")
    parser.add_argument("--dry-run", action="store_true", help="Validate/list without downloads or writes")
    args = parser.parse_args()
    clips = selected_clips(args.ids)
    if args.dry_run:
        print(json.dumps([{ "id": c["id"], "text": c["text"]} for c in clips], ensure_ascii=False, indent=2))
        return
    if sys.version_info[:3] != (3, 9, 25):
        raise RuntimeError("Use tools/audio/run.py: Python 3.9.25 required")
    # Reject accidental invocation with an app-local environment or cache.
    for path in [sys.prefix, *(os.environ[k] for k in ("HF_HOME", "NLTK_DATA", "TORCH_HOME", "XDG_CACHE_HOME"))]:
        if Path(path).resolve() == REPO or REPO in Path(path).resolve().parents:
            raise RuntimeError("Environment and caches must be external to the repository")
    import numpy as np
    import soundfile as sf
    import torch
    from huggingface_hub import hf_hub_download
    prepare_imports()
    from melo.api import TTS
    # Melo's downloader otherwise follows mutable main. Supply both pinned paths.
    files = {name: hf_hub_download("myshell-ai/MeloTTS-Spanish", name, revision=MODEL_REVISION)
             for name in ("config.json", "checkpoint.pth")}
    torch.set_num_threads(1)
    torch.use_deterministic_algorithms(True)
    tts = TTS(language="ES", device="cpu", config_path=files["config.json"], ckpt_path=files["checkpoint.pth"])
    if (tts.hps.data.spk2id["ES"] != 0 or int(tts.hps.data.sampling_rate) != 44100
            or not getattr(tts.hps.data, "disable_bert", False)):
        raise RuntimeError("Unexpected model speaker/sample rate")
    staging = TOOLS / "staging"
    if staging.is_symlink():
        raise RuntimeError("Staging must not be a symlink")
    staging.mkdir(exist_ok=True)
    output = Path(tempfile.mkdtemp(prefix="candidates-", dir=staging))
    records = []
    for c in clips:
        # Per-ID seed independent of subset/order. Evaluation seed was not recorded.
        seed = int.from_bytes(hashlib.sha256(c["id"].encode()).digest()[:4], "big")
        random.seed(seed)
        np.random.seed(seed)
        torch.manual_seed(seed)
        audio = np.asarray(tts.tts_to_file(c["text"], 0, output_path=None, speed=1.0,
                                          quiet=True, **SYNTHESIS), dtype=np.float32).reshape(-1)
        if audio.size <= 2205 or not np.allclose(audio[-2205:], 0, atol=1e-7):
            raise RuntimeError("Expected built-in final 50 ms silence")
        audio = np.concatenate((audio[:-2205], np.zeros(13230, dtype=np.float32)))
        path = output / (c["id"] + ".wav")
        with path.open("xb") as stream:
            sf.write(stream, audio, 44100, format="WAV", subtype="PCM_16")
        encoded, rate = sf.read(path, dtype="int16")
        if rate != 44100 or encoded.ndim != 1 or np.any(encoded[-13230:]):
            raise RuntimeError("Encoded candidate tail/format validation failed")
        records.append({"id": c["id"], "text": c["text"], "seed": seed,
                        "file": path.name, "sha256": hashlib.sha256(path.read_bytes()).hexdigest()})
    import platform
    metadata = {"status": "unreviewed_candidates", "python": sys.version, "platform": platform.platform(),
                "machine": platform.machine(),
                "generatorSha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
                "modelRevision": MODEL_REVISION, "codeRevision": CODE_REVISION,
                "tokenizerRevisions": TOKENIZERS, "synthesis": SYNTHESIS,
                "threads": 1, "clips": records,
                "requirementsSha256": hashlib.sha256((TOOLS / "requirements.txt").read_bytes()).hexdigest(),
                "catalogSha256": hashlib.sha256((TOOLS / "pronunciations.json").read_bytes()).hexdigest()}
    (output / "generation.json").write_text(json.dumps(metadata, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(output)


if __name__ == "__main__":
    main()
