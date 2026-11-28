"""Dependency-free checks for offline generation boundaries."""
import contextlib
import importlib.util
import io
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]


def load(name):
    spec = importlib.util.spec_from_file_location(name, ROOT / "tools/audio" / (name + ".py"))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


generator = load("generate")
runner = load("run")


class AudioGenerationTests(unittest.TestCase):
    def test_all_and_subset_preserve_unicode_and_catalog_order(self):
        clips = generator.selected_clips(None)
        self.assertEqual([c["text"] for c in clips], ["hola", "casa", "niño", "está"])
        ids = [clips[3]["id"], clips[2]["id"]]
        self.assertEqual([c["id"] for c in generator.selected_clips(ids)], ids)

    def test_unknown_and_duplicate_ids_fail_closed(self):
        for ids in [["../assets/audio"], ["missing"], ["es-ch01-hola-isolated-v1"] * 2]:
            with self.assertRaises(ValueError):
                generator.selected_clips(ids)

    def test_unsupported_settings_rejected_before_imports(self):
        original = generator.json.loads
        def changed(text):
            data = original(text)
            data["clips"][0]["settings"]["speed"] = 2
            return data
        with patch.object(generator.json, "loads", side_effect=changed):
            with self.assertRaises(ValueError):
                generator.selected_clips(None)

    def test_dry_run_does_not_bootstrap_or_write(self):
        with patch.object(sys, "argv", ["generate.py", "--dry-run"]), contextlib.redirect_stdout(io.StringIO()) as out:
            generator.main()
        self.assertIn("niño", out.getvalue())
        self.assertNotIn("torch", sys.modules)

    def test_external_paths_resolve_symlinks_and_reject_repo(self):
        for path in [ROOT, ROOT / ".venv", ROOT / "tools/audio/cache"]:
            with self.assertRaises(ValueError):
                runner.external(path)
        self.assertEqual(runner.external("/tmp/audio-env"), Path("/tmp/audio-env"))

    def test_bootstrap_uses_uv_and_external_explicit_paths(self):
        with tempfile.TemporaryDirectory() as directory:
            with patch.dict(runner.os.environ, {"LANGNOTEBOOK_AUDIO_HOME": directory,
                                                "VIRTUAL_ENV": str(ROOT / ".venv"),
                                                "HF_HUB_CACHE": str(ROOT / "weights")}):
                with patch.object(sys, "argv", ["run.py"]), patch.object(runner.subprocess, "run") as run:
                    runner.main()
            commands = [call.args[0:] for call in run.call_args_list]
            self.assertEqual(commands[1][0][:4], ("uv", "venv", "--python", "3.9.25"))
            self.assertIn("sync", commands[3][0])
            final = run.call_args_list[-1]
            self.assertEqual(final.args[0][:3], ("uv", "run", "--no-project"))
            self.assertNotIn("VIRTUAL_ENV", final.kwargs["env"])
            self.assertEqual(final.kwargs["env"]["HF_HUB_CACHE"], str(Path(directory) / "huggingface/hub"))

    def test_existing_venv_python_symlink_is_not_replaced_by_base_interpreter(self):
        with tempfile.TemporaryDirectory() as directory:
            python = Path(directory) / "venv/bin/python"
            python.parent.mkdir(parents=True)
            python.symlink_to(sys.executable)
            with patch.dict(runner.os.environ, {"LANGNOTEBOOK_AUDIO_HOME": directory}):
                with patch.object(sys, "argv", ["run.py"]), patch.object(runner.subprocess, "run") as run:
                    runner.main()
            command = run.call_args_list[-1].args[0]
            self.assertEqual(command[4], str(python))
            self.assertFalse(any(call.args[0][:2] == ("uv", "venv") for call in run.call_args_list))

    def test_staging_and_environments_ignored(self):
        for path in ["tools/audio/staging/candidates-test/clip.wav", ".venv/test", "tools/audio/.venv/test", "tools/audio/model.pth", ".env"]:
            result = subprocess.run(["git", "check-ignore", path], cwd=ROOT, capture_output=True)
            self.assertEqual(result.returncode, 0, path)


if __name__ == "__main__":
    unittest.main()
