# Phase 0 plan fixtures

These provisional examples use the documented version, node type and key fields. The `valid-` prefix describes an intended Phase 1 outcome. Schema validation and rendering still need implementation.

| File                            | Expected outcome                                                                                                      |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `valid-basic-nodes.json`        | Accepts a frame, heading, divider and status indicator                                                                |
| `valid-existing-resources.json` | Accepts instance and copy node types. In an example design file, they represent a reusable badge and a reference card |
| `invalid-version.json`          | Rejects the unsupported version                                                                                       |
| `invalid-duplicate-key.json`    | Rejects the repeated key                                                                                              |

When the schema defines layout and visual fields, extend the first example with a vertical stack, padding, item spacing, and a solid fill. Extend the existing-resource example with the schema's reference fields and verify it against neutral resources in a test file.
