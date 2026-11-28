---
description: "Reusable task guidance, how skills differ from tools, and compatibility checks."
level: intermediate
---

# Agent Skills

Skills supply reusable task-specific know-how to a coding agent. They are not separate agents, models, or permissions. Start with [AI Concepts](../foundations/concepts.md) for the vocabulary and [Coding Agents](../foundations/coding-agents.md) for the applications that use them.

## Instructions, Skills, and Tools

| Component | Purpose | Example |
| --- | --- | --- |
| Instructions | Set behavioral rules and project conventions | Follow the repository's existing test patterns |
| Skill | Package guidance for a particular kind of task | A workflow for investigating a failing test |
| Tool | Perform a callable operation | Read a file, edit a component, or run a test |

A skill might tell an agent how to choose a validation command. A tool executes the command, subject to the host's permissions. Merely loading a skill does not install its dependencies or authorize its scripts to run.

## Check Compatibility Before Installing

The open Agent Skills format packages guidance in a folder containing a `SKILL.md`, optionally accompanied by references, scripts, and other assets. Host products can differ in discovery, loading behavior, supported locations, and additional features; do not assume every package works unchanged in every assistant.

Before using a skill:

1. Check that the selected agent supports its format and installation location.
2. Read its instructions and inspect any scripts or installation commands.
3. Check dependencies and any network, filesystem, or credential access it requires.
4. Confirm that its recommendations fit the project rather than overriding existing conventions by default.
5. Validate its output with the same review and tests you would use for other agent-generated changes.

## A Skill in Practice

Suppose a team often asks its agent to fix failing tests. A `SKILL.md` could package a repeatable investigation workflow:

```markdown
---
name: investigate-failing-test
description: Investigate and fix a failing test using focused evidence.
---

# Investigate a failing test

1. Run the failing test and read the failure message.
2. Inspect the test and the relevant implementation.
3. Identify the cause and make a focused fix.
4. Rerun the failing test and report the result.
```

When a user asks the agent to investigate a failing test, the host may load this guidance. The skill describes what to do; tools still perform the actual file reads, edits, and test runs, subject to the host's permissions. The agent should adapt the workflow to the failure rather than assume every failure needs a code change.

A host may discover a skill from the name and description in its `SKILL.md` and load its full instructions when relevant. Discovery and loading depend on the host's configuration, so consult its documentation for supported locations and behavior.

## Related Guides

- [Tools in VS Code](../tools-and-integrations/tools-in-vscode.md): The operations an agent can call and the permissions governing execution.
- [MCP](../tools-and-integrations/mcp.md): Connections to servers exposing tools, resources, and prompts.
- [Context Optimization](../context-and-token-usage/context-optimization.md): Compare response-concision guidance with tools that reduce input context.

## References

- [Agent Skills format](https://agentskills.io/specification)
- [VS Code: Agent skills](https://code.visualstudio.com/docs/agent-customization/agent-skills)