# Order Service Architecture

Readers view the committed SVG directly with zero Coral installation or client
JavaScript required.

![Order processing architecture diagram showing API Gateway calling Order Service, which writes to Order Ledger and publishes OrderCreated events to Order Events.](../diagrams/order-flow.svg)

Core services are pinned in the diagram source so pull request visual diffs stay
anchor-aligned when new upstream or downstream nodes are added.
[View .coral source](../diagrams/order-flow.coral).
