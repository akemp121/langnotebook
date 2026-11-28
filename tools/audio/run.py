#!/usr/bin/env python3
"""Bootstrap the external, pinned audio environment; never use the app's .venv."""
import os
from pathlib import Path
import subprocess
import sys

TOOLS = Path(__file__).resolve().parent
REPO = TOOLS.parent.parent


def external(path):
    path = Path(path).expanduser().resolve()
    if path == REPO or REPO in path.parents:
        raise ValueError("Audio environment/cache must be outside the app repository")
    return path


def main():
    if any(arg in sys.argv[1:] for arg in ("--dry-run", "--help", "-h")):
        subprocess.run([sys.executable, str(TOOLS / "generate.py"), *sys.argv[1:]], check=True)
        return
    subprocess.run([sys.executable, str(TOOLS / "generate.py"), *sys.argv[1:], "--dry-run"],
                   stdout=subprocess.DEVNULL, check=True)
    root = external(os.environ.get("LANGNOTEBOOK_AUDIO_HOME", "~/.cache/langnotebook-audio"))
    root.mkdir(parents=True, exist_ok=True)
    env = os.environ.copy()
    for key, child in {"UV_CACHE_DIR": "uv", "HF_HOME": "huggingface", "TORCH_HOME": "torch",
                       "NLTK_DATA": "nltk", "XDG_CACHE_HOME": "cache",
                       "UV_PYTHON_INSTALL_DIR": "python", "TMPDIR": "tmp",
                       "HF_HUB_CACHE": "huggingface/hub", "HUGGINGFACE_HUB_CACHE": "huggingface/hub",
                       "TRANSFORMERS_CACHE": "huggingface/hub",
                       "PYTORCH_TRANSFORMERS_CACHE": "huggingface/hub",
                       "PYTORCH_PRETRAINED_BERT_CACHE": "huggingface/hub"}.items():
        cache = external(root / child)
        cache.mkdir(parents=True, exist_ok=True)
        env[key] = str(cache)
    env["HF_HUB_DISABLE_IMPLICIT_TOKEN"] = "1"
    env["PYTHONNOUSERSITE"] = "1"
    env.pop("PYTHONPATH", None)
    env.pop("PYTHONHOME", None)
    env.pop("VIRTUAL_ENV", None)
    # Validate the target, but preserve the venv symlink path: resolving it for
    # execution would select uv's base interpreter on subsequent invocations.
    external(root / "venv")
    python = root / "venv" / "bin" / "python"
    external(python)
    def run(*args):
        subprocess.run(args, env=env, cwd=root, check=True)
    if not python.exists():
        run("uv", "venv", "--python", "3.9.25", str(python.parent.parent))
    run("uv", "pip", "install", "--python", str(python), "setuptools==80.10.2", "wheel==0.45.1")
    run("uv", "pip", "sync", "--python", str(python), "--no-build-isolation", str(TOOLS / "requirements.txt"))
    run("uv", "run", "--no-project", "--python", str(python), str(TOOLS / "generate.py"), *sys.argv[1:])


if __name__ == "__main__":
    main()
