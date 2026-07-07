"""Tests for resolving virtual sandbox paths to host paths."""

from types import SimpleNamespace

import deerflow.tools.builtins.resolve_real_path_tool as resolve_real_path_module
from deerflow.tools.builtins.resolve_real_path_tool import resolve_real_path_tool


def _make_runtime(thread_data: dict[str, str] | None, sandbox_id: str = "local:thread-1") -> SimpleNamespace:
    return SimpleNamespace(
        state={
            "sandbox": {"sandbox_id": sandbox_id},
            "thread_data": thread_data,
        },
        context={"thread_id": "thread-1"},
        config={},
    )


def _message_content(result) -> str:
    return result.update["messages"][0].content


def test_resolve_real_path_returns_host_path_for_local_sandbox(tmp_path) -> None:
    user_data = tmp_path / "threads" / "thread-1" / "user-data"
    workspace = user_data / "workspace"
    uploads = user_data / "uploads"
    outputs = user_data / "outputs"
    for directory in (workspace, uploads, outputs):
        directory.mkdir(parents=True)

    runtime = _make_runtime(
        {
            "workspace_path": str(workspace),
            "uploads_path": str(uploads),
            "outputs_path": str(outputs),
        }
    )

    result = resolve_real_path_tool.func(
        runtime=runtime,
        virtual_path="/mnt/user-data/workspace/TechnicalSolution/report.md",
        tool_call_id="tc-1",
    )

    assert _message_content(result) == (
        "Virtual path: /mnt/user-data/workspace/TechnicalSolution/report.md\n"
        f"Host path: {workspace / 'TechnicalSolution' / 'report.md'}"
    )


def test_resolve_real_path_initializes_local_sandbox_before_check(tmp_path, monkeypatch) -> None:
    user_data = tmp_path / "threads" / "thread-1" / "user-data"
    workspace = user_data / "workspace"
    uploads = user_data / "uploads"
    outputs = user_data / "outputs"
    for directory in (workspace, uploads, outputs):
        directory.mkdir(parents=True)

    runtime = SimpleNamespace(
        state={
            "thread_data": {
                "workspace_path": str(workspace),
                "uploads_path": str(uploads),
                "outputs_path": str(outputs),
            }
        },
        context={"thread_id": "thread-1"},
        config={},
    )

    def fake_ensure_sandbox_initialized(runtime_obj):
        runtime_obj.state["sandbox"] = {"sandbox_id": "local:thread-1"}
        return object()

    monkeypatch.setattr(
        resolve_real_path_module,
        "ensure_sandbox_initialized",
        fake_ensure_sandbox_initialized,
    )

    result = resolve_real_path_tool.func(
        runtime=runtime,
        virtual_path="/mnt/user-data/workspace/TechnicalSolution/report.md",
        tool_call_id="tc-lazy-init",
    )

    assert _message_content(result) == (
        "Virtual path: /mnt/user-data/workspace/TechnicalSolution/report.md\n"
        f"Host path: {workspace / 'TechnicalSolution' / 'report.md'}"
    )


def test_resolve_real_path_rejects_non_user_data_path() -> None:
    runtime = _make_runtime(thread_data={})

    result = resolve_real_path_tool.func(
        runtime=runtime,
        virtual_path="/tmp/report.md",
        tool_call_id="tc-2",
    )

    assert _message_content(result) == "Error: Path must start with /mnt/user-data/"


def test_resolve_real_path_explains_non_local_sandbox() -> None:
    runtime = _make_runtime(thread_data={}, sandbox_id="aio:thread-1")

    result = resolve_real_path_tool.func(
        runtime=runtime,
        virtual_path="/mnt/user-data/workspace/report.md",
        tool_call_id="tc-3",
    )

    assert (
        _message_content(result)
        == "This run is not using the local sandbox, so there is no directly openable host path for this virtual path."
    )


def test_resolve_real_path_rejects_traversal() -> None:
    runtime = _make_runtime(
        {
            "workspace_path": "/tmp/workspace",
            "uploads_path": "/tmp/uploads",
            "outputs_path": "/tmp/outputs",
        }
    )

    result = resolve_real_path_tool.func(
        runtime=runtime,
        virtual_path="/mnt/user-data/workspace/../../etc/passwd",
        tool_call_id="tc-4",
    )

    assert "Error:" in _message_content(result)
