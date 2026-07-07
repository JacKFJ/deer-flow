from typing import Annotated

from langchain.tools import InjectedToolCallId, tool
from langchain_core.messages import ToolMessage
from langgraph.types import Command

from deerflow.config.paths import VIRTUAL_PATH_PREFIX
from deerflow.sandbox.tools import ensure_sandbox_initialized, get_thread_data, is_local_sandbox, resolve_and_validate_user_data_path, validate_local_tool_path
from deerflow.tools.types import Runtime

_SUPPORTED_PREFIX = f"{VIRTUAL_PATH_PREFIX}/"


@tool("resolve_real_path", parse_docstring=True)
def resolve_real_path_tool(
    runtime: Runtime,
    virtual_path: str,
    tool_call_id: Annotated[str, InjectedToolCallId],
) -> Command:
    """Resolve a sandbox virtual path to a real host path when available.

    Use this tool when the user asks where a `/mnt/user-data/...` path lives on
    the host machine in local development mode.

    When to use the resolve_real_path tool:
    - When a user cannot open a `/mnt/user-data/...` path directly
    - When you need to explain where a sandbox path is stored on the host

    When NOT to use the resolve_real_path tool:
    - For reading file contents (use `read_file` instead)
    - For listing directories (use `ls` instead)
    - For non-`/mnt/user-data/...` paths

    Args:
        virtual_path: Absolute sandbox path under `/mnt/user-data/`, such as `/mnt/user-data/workspace/report.md`.
    """
    if not virtual_path.startswith(_SUPPORTED_PREFIX):
        return Command(
            update={
                "messages": [
                    ToolMessage(
                        f"Error: Path must start with {_SUPPORTED_PREFIX}",
                        tool_call_id=tool_call_id,
                    )
                ]
            }
        )

    try:
        ensure_sandbox_initialized(runtime)
    except Exception as exc:
        return Command(
            update={
                "messages": [
                    ToolMessage(
                        f"Error: {exc}",
                        tool_call_id=tool_call_id,
                    )
                ]
            }
        )

    if not is_local_sandbox(runtime):
        return Command(
            update={
                "messages": [
                    ToolMessage(
                        "This run is not using the local sandbox, so there is no directly openable host path for this virtual path.",
                        tool_call_id=tool_call_id,
                    )
                ]
            }
        )

    thread_data = get_thread_data(runtime)
    try:
        validate_local_tool_path(virtual_path, thread_data, read_only=True)
        actual_path = resolve_and_validate_user_data_path(virtual_path, thread_data)
    except Exception as exc:
        return Command(
            update={
                "messages": [
                    ToolMessage(
                        f"Error: {exc}",
                        tool_call_id=tool_call_id,
                    )
                ]
            }
        )

    return Command(
        update={
            "messages": [
                ToolMessage(
                    f"Virtual path: {virtual_path}\nHost path: {actual_path}",
                    tool_call_id=tool_call_id,
                )
            ]
        }
    )
