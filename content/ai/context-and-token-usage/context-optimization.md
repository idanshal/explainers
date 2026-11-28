---
catalogTitle: "Context Optimization"
description: "Reduce noisy input and compare tools such as RTK, Context Mode, and Caveman."
level: intermediate
---

# Context Optimization for Coding Agents

Reducing token use can mean changing what an agent reads, what it writes, or both. These are different interventions with different tradeoffs. For definitions of tokens, prompts, and context windows, see [AI Concepts](../foundations/concepts.md).

## Input Reduction Versus Output Concision

| Approach | What changes | Main risk |
| --- | --- | --- |
| Filter command output or retrieved pages | Less input reaches the model. | Important diagnostics or qualifications may be removed. |
| Request concise responses | The model generates less output. | Necessary explanation or uncertainty may be omitted. |
| Adjust model or effort routing | Different execution choices handle a task. | Suitability depends on the task and configuration, not just token count. |

A reduction in one command's output is not the same percentage reduction in total context, latency, or cost. Keep a way to inspect full output when details matter, and evaluate quality as well as usage.

## Choosing What to Reduce

Start by identifying the information needed for the task. A targeted search or a focused test can reduce input without hiding relevant detail. Filter long command output when a summary is useful, but inspect the full result when a failure or an unexpected outcome needs investigation.

Shorter responses reduce output, not the information already supplied to the model. Ask for concise explanations without suppressing necessary evidence, uncertainty, or warnings. Model and effort selection can also affect cost and quality, but it does not replace good context selection or verification.

## Context Optimization Tools

These tools approach the same problem from different directions. Their features overlap, so compare the specific components you intend to use:

| Tool | Approach | When it may help | What to check |
| --- | --- | --- | --- |
| [RTK](rtk.md) | Filters and summarizes supported command output before an agent reads it. | Tests, builds, or Git commands produce noisy results. | Important lines may be omitted; inspect full output when needed. |
| [Context Mode](https://github.com/mksglu/context-mode) | Runs work locally and indexes large outputs for selective retrieval. | An agent needs to search large tool results without putting all of them in context. | Retrieval may miss relevant details; review local data storage and the integration's permissions. |
| [Caveman](https://github.com/JuliusBrussee/caveman) | Offers response-concision guidance and separate input-compression components. | Responses are unnecessarily long or tool output needs compression. | Concise responses can omit nuance; enabling a skill does not necessarily enable input compression. |

Support and behavior depend on the tool version, agent, and configuration. Review installation, permissions, data handling, and any proxy or network features before enabling an integration. These tools are not required to optimize context; focused searches and tests can also help.

Published token-saving benchmarks are not guarantees of total cost or quality for your own workflow. Compare representative tasks and check whether the reduced output still supports accurate decisions.

## References

- [Caveman project, documentation, and benchmarks](https://github.com/JuliusBrussee/caveman)
- [Context Mode documentation and source](https://github.com/mksglu/context-mode)
- [RTK documentation and source](https://github.com/rtk-ai/rtk)