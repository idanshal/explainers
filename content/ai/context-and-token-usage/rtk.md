---
description: "Filter command output for coding agents, inspect full output, and evaluate the tradeoffs."
level: intermediate
---

# RTK

RTK (Rust Token Killer) is a command-line tool that filters or summarizes output from developer tools before it reaches an AI coding agent. A test run, for example, can produce hundreds of lines when the failure details are all the agent initially needs. RTK aims to reduce that input while preserving useful information.

It does not change the model's context window or guarantee a particular reduction in total cost. See [Context Optimization](context-optimization.md) for the distinction between reducing input and shortening responses, and a comparison with other tools.

## How It Fits into a Workflow

An agent runs a command through RTK, RTK runs the underlying tool and filters its output, and the agent reads the result. Supported filters include Git, tests, builds, and other command-line tools. You can invoke RTK explicitly or configure a supported agent integration to rewrite commands; what is available depends on the installed version and integration.

RTK also offers a configurable filtering pipeline and an optional, separately installed provider-traffic proxy. Command-output filtering does not require that proxy. Consult the project's documentation before enabling an integration or proxy and review what it can access.

## Using RTK

After installing RTK using the [project's instructions](https://github.com/rtk-ai/rtk), run supported commands with the `rtk` prefix:

```bash
rtk git status
rtk git log -10
rtk gain
```

The first two commands produce filtered Git output; `rtk gain` reports tracked savings. These figures describe tracked output, not necessarily savings across the whole conversation. Check `rtk --help` and the documentation for supported commands and agent-specific setup.

When a summary omits needed details, compare it with the unfiltered output:

```bash
rtk bypass git log -10
```

`bypass` runs the underlying command without filtering while still tracking usage. Rerunning a command can have side effects or produce different results, so use it only when rerunning is appropriate. For command output already elided by RTK, use `rtk recall` with the hash shown in the output when available.

## Limitations and Privacy

Filtering can remove context, warnings, or diagnostic details. A compact result is not proof that a command succeeded or that the omitted output is unimportant. Inspect full output when investigating unexpected behavior and use the repository's normal tests and review process.

RTK's documentation says telemetry is opt-in. Check `rtk telemetry status` and the current [privacy documentation](https://www.rtk-ai.app/guide/resources/telemetry) for your version and configuration. Separate integrations or proxies may have their own data handling and permissions.

## References

- [RTK documentation and source](https://github.com/rtk-ai/rtk)
- [RTK product overview](https://rtk-ai.app/)
- [RTK telemetry and privacy](https://www.rtk-ai.app/guide/resources/telemetry)