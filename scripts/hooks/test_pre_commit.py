import os
from pathlib import Path
import subprocess
import tempfile
import unittest


HOOK = Path(__file__).with_name("pre-commit").resolve()


class PreCommitTests(unittest.TestCase):
    def setUp(self):
        self.temporary_directory = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary_directory.cleanup)
        self.root = Path(self.temporary_directory.name).resolve()
        self.calls = self.root / "calls"
        self.environment = {
            **os.environ,
            "CALLS": str(self.calls),
            "FAIL_PROJECT": "",
            "GIT_CONFIG_NOSYSTEM": "1",
            "GIT_CONFIG_GLOBAL": os.devnull,
        }
        self.git("init", "--initial-branch=feature")
        for project in ("src/frontend", "tests"):
            directory = self.root / project
            directory.mkdir(parents=True)
            (directory / "yarn.lock").write_text("initial\n")
        self.git("add", ".")
        self.git(
            "-c", "user.name=Hook Test",
            "-c", "user.email=hook@example.invalid",
            "-c", "core.hooksPath=/dev/null",
            "commit", "-m", "Initial fixture",
        )
        binary_directory = self.root / "bin"
        binary_directory.mkdir()
        yarn = binary_directory / "yarn"
        yarn.write_text(
            '#!/bin/sh\n'
            'printf "%s:%s\\n" "$PWD" "$*" >> "$CALLS"\n'
            '[ "$PWD" != "$FAIL_PROJECT" ]\n'
        )
        yarn.chmod(0o755)
        self.environment["PATH"] = f"{binary_directory}:{os.environ['PATH']}"

    def git(self, *arguments):
        return subprocess.run(
            ["git", *arguments],
            cwd=self.root,
            env=self.environment,
            check=True,
            capture_output=True,
            text=True,
        )

    def stage_lockfile(self, project):
        path = self.root / project / "yarn.lock"
        path.write_text("updated\n")
        self.git("add", str(path))

    def run_hook(self, directory=None):
        return subprocess.run(
            ["sh", str(HOOK)],
            cwd=directory or self.root,
            env=self.environment,
            capture_output=True,
            text=True,
        )

    def assert_calls(self, *projects):
        actual = self.calls.read_text().splitlines() if self.calls.exists() else []
        expected = [f"{self.root / project}:dedupe --check" for project in projects]
        self.assertEqual(actual, expected)

    def test_refuses_main(self):
        self.git("branch", "-m", "main")
        result = self.run_hook()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("refusing commit on 'main'", result.stderr)
        self.assert_calls()

    def test_skips_unrelated_changes(self):
        (self.root / "README.md").write_text("fixture\n")
        self.git("add", "README.md")
        self.assertEqual(self.run_hook().returncode, 0)
        self.assert_calls()

    def test_checks_only_staged_frontend_lockfile_from_subdirectory(self):
        self.stage_lockfile("src/frontend")
        self.assertEqual(self.run_hook(self.root / "tests").returncode, 0)
        self.assert_calls("src/frontend")

    def test_checks_only_staged_tests_lockfile(self):
        self.stage_lockfile("tests")
        self.assertEqual(self.run_hook().returncode, 0)
        self.assert_calls("tests")

    def test_checks_both_staged_lockfiles(self):
        self.stage_lockfile("src/frontend")
        self.stage_lockfile("tests")
        self.assertEqual(self.run_hook().returncode, 0)
        self.assert_calls("src/frontend", "tests")

    def test_propagates_dedupe_failure(self):
        self.stage_lockfile("tests")
        self.environment["FAIL_PROJECT"] = str(self.root / "tests")
        self.assertNotEqual(self.run_hook().returncode, 0)
        self.assert_calls("tests")

    def test_refuses_partially_staged_lockfile(self):
        self.stage_lockfile("src/frontend")
        (self.root / "src/frontend/yarn.lock").write_text("unstaged\n")
        result = self.run_hook()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("stage all changes", result.stderr)
        self.assert_calls()


if __name__ == "__main__":
    unittest.main()
