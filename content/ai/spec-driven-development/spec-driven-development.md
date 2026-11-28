---
description: "Turn requirements into a reviewable agreement, plan, implementation, and verification."
level: foundations
---

# Spec-Driven Development

Spec-driven development means describing the behavior a change must deliver before implementing it, then using that description to guide planning and verification. The specification is a reviewable agreement about outcomes, not simply a prompt for an AI agent or a substitute for tests.

It is especially useful when a request leaves important decisions unstated, several people need to agree on behavior, or work must continue across multiple agent sessions.

## From Requirement to Verified Change

1. **Define the problem and scope:** Identify the users, desired outcome, constraints, and what is out of scope.
2. **Specify behavior:** Write observable requirements and examples, including important failure and boundary cases.
3. **Review and plan:** Resolve ambiguities, inspect the existing system, and decide how to implement the agreed behavior.
4. **Implement and verify:** Build the change, run appropriate tests, and compare the result with the requirements.
5. **Update the agreement:** When new information changes a decision, review the change and keep the specification aligned with the implementation.

These steps are iterative. A technical constraint may require revisiting a requirement, but the team should make that decision explicitly rather than quietly changing the acceptance criteria to match the code.

## Example

For a request to "export orders as CSV," a specification could state that a signed-in user can export all orders matching their filters, including results beyond the current page, but only orders they are authorized to see. It could also define the expected columns and behavior when no orders match.

Those requirements describe **what** the feature must do. A plan might then decide **how** to reuse the existing authorized query and generate the CSV. Tests can check pagination, access control, and output format against the agreed behavior.

## When to Use It

Use a written specification when ambiguity, risk, coordination, or future maintenance justifies the extra work. For a small, well-understood fix, a direct request and a focused test may be enough. Keep artifacts proportional to the change; long documents are not automatically better specifications.

An agent can draft requirements and identify gaps, but people remain responsible for reviewing the agreement, design, code, and evidence. A completed checklist or an agent's assessment does not prove that the implementation is correct.

## Tools

- [OpenSpec](openspec.md) organizes changes around proposals, requirements, tasks, and updates to a system's specifications.
- [GitHub Spec Kit](spec-kit.md) structures work around project principles, feature specifications, plans, and tasks.

Neither tool is required for spec-driven development. Choose a workflow based on the project and the level of documentation the change needs.