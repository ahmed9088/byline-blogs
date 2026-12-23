const article = (title, slug, category, summary, sections, checklist, tradeoff, sourceName, sourceUrl) => ({
  title,
  slug,
  category,
  summary,
  sections,
  checklist,
  tradeoff,
  sourceName,
  sourceUrl,
});

export const engineeringAiArticles = [
  article(
    'Designing Idempotent APIs for Safe Retries',
    'designing-idempotent-apis-safe-retries',
    'systems-engineering',
    'A practical design for making retried requests safe when clients lose responses, networks fail, or workers repeat a job.',
    [
      ['The failure being solved', 'A client can send a command, the server can commit it, and the response can disappear before the client receives it. Retrying without a stable request identity may create a second payment, order, or background job. Idempotency makes repetition of the same logical command converge on one result.'],
      ['Define the request identity', 'Accept a client-generated key scoped to the authenticated principal and operation. Store a hash of the normalized request with the key. If the same key arrives with a different payload, reject it rather than silently returning a result for a different command.'],
      ['Make persistence atomic', 'Record the idempotency key and the business change in one transaction where possible. A unique constraint is a useful final guard against simultaneous requests. Persist the response status and replayable response body only after the operation has reached a well-defined outcome.'],
      ['Set retention and response rules', 'Choose a retention period based on how long clients can retry and how long duplicate effects remain harmful. Document whether failures are replayed, whether keys can be reused after expiry, and which headers are returned on a replay.'],
    ],
    ['Scope keys by user and operation.', 'Reject a key reused with a different normalized payload.', 'Test two simultaneous requests with the same key.'],
    'Idempotency does not make every operation reversible. Long-running workflows may need a durable operation resource and explicit states instead of holding one database transaction open.',
    'RFC 9110: HTTP Semantics',
    'https://www.rfc-editor.org/rfc/rfc9110.html'
  ),
  article(
    'Building End-to-End Timeout Budgets for Service Calls',
    'building-end-to-end-timeout-budgets-service-calls',
    'systems-engineering',
    'How to allocate one request deadline across queues, network calls, database work, and response serialization.',
    [
      ['Start with the caller deadline', 'A timeout is a limit on the whole user-visible operation, not an independent allowance for every downstream call. If a request has a 900 millisecond budget, three sequential services each given 900 milliseconds can turn one slow path into several seconds of waiting.'],
      ['Allocate time by critical path', 'Map the synchronous work that must finish before a response can be returned. Reserve time for local validation and response writing, then divide the remaining budget among dependencies according to their role and observed latency. Parallel calls share a wall-clock budget; sequential calls consume it.'],
      ['Propagate remaining time', 'Pass a deadline or remaining duration downstream rather than resetting a fresh timeout at each hop. Before starting optional work, check whether enough time remains to complete it usefully. Cancellation should reach the HTTP client, database driver, and worker queue where supported.'],
      ['Make timeout behavior explicit', 'Distinguish a caller deadline from a dependency-specific timeout in logs and metrics. Return a stable error shape, avoid retrying work after the caller has gone away, and ensure partially completed side effects have a safe recovery path.'],
    ],
    ['Set connect, read, and total deadlines deliberately.', 'Propagate the remaining request budget.', 'Measure timeout rates by dependency and operation.'],
    'Shorter timeouts improve resource protection but can reject legitimate tail latency. Tune them from service objectives and measured distributions rather than copying a number from another system.',
    'gRPC: Deadlines',
    'https://grpc.io/docs/guides/deadlines/'
  ),
  article(
    'Retry Policies That Avoid Turning Outages into Traffic Spikes',
    'retry-policies-avoid-outage-traffic-spikes',
    'systems-engineering',
    'A resilient retry policy combines transient-error classification, bounded attempts, exponential backoff, and jitter.',
    [
      ['Decide what is retryable', 'Retries are appropriate only when an error may clear without changing the request. A connection reset before a response is different from a validation failure or a completed command with a lost response. The operation must also be safe to repeat, usually through idempotency.'],
      ['Bound attempts and total time', 'Use a small attempt limit and a total deadline. Per-attempt timeouts must fit inside the caller budget. A retry loop without a total bound can keep threads, sockets, and memory occupied long after the request has stopped being useful.'],
      ['Use backoff with jitter', 'Exponential backoff increases the spacing between attempts; randomized jitter prevents many clients from retrying in lockstep. Without jitter, clients synchronized by the same outage can produce a new load spike each time the delay expires.'],
      ['Observe the retry contribution', 'Record original attempts separately from retries. Alert on retry volume and retry success rate, not only final request success. A service that eventually succeeds after five attempts may still be harming both itself and its dependencies.'],
    ],
    ['Retry only classified transient errors.', 'Add jitter and a maximum elapsed time.', 'Avoid retrying non-idempotent writes without a deduplication key.'],
    'Retries consume capacity and can amplify a partial outage. A circuit breaker, queue, or load-shedding response may be safer when a dependency is persistently unhealthy.',
    'AWS Builders’ Library: Timeouts, retries, and backoff with jitter',
    'https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/'
  ),
  article(
    'Circuit Breakers: When to Stop Calling an Unhealthy Dependency',
    'circuit-breakers-stop-calling-unhealthy-dependencies',
    'systems-engineering',
    'A circuit breaker limits repeated calls to a failing service and provides a controlled path for recovery.',
    [
      ['Model the breaker states', 'A closed breaker permits calls while tracking failures. An open breaker fails fast or returns a defined fallback. After a cool-down, a half-open state allows a small number of probes to test recovery. Define these transitions explicitly so operators can reason about them.'],
      ['Choose signals carefully', 'Count failures that indicate dependency health, such as connection failures or selected server errors. Do not treat every business rejection as an outage. A rolling window and minimum sample count reduce state changes caused by a tiny burst of traffic.'],
      ['Keep fallbacks honest', 'A fallback may serve cached, clearly stale data or disable an optional feature. It should not fabricate a successful write or hide lost work. If the caller receives degraded data, expose enough information for the product to communicate that state.'],
      ['Test recovery and isolation', 'Verify that one failing dependency does not exhaust all request threads. Test the transition from open to half-open, concurrent probes, and a dependency that repeatedly flaps. Publish breaker state and rejected-call metrics for operations teams.'],
    ],
    ['Define failure classes and a rolling window.', 'Limit half-open probes.', 'Expose open-state and rejected-call metrics.'],
    'A breaker is not a replacement for timeouts or bulkheads. Poor thresholds can make a healthy but variable dependency appear unavailable and keep it isolated unnecessarily.',
    'Microsoft: Circuit Breaker pattern',
    'https://learn.microsoft.com/azure/architecture/patterns/circuit-breaker'
  ),
  article(
    'Graceful Shutdown for HTTP Servers and Background Workers',
    'graceful-shutdown-http-servers-background-workers',
    'systems-engineering',
    'A shutdown sequence should stop accepting new work, finish or safely release in-flight work, then close dependencies.',
    [
      ['Stop new work first', 'On a termination signal, mark the process as draining and remove it from readiness before closing its listener. This gives load balancers a chance to stop routing new requests while the process still has time to complete work already accepted.'],
      ['Give in-flight work a deadline', 'Wait for active handlers and jobs only up to a bounded grace period. Requests that exceed the deadline need a cancellation path. For queue workers, stop fetching messages and acknowledge only work whose durable outcome is known.'],
      ['Close resources in dependency order', 'After handlers drain, close consumers, database pools, and telemetry exporters. Flush logs and traces within a separate bounded interval. Closing a database pool before active handlers finish can turn an orderly shutdown into a burst of application errors.'],
      ['Exercise real termination paths', 'Test container termination, deployment replacement, process crashes, and a second signal that forces exit. Confirm the orchestrator grace period is longer than the application drain window and that startup probes do not mark an unready process healthy.'],
    ],
    ['Mark readiness false before closing the listener.', 'Bound the drain period and cancel remaining work.', 'Test shutdown under active requests and queue load.'],
    'Waiting indefinitely risks stuck deployments; exiting immediately risks dropped work. The correct boundary depends on whether requests, jobs, and messages are safely resumable.',
    'Kubernetes: Pod termination flow',
    'https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/'
  ),
  article(
    'Propagating Trace Context Across Service Boundaries',
    'propagating-trace-context-service-boundaries',
    'systems-engineering',
    'Distributed traces become useful when services preserve request context without trusting it as identity or authorization.',
    [
      ['Create context at the edge', 'An incoming request may contain trace headers from an external client. Validate their format and apply a sampling policy before creating a local span. Trace identifiers are correlation data; they must never grant access or be treated as a user identity.'],
      ['Carry context through asynchronous work', 'When a request creates a queue message, include the trace context as message metadata. A worker can then create a linked span or continue the trace, depending on whether the job is a direct continuation or a separate operation.'],
      ['Avoid high-cardinality attributes', 'Useful attributes include operation name, service version, and bounded error type. Raw URLs, user IDs, tokens, and arbitrary request bodies can create privacy problems and overwhelm storage. Redact or hash only when the data policy explicitly permits it.'],
      ['Connect traces to metrics and logs', 'Use stable trace identifiers to correlate a sampled trace with structured logs. Metrics should use bounded labels rather than trace IDs. Check that sampling does not remove the only evidence for rare failures, and document how operators can find representative traces.'],
    ],
    ['Use a maintained propagation format.', 'Carry context into queues and scheduled jobs.', 'Never use trace IDs for authorization or metric labels.'],
    'Tracing adds storage, network, and privacy costs. Sampling and retention should match incident response needs and the organization’s data-handling policy.',
    'W3C: Trace Context',
    'https://www.w3.org/TR/trace-context/'
  ),
  article(
    'Turning Service-Level Objectives into Actionable Alerts',
    'service-level-objectives-actionable-alerts',
    'systems-engineering',
    'Alert on user-visible reliability and error-budget burn rather than every internal metric that moves.',
    [
      ['Define the user-facing indicator', 'Choose a service-level indicator that represents an outcome a user notices, such as successful requests within a latency threshold. Specify the eligible request population, exclusions, and measurement window before calculating a target.'],
      ['Set a target with an error budget', 'An objective expresses an acceptable fraction of good events over a period. Its complement is the error budget. The budget makes the reliability trade-off visible: a team can compare release speed with the reliability impact of incidents.'],
      ['Alert on meaningful burn', 'A fast burn alert indicates that the budget is being consumed much faster than planned; a slower signal catches sustained degradation. Combine windows and thresholds to reduce noise, and route alerts to a person who can investigate or mitigate.'],
      ['Review after real incidents', 'Compare alert timing with user impact and incident timelines. Remove alerts that do not lead to action, add missing coverage for important paths, and update the SLI if it fails to represent what customers experience.'],
    ],
    ['Define numerator, denominator, and exclusions.', 'Tie alert thresholds to an error budget.', 'Review alert usefulness after incidents.'],
    'A target is not a promise that every request meets the threshold. Objectives that are too strict can encourage costly overengineering; overly loose targets can hide real product harm.',
    'Google SRE Workbook: Alerting on SLOs',
    'https://sre.google/workbook/alerting-on-slos/'
  ),
  article(
    'Using the Transactional Outbox Pattern for Reliable Events',
    'transactional-outbox-pattern-reliable-events',
    'systems-engineering',
    'The outbox pattern keeps a database change and its event record in one transaction, then publishes the event asynchronously.',
    [
      ['Understand the dual-write gap', 'Writing a business row and publishing to a broker are two separate operations. If the database commit succeeds and the broker publish fails, downstream consumers never learn about the change. Reversing the order can publish an event for a transaction that later rolls back.'],
      ['Persist intent with the business change', 'Insert an outbox row in the same database transaction as the domain update. Give each event a stable identifier, event type, schema version, and the minimum data needed by consumers. The transaction now records both the state change and the intent to announce it.'],
      ['Publish and tolerate repeats', 'A relay process reads unpublished rows, sends them, then records delivery. A crash between sending and recording may cause a duplicate, so consumers should deduplicate by event ID or make their effects idempotent.'],
      ['Operate the backlog', 'Track oldest unpublished event age, retry counts, and dead-letter volume. Partition or lease records safely when multiple relays run. Retention and cleanup should preserve enough evidence for replay and incident investigation.'],
    ],
    ['Commit outbox and domain data atomically.', 'Include a stable event ID and schema version.', 'Make consumers idempotent and monitor backlog age.'],
    'The outbox improves delivery reliability but introduces storage, relay, and replay operations. It provides at-least-once delivery, not magical exactly-once effects across independent systems.',
    'AWS Prescriptive Guidance: Transactional outbox pattern',
    'https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html'
  ),
  article(
    'Applying Backpressure in Queue Consumers',
    'applying-backpressure-queue-consumers',
    'data-engineering',
    'Backpressure prevents a fast producer from overwhelming consumers, databases, and downstream services.',
    [
      ['Measure the whole pipeline', 'A queue absorbs short bursts, but it does not create processing capacity. Measure arrival rate, completion rate, queue age, retry volume, and downstream saturation. Queue depth alone can hide the fact that the oldest messages are already too stale to be useful.'],
      ['Bound concurrency and buffers', 'Set a maximum number of in-flight messages based on worker memory and downstream limits. Bound local buffers as well; an unbounded in-memory queue merely moves the failure from the broker into the process. Pause consumption when capacity is exhausted.'],
      ['Separate work classes', 'Critical and optional work may need separate queues or priority rules so that a large low-priority backlog cannot block essential tasks. Avoid unbounded priority inversion: define a fair scheduling policy and inspect starvation metrics.'],
      ['Choose overload behavior', 'Possible responses include slowing producers, returning a retryable signal, dropping explicitly disposable telemetry, or shedding low-priority work. The behavior should be visible to callers and operators, not an accidental consequence of memory exhaustion.'],
    ],
    ['Set a bound for in-flight work.', 'Watch queue age as well as queue depth.', 'Define which work may be delayed, rejected, or dropped.'],
    'Backpressure can move pressure upstream and expose weak producer behavior. Pair it with bounded retries and clear overload contracts so clients do not create a retry storm.',
    'Reactive Streams: Specification',
    'https://www.reactive-streams.org/'
  ),
  article(
    'Choosing PostgreSQL Indexes from Real Query Shapes',
    'choosing-postgresql-indexes-real-query-shapes',
    'database-systems',
    'An index should support a measured query pattern and be validated with the planner, not added because a column looks important.',
    [
      ['Start from representative queries', 'List the filters, joins, ordering, and selected columns used by a real workload. A single-column index may help equality filters, while a composite index can support a common combination. The right order depends on the query predicates and data distribution.'],
      ['Inspect plans and statistics', 'Use EXPLAIN to inspect the chosen plan and EXPLAIN ANALYZE in a safe environment to compare estimates with observed work. Keep statistics current. A sequential scan can be correct for a query that returns a large fraction of a table.'],
      ['Account for write and storage cost', 'Every index consumes disk and must be maintained when rows change. Too many overlapping indexes slow inserts and updates, increase vacuum work, and complicate operations. Measure the read benefit against these costs on realistic data.'],
      ['Validate under production-like conditions', 'Test parameterized queries and different selectivities, not only one convenient value. After deployment, compare latency and write load, and remove unused indexes only after checking seasonal or infrequent workloads.'],
    ],
    ['Capture the exact query and bind patterns.', 'Compare planner estimates with measured execution.', 'Track index size, usage, and write overhead.'],
    'Planner behavior depends on statistics, table size, and data distribution. A plan that is faster on a small development database may be worse at production scale.',
    'PostgreSQL: Indexes',
    'https://www.postgresql.org/docs/current/indexes.html'
  ),
  article(
    'Reading PostgreSQL Query Plans for Composite Indexes',
    'reading-postgresql-query-plans-composite-indexes',
    'database-systems',
    'Composite indexes are most effective when their column order matches common filters and ordering in actual queries.',
    [
      ['Understand leftmost-prefix behavior', 'For a B-tree index on tenant, status, and created_at, queries that constrain the leading columns can often use the index efficiently. A query that filters only on the last column may not benefit as expected. Verify details for the chosen operator class and PostgreSQL version.'],
      ['Match filter and sort requirements', 'An index may support both filtering and ordering when the key order and direction fit the query. If a query has several optional predicates, one large composite index is rarely optimal for every combination. Build around frequent, important query shapes.'],
      ['Use plans as evidence', 'Look for index conditions, residual filters, row estimates, sort nodes, and heap fetches. A plan mentioning an index does not prove the query is fast; large row counts or random heap reads may still dominate execution time.'],
      ['Keep experiments repeatable', 'Use production-like distributions, consistent cache conditions, and representative parameter values. Compare plans before and after the index, then monitor write latency and index growth after rollout.'],
    ],
    ['Write down filter, sort, and join columns.', 'Test common and selective parameter values.', 'Measure read gains against extra write work.'],
    'Composite indexes trade flexibility for targeted performance. Avoid adding every observed predicate permutation without checking overlap and ongoing maintenance cost.',
    'PostgreSQL: Multicolumn indexes',
    'https://www.postgresql.org/docs/current/indexes-multicolumn.html'
  ),
  article(
    'Choosing Transaction Isolation for Concurrent Workflows',
    'choosing-transaction-isolation-concurrent-workflows',
    'database-systems',
    'Transaction isolation should be selected against the anomalies a workflow must prevent, then paired with correct retry handling.',
    [
      ['Name the invariant first', 'Write down what must remain true when two users update related rows concurrently. Examples include a balance not becoming negative or a resource being allocated once. The invariant, not a generic label such as “strong consistency,” guides the isolation choice.'],
      ['Know the database behavior', 'Isolation levels differ in which anomalies they permit and how the database implements them. Read the database’s own documentation; similarly named levels can have different implementation details across systems.'],
      ['Handle serialization failures', 'Stronger isolation may abort one transaction when concurrent operations cannot be serialized. Retrying must rerun the entire transaction from fresh reads and must not repeat external side effects that happened outside the transaction.'],
      ['Test adversarial interleavings', 'Write concurrency tests that coordinate two transactions around the critical reads and writes. Test the exact production database engine and isolation configuration, because a unit test with an in-memory substitute may not reproduce locking or conflict behavior.'],
    ],
    ['State the invariant and forbidden outcomes.', 'Keep external effects outside retried transactions.', 'Test concurrent transactions against the production engine.'],
    'Higher isolation can reduce concurrency or increase retries. Correctness and latency are workload-specific; measure contention before raising isolation globally.',
    'PostgreSQL: Transaction Isolation',
    'https://www.postgresql.org/docs/current/transaction-iso.html'
  ),
  article(
    'Planning Zero-Downtime Database Schema Migrations',
    'planning-zero-downtime-database-schema-migrations',
    'database-systems',
    'Expand-and-contract migrations let old and new application versions coexist while a schema evolves in production.',
    [
      ['Expand before changing readers', 'Add a nullable column or compatible table shape first. Deploy application code that can read both old and new representations and, when needed, writes both. This keeps the previous application version functional during a rolling deployment.'],
      ['Backfill in bounded batches', 'Move existing data with a resumable job that has a checkpoint, rate limit, and observable progress. Small batches reduce long locks and allow the job to pause when production load rises. Make each batch safe to run more than once.'],
      ['Switch reads after validation', 'Compare old and new values, sample affected records, and monitor error rates before directing all reads to the new representation. Keep rollback steps available until the new path has been stable for an agreed period.'],
      ['Contract only after old code is gone', 'Remove compatibility writes and the old column in a later release after all application versions and background workers have moved. Destructive DDL should be treated as a separate operational change with backups and a tested recovery plan.'],
    ],
    ['Deploy compatible schema first.', 'Backfill with checkpoints and bounded batches.', 'Delay destructive cleanup until rollback is no longer needed.'],
    'Zero downtime is not guaranteed by the pattern alone. Locking behavior, table size, replication, and database engine matter; rehearse the migration on representative data.',
    'PostgreSQL: ALTER TABLE',
    'https://www.postgresql.org/docs/current/sql-altertable.html'
  ),
  article(
    'Using Keyset Pagination for Stable Large-Table Browsing',
    'using-keyset-pagination-stable-large-table-browsing',
    'database-systems',
    'Keyset pagination continues from the last seen sort key instead of scanning an ever-growing offset.',
    [
      ['Pick a deterministic order', 'Use a stable, indexed ordering key and add a unique tie-breaker such as the row ID. Without a total ordering, rows with equal timestamps can appear twice or disappear between pages as new data arrives.'],
      ['Build the continuation predicate', 'Return the final key from the current page as a cursor. The next query asks for rows after that key using the same ordering and filter conditions. Encode cursor fields so clients cannot accidentally alter their meaning.'],
      ['Treat cursors as opaque', 'A cursor can include a version, sort key, filter fingerprint, and integrity protection. Reject cursors that do not match the current query rather than silently applying them to a different filter or tenant.'],
      ['Document consistency expectations', 'Keyset pagination is efficient for forward traversal, but it is not automatically a snapshot. State whether newly inserted rows can appear during browsing and whether clients can request backward navigation.'],
    ],
    ['Use indexed order columns and a unique tie-breaker.', 'Keep filter semantics stable across cursor requests.', 'Test inserts and deletes between page fetches.'],
    'Keyset pagination complicates arbitrary page jumps and exact page counts. Use offset pagination when the dataset is small and direct page-number navigation is a real requirement.',
    'Google API Improvement Proposals: Pagination',
    'https://google.aip.dev/158'
  ),
  article(
    'Sizing Database Connection Pools Without Overloading the Database',
    'sizing-database-connection-pools-without-overloading-database',
    'database-systems',
    'Pool size is a concurrency control: too few connections cause queueing, while too many can exhaust database resources.',
    [
      ['Count every application replica', 'A pool configured per process multiplies by the number of running replicas, workers, and deployment overlap. Calculate the maximum possible connections during a rolling deploy, not only the steady-state count on one server.'],
      ['Measure useful concurrency', 'Database work may slow down when too many queries compete for CPU, memory, or locks. Measure queue wait, query duration, active sessions, and saturation before increasing the pool. A larger pool can make a saturated database less stable.'],
      ['Set acquisition deadlines', 'Requests should wait for a connection only within their remaining deadline. A bounded pool queue makes overload visible and prevents an unbounded number of waiting requests from consuming memory.'],
      ['Consider external pooling', 'A transaction pooler can reduce connection overhead for serverless or bursty workloads, but it changes session semantics. Review prepared statements, session variables, and transaction behavior before switching modes.'],
    ],
    ['Budget connections across all replicas and workers.', 'Measure pool wait and database saturation together.', 'Set bounded acquisition timeouts and queue limits.'],
    'A smaller pool may increase application-side waiting; a larger one may reduce database throughput. Tune using load tests and observe real query concurrency.',
    'PgBouncer: Pool modes',
    'https://www.pgbouncer.org/features.html'
  ),
  article(
    'Designing Event Schemas That Can Evolve Safely',
    'designing-event-schemas-evolve-safely',
    'data-engineering',
    'Versioned event contracts let producers and consumers evolve independently without silently changing historical meaning.',
    [
      ['Separate event facts from commands', 'An event records something that happened; it should not be a request for a consumer to perform an action. Prefer a stable past-tense name and include the entity identifier, event ID, occurrence time, and schema version.'],
      ['Add fields compatibly', 'Optional fields with safe defaults are often easier to roll out than renaming or changing the meaning of an existing field. Consumers should ignore unknown fields when the serialization format permits it, and producers should not assume every consumer upgrades at once.'],
      ['Preserve semantic meaning', 'A field should not change units, timezone rules, or business interpretation while keeping the same name. If meaning changes, publish a new event version or field and define how consumers migrate.'],
      ['Test compatibility in CI', 'Validate new schemas against the versions consumers actually support. Keep example payloads and contract tests in source control, and exercise replay from older events before deploying a new consumer.'],
    ],
    ['Give events stable IDs and explicit versions.', 'Add optional fields before removing old ones.', 'Test producer and consumer compatibility together.'],
    'Schema compatibility policies vary by format and registry. Compatibility does not replace data governance, retention rules, or a plan for replaying old events.',
    'Apache Avro: Specification',
    'https://avro.apache.org/docs/current/specification/'
  ),
  article(
    'Making Kafka Consumers Safe to Replay',
    'making-kafka-consumers-safe-to-replay',
    'data-engineering',
    'Replayable consumers combine deterministic processing, offset discipline, and idempotent effects outside the broker.',
    [
      ['Treat offsets as progress markers', 'A committed offset says which records the consumer considers complete. Commit only after the durable effect succeeds when processing must not lose work. Committing too early can skip a record after a crash.'],
      ['Expect duplicate processing', 'A crash can happen after an external database write but before the offset commit. The record is then delivered again. Use a unique event key, an inbox table, or an idempotent state transition to prevent a repeated side effect.'],
      ['Make reprocessing explicit', 'A replay should identify its input range and target state. Decide whether it writes to the live destination, a shadow table, or a rebuilt projection. Keep normal consumers from racing with an unbounded replay unless the state model supports it.'],
      ['Monitor lag and poison records', 'Track consumer lag, oldest message age, retries, and dead-letter reasons. A poison record should not silently block a partition forever; define a reviewable quarantine path and a process for reprocessing it after correction.'],
    ],
    ['Commit offsets after durable processing.', 'Deduplicate external effects by event identity.', 'Document replay range and destination.'],
    'Exactly-once broker semantics do not make arbitrary external side effects exactly once. The database, consumer, and broker boundaries still need an explicit consistency strategy.',
    'Apache Kafka: Consumer design',
    'https://kafka.apache.org/documentation/#consumerconfigs'
  ),
  article(
    'Choosing Cache-Control Directives for Dynamic Web Content',
    'choosing-cache-control-directives-dynamic-web-content',
    'frontend-performance',
    'HTTP caching becomes predictable when freshness, shared-cache rules, and revalidation are chosen for each response class.',
    [
      ['Classify response sensitivity', 'Public static assets, public article pages, and personalized account responses need different policies. Never assume that a response is safe for a shared cache simply because its URL looks public; inspect cookies, authorization, and user-specific fields.'],
      ['Choose freshness deliberately', 'max-age controls browser freshness and s-maxage controls shared caches. Use immutable caching only for content-addressed assets whose URL changes when their bytes change. Frequently updated content needs a short freshness period or revalidation.'],
      ['Use validators for revalidation', 'ETag and Last-Modified validators let a cache ask whether a representation changed. A 304 response can avoid transferring an unchanged body, but the validator must describe the selected representation and vary correctly by relevant request headers.'],
      ['Test the actual cache path', 'Inspect headers at the origin, CDN, and browser. Verify behavior for anonymous and authenticated requests, query parameters, and content updates. A correct origin header can still be overridden by a proxy rule.'],
    ],
    ['Separate public and personalized response policies.', 'Use immutable only with versioned asset URLs.', 'Verify freshness and revalidation through the CDN.'],
    'Long freshness improves repeat visits but delays corrections; short freshness increases origin traffic. Choose a policy that fits the content’s actual update and privacy requirements.',
    'MDN: HTTP caching',
    'https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching'
  ),
  article(
    'Returning Consistent API Errors with Problem Details',
    'returning-consistent-api-errors-problem-details',
    'technical-documentation',
    'A consistent error document helps clients distinguish validation failures, missing resources, and temporary service problems.',
    [
      ['Use a stable envelope', 'Include a machine-readable type or code, a human-readable title, the HTTP status, and a request correlation identifier. Keep detailed stack traces and internal infrastructure names out of responses returned to untrusted clients.'],
      ['Preserve HTTP semantics', 'Choose status codes that describe the result, not the internal exception class. A validation failure, authentication failure, missing resource, and rate limit should remain distinguishable to clients and monitoring systems.'],
      ['Make field errors actionable', 'For validation responses, identify which input failed and how the client can correct it. Avoid echoing secret values or entire request bodies. Localization can change human text without changing the stable machine code.'],
      ['Test error contracts', 'Add contract tests for common failure cases and ensure middleware does not convert every exception into a success-shaped response. Log internal causes with the same request identifier while keeping client details safe.'],
    ],
    ['Keep machine codes stable across releases.', 'Use status codes consistently.', 'Return field-level detail without leaking secrets.'],
    'Problem Details improves interoperability but does not dictate application-specific codes or validation rules. Document both the standard fields and the API’s own error taxonomy.',
    'RFC 9457: Problem Details for HTTP APIs',
    'https://www.rfc-editor.org/rfc/rfc9457.html'
  ),
  article(
    'Designing Cursor-Based Pagination for Public APIs',
    'designing-cursor-based-pagination-public-apis',
    'technical-documentation',
    'Opaque cursors make large API collections easier to traverse while keeping continuation rules under server control.',
    [
      ['Return a stable page shape', 'A response can include items and a next-page token. The token should represent continuation state, not expose a database offset or internal query plan. An absent token should have one documented meaning, such as no more results.'],
      ['Bind cursors to their query', 'A cursor may encode the sort key, filter fingerprint, and version. Sign it if clients must not alter values. If a client changes filters between requests, reject the stale cursor or start a new traversal rather than mixing result sets.'],
      ['Set a server-side maximum', 'Accept a requested page size but cap it to protect resource use. Document the default and maximum. Avoid returning an unbounded collection just because a client omitted the size parameter.'],
      ['Define consistency and navigation', 'Specify what happens when records are inserted or deleted during traversal. Cursor APIs work well for next/previous navigation, but arbitrary page-number jumps and exact total counts may need separate endpoints or different query strategies.'],
    ],
    ['Make the token opaque and versioned.', 'Cap requested page size.', 'Document how mutations affect a traversal.'],
    'Opaque cursors are harder to debug manually and do not guarantee snapshot consistency. Provide a request ID and clear invalid-cursor errors to support clients.',
    'Google API Improvement Proposals: Pagination',
    'https://google.aip.dev/158'
  ),
  article(
    'Propagating Deadlines Through gRPC Calls',
    'propagating-deadlines-through-grpc-calls',
    'systems-engineering',
    'Deadline propagation prevents downstream work from continuing after the original caller can no longer use the result.',
    [
      ['Set a deadline at the entry point', 'A service boundary should establish a maximum duration for the operation. The caller’s budget includes local queueing, serialization, network transit, and all downstream work, not just the time spent inside one handler.'],
      ['Pass context to every call', 'Use the gRPC context or deadline-aware API for child calls. A service should not create a new, longer timeout that outlives its parent. If work is intentionally detached, model it as a durable asynchronous job instead.'],
      ['Handle cancellation as a normal outcome', 'When a deadline expires, stop waiting and release resources. Cancellation should propagate to database queries and other cancellable operations. Avoid converting cancellation into a generic server error that triggers unnecessary retries.'],
      ['Observe deadline exhaustion', 'Log the remaining budget at important boundaries and record which dependency consumed it. Distinguish deadline exceeded from an application-level failure so teams can identify slow queues, network paths, and downstream services.'],
    ],
    ['Set a caller deadline.', 'Propagate the remaining budget to child RPCs.', 'Cancel work and classify deadline errors separately.'],
    'A deadline is not a guarantee that remote work has stopped; the server must honor cancellation. Side effects still need idempotency or transaction protection.',
    'gRPC: Deadlines',
    'https://grpc.io/docs/guides/deadlines/'
  ),
  article(
    'Making Kubernetes Readiness and Liveness Probes Mean Different Things',
    'kubernetes-readiness-liveness-probes-different-roles',
    'devops-platform-engineering',
    'Readiness controls whether traffic is sent to a pod; liveness decides whether a stuck container should be restarted.',
    [
      ['Use readiness for serving capacity', 'A readiness check should fail when the instance cannot safely serve its assigned traffic, such as while loading required configuration or draining for shutdown. A temporary dependency outage should not automatically remove every replica if the service can still provide a useful response.'],
      ['Use liveness for process recovery', 'A liveness check should identify a process that cannot make progress and is unlikely to recover without restart. If it depends on a shared database, an outage can make every pod restart repeatedly and add pressure to the failing system.'],
      ['Use startup probes for slow initialization', 'A startup probe gives an application time to initialize before liveness checks begin. This avoids setting an overly generous liveness delay that also slows recovery for processes that become stuck later.'],
      ['Tune thresholds from observed behavior', 'Probe intervals, timeouts, and failure thresholds determine how quickly Kubernetes reacts. Test slow startup, overload, dependency failure, and graceful termination. Probe endpoints should be cheap and should not create a new load problem.'],
    ],
    ['Keep readiness and liveness semantics separate.', 'Avoid making liveness depend on shared services.', 'Test startup and termination behavior under load.'],
    'Aggressive probes can cause restart loops or remove healthy capacity. A probe reports process state; it is not a substitute for end-to-end synthetic monitoring.',
    'Kubernetes: Liveness, Readiness, and Startup Probes',
    'https://kubernetes.io/docs/concepts/configuration/liveness-readiness-startup-probes/'
  ),
  article(
    'Setting Kubernetes CPU and Memory Requests from Measurements',
    'setting-kubernetes-resource-requests-from-measurements',
    'devops-platform-engineering',
    'Requests influence scheduling and resource guarantees; limits constrain consumption, so both should reflect measured workload behavior.',
    [
      ['Measure representative workloads', 'Collect CPU and memory distributions across ordinary traffic, batch jobs, startup, and known peaks. Averages hide bursts and leaks. Include the container’s sidecars and runtime overhead when sizing a pod.'],
      ['Treat requests and limits differently', 'CPU requests influence scheduling and relative share under contention; CPU limits can throttle bursts. Memory limits are enforced differently: exceeding them can terminate the container. The right policy depends on latency tolerance and node capacity.'],
      ['Watch throttling and restarts', 'Correlate CPU throttling with request latency, and memory use with garbage collection, cache behavior, and OOM events. A container that stays below its limit may still perform poorly if its request is too small on a busy node.'],
      ['Revisit after changes', 'Runtime upgrades, new features, and traffic shape changes can invalidate old sizing. Use dashboards and controlled load tests to tune values rather than copying resource settings from a neighboring service.'],
    ],
    ['Base requests on observed peaks and distributions.', 'Monitor throttling and OOM events.', 'Reassess after workload and runtime changes.'],
    'Higher requests reserve more cluster capacity; lower limits risk throttling or termination. Optimize for service objectives and cluster capacity together.',
    'Kubernetes: Resource Management for Pods and Containers',
    'https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/'
  ),
  article(
    'Reducing Container Image Size with Multi-Stage Builds',
    'reducing-container-image-size-multi-stage-builds',
    'devops-platform-engineering',
    'Multi-stage builds separate compilation tools from the runtime image, reducing what must be shipped and maintained.',
    [
      ['Separate build and runtime dependencies', 'Compile or bundle the application in a builder stage that contains compilers and development libraries. Copy only the required artifacts into a smaller runtime stage. This reduces image size and limits unused packages in production.'],
      ['Pin and audit base images', 'Choose a supported base image and update it through a controlled process. Pinning a digest improves reproducibility, while an automated update workflow keeps security fixes from being ignored indefinitely.'],
      ['Keep secrets out of build layers', 'Build arguments and copied files can become part of image layers or logs. Use the build system’s secret-mount facility for temporary credentials and ensure the resulting artifact contains no tokens or private configuration.'],
      ['Verify the produced image', 'Inspect layer size, run the image as a non-root user where practical, and test the exact runtime command. A smaller image is not automatically safer if it omits required certificates, timezone data, or diagnostic tools needed by operations.'],
    ],
    ['Copy only runtime artifacts into the final stage.', 'Avoid secrets in build args and layers.', 'Scan and test the final image, not only the builder.'],
    'Minimal images reduce attack surface but can make incident debugging harder. Keep a documented way to inspect runtime state without adding development tooling to every production image.',
    'Docker: Multi-stage builds',
    'https://docs.docker.com/build/building/multi-stage/'
  ),
  article(
    'Using Least-Privilege Tokens in GitHub Actions',
    'using-least-privilege-tokens-github-actions',
    'devops-platform-engineering',
    'A workflow should receive only the repository permissions and secrets required by the job that uses them.',
    [
      ['Set a restrictive default', 'Declare the workflow token permissions explicitly and grant read access by default. Add write permissions only to the job that needs them. This makes a new job safer by default and reduces the impact of a compromised action.'],
      ['Pin and review third-party actions', 'Actions execute code in the runner’s security context. Pin dependencies to immutable references when appropriate, review changes, and avoid exposing secrets to untrusted pull requests or workflows that execute contributor-controlled code.'],
      ['Separate trusted and untrusted workflows', 'Fork pull requests should not receive deployment credentials. Use a protected environment with approvals for production changes, and keep build/test jobs separate from release jobs when their trust levels differ.'],
      ['Audit the credential path', 'Check which jobs can read secrets, write packages, or update deployments. Use short-lived identity federation where available instead of long-lived cloud keys, and rotate any credential that may have appeared in logs or artifacts.'],
    ],
    ['Declare token permissions explicitly.', 'Keep deployment secrets out of untrusted pull requests.', 'Review action pinning and environment protections.'],
    'Restrictive permissions can break a workflow until the required scope is identified. Fix the specific job permission rather than restoring broad repository access.',
    'GitHub Docs: Automatic token authentication',
    'https://docs.github.com/en/actions/security-for-github-actions/security-guides/automatic-token-authentication'
  ),
  article(
    'Keeping Terraform State Safe and Reviewable',
    'keeping-terraform-state-safe-and-reviewable',
    'devops-platform-engineering',
    'Terraform state maps configuration to real resources and needs controlled access, locking, backup, and recovery procedures.',
    [
      ['Use a remote backend for teams', 'A shared backend prevents each engineer from applying changes from an unrelated local state file. Choose storage with access control, encryption, versioning, and a documented recovery path.'],
      ['Protect concurrent operations', 'State locking prevents two applies from changing the same state simultaneously when the backend supports it. Do not bypass a lock casually; first determine whether a process is still running and whether the lock is stale.'],
      ['Treat state as sensitive', 'State can contain resource attributes and secrets even when configuration avoids storing them directly. Restrict read access, audit access, and avoid uploading state to logs, build artifacts, or source control.'],
      ['Review plans and recovery', 'Save and inspect plans in the same trusted workflow that applies them. Practice restoring a prior state version and reconcile state carefully after manual cloud changes rather than editing state JSON as a routine operation.'],
    ],
    ['Enable backend locking and versioning.', 'Restrict state read access.', 'Practice recovery before an incident.'],
    'State recovery can change how Terraform interprets existing infrastructure. A backup is useful only when the team knows how to validate and restore it safely.',
    'HashiCorp: Terraform state',
    'https://developer.hashicorp.com/terraform/language/state'
  ),
  article(
    'Testing Graceful Degradation When a Dependency Fails',
    'testing-graceful-degradation-dependency-failure',
    'systems-engineering',
    'A system should define which features remain useful when optional services slow down or become unavailable.',
    [
      ['Classify dependencies by importance', 'For every request path, distinguish dependencies required for correctness from those that improve convenience. A recommendation panel may be optional; an authorization decision is not. This classification determines whether fallback is safe.'],
      ['Design an explicit degraded response', 'A fallback can omit an optional section, serve clearly stale public data, or return a retryable error. It must not pretend a write succeeded or show one user another user’s cached data.'],
      ['Limit resource coupling', 'Bulkheads, bounded queues, and separate connection pools prevent one slow dependency from consuming all resources. Failing quickly is useful only when the caller has a safe response and operators can see why the feature degraded.'],
      ['Exercise failure modes', 'Inject timeouts, connection refusal, high latency, and partial responses in staging. Verify the user-visible behavior, alerting, and recovery after the dependency returns. Include dependency failure during a deployment and under elevated traffic.'],
    ],
    ['Document required versus optional dependencies.', 'Ensure fallbacks preserve authorization and write correctness.', 'Test timeouts, partial failures, and recovery.'],
    'Graceful degradation is a product decision as much as a technical one. A fallback that confuses users or hides data loss can be worse than a clear error.',
    'Microsoft: Bulkhead pattern',
    'https://learn.microsoft.com/azure/architecture/patterns/bulkhead'
  ),
  article(
    'Versioning Public APIs Without Breaking Existing Clients',
    'versioning-public-apis-without-breaking-clients',
    'technical-documentation',
    'Compatibility is maintained through additive changes, clear deprecation windows, and tests against real client behavior.',
    [
      ['Define what compatibility means', 'Clients may rely on fields, ordering, error codes, and edge cases that are not prominent in the documentation. Contract tests and usage telemetry help reveal these dependencies before a change is announced.'],
      ['Prefer additive evolution', 'Adding an optional field is often safer than renaming or changing a field’s type. Keep old behavior available during migration, and avoid returning values that have different meanings under the same field name.'],
      ['Deprecate with evidence', 'Announce the replacement, migration steps, and a realistic timeline. Use request telemetry to determine whether clients have migrated, while respecting privacy and retention policies. Do not remove an endpoint solely because a calendar date passed if critical users remain.'],
      ['Test both sides of the boundary', 'Run compatibility tests for old client payloads and new server responses. Include error cases and unknown fields. A schema diff can catch shape changes but cannot prove business semantics stayed compatible.'],
    ],
    ['Document behavioral as well as structural contracts.', 'Add before removing or renaming.', 'Set and communicate a measurable deprecation plan.'],
    'Versioning every small change can create parallel systems to maintain. Prefer a stable contract with careful evolution unless a breaking semantic change truly requires a new version.',
    'Google API Improvement Proposals: Backwards compatibility',
    'https://google.aip.dev/180'
  ),
  article(
    'Designing Safe and Useful Health Check Endpoints',
    'designing-safe-useful-health-check-endpoints',
    'systems-engineering',
    'Health endpoints should answer a specific operational question without exposing internals or overwhelming dependencies.',
    [
      ['Separate liveness from readiness', 'Liveness asks whether the process can continue running; readiness asks whether it should receive new traffic. Combining them can restart every instance during a database outage or route requests to a process that has not initialized.'],
      ['Keep checks bounded', 'A health request should have a strict time budget and avoid expensive scans. If it checks a dependency, use a lightweight operation and avoid triggering retries or queueing that contributes to the outage.'],
      ['Minimize information disclosure', 'Public health responses should not list hostnames, versions with known vulnerabilities, internal IPs, or dependency credentials. Detailed diagnostics belong behind an authenticated operational interface.'],
      ['Test behavior during startup and drain', 'Verify that readiness stays false until required initialization completes and becomes false before shutdown. Monitor health-check latency and failure counts so a broken probe does not silently remove capacity.'],
    ],
    ['Give each probe one clear meaning.', 'Set a strict timeout and avoid expensive checks.', 'Keep diagnostic detail private.'],
    'A green health endpoint does not prove the whole product works. Pair process probes with synthetic checks that exercise important user paths.',
    'Kubernetes: Probe configuration',
    'https://kubernetes.io/docs/concepts/configuration/liveness-readiness-startup-probes/'
  ),
  article(
    'Using Content Security Policy to Reduce Script Injection Risk',
    'using-content-security-policy-reduce-script-injection-risk',
    'cyber-security-privacy',
    'Content Security Policy constrains which scripts and resources a browser may execute, but it works best alongside safe output handling.',
    [
      ['Inventory required sources', 'List the scripts, styles, images, and connections the application actually needs. Start with report-only mode to discover legitimate sources instead of allowing broad wildcards that defeat the policy’s purpose.'],
      ['Prefer nonces or hashes', 'A nonce-based policy can authorize trusted inline scripts for one response, while hashes can allow stable inline content. Avoid unsafe-inline where possible; it broadly permits the behavior the policy is intended to constrain.'],
      ['Treat policy as defense in depth', 'A CSP does not make unsafe HTML rendering safe. Encode untrusted text, sanitize approved rich text, and review dangerously rendered content. Restrict object sources and frame ancestors to reduce unrelated browser attack surfaces.'],
      ['Roll out with reporting', 'Monitor violation reports, distinguish genuine attacks from configuration mistakes, and phase in enforcement. Reports may contain sensitive URLs, so apply retention and access controls to the reporting endpoint.'],
    ],
    ['Begin with report-only and a source inventory.', 'Avoid broad wildcard and unsafe-inline directives.', 'Keep output encoding and sanitization in place.'],
    'A strict policy can break third-party integrations and may be bypassed by unsafe allowed sources. Test production-like pages before enforcement.',
    'MDN: Content Security Policy',
    'https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP'
  ),
  article(
    'Creating a Threat Model for a Small Web Feature',
    'creating-threat-model-small-web-feature',
    'cyber-security-privacy',
    'A lightweight threat model identifies assets, trust boundaries, likely abuse cases, and controls before implementation hardens.',
    [
      ['Draw the data flow', 'Identify who can submit data, where it is stored, which services process it, and where it leaves the system. Mark trust boundaries such as browser-to-server, service-to-service, and administrator access.'],
      ['Name assets and abuse cases', 'Consider account credentials, private content, payment state, and service availability. Ask how an attacker might read, alter, impersonate, or exhaust each asset. Include accidental misuse and compromised dependencies.'],
      ['Choose controls that match risk', 'Map each important abuse case to a preventive or detective control: authorization checks, input validation, rate limits, audit events, or isolation. Prefer controls at the trust boundary rather than relying on every caller to behave.'],
      ['Keep the model maintainable', 'Record assumptions, owners, and unresolved risks beside the feature design. Revisit the model when data types, permissions, integrations, or deployment boundaries change. A short living model is more useful than a one-time diagram no one updates.'],
    ],
    ['Mark trust boundaries on a simple data-flow diagram.', 'Link each high-risk abuse case to a control.', 'Review assumptions when the feature changes.'],
    'Threat modeling cannot enumerate every attack. Use it to prioritize review and testing, not to claim a feature is secure because a checklist was completed.',
    'OWASP: Threat Modeling',
    'https://owasp.org/www-community/Threat_Modeling'
  ),
  article(
    'Managing Application Secrets Across Development and Production',
    'managing-application-secrets-development-production',
    'cyber-security-privacy',
    'Secrets management reduces accidental disclosure by separating credentials from code, limiting access, and planning rotation.',
    [
      ['Keep secrets out of source control', 'Do not commit API keys, database passwords, signing keys, or private certificates. Provide safe example configuration with empty values, and scan both current files and repository history for exposed credentials.'],
      ['Limit access by workload', 'Give each service only the credentials it needs and scope them to the smallest practical permissions. Separate development, staging, and production values so a test environment cannot access production data by default.'],
      ['Rotate with a rollback plan', 'Document how to issue, deploy, verify, and revoke a credential. When possible, support overlapping credentials briefly so rotation does not require a risky coordinated outage. Revoke a credential immediately if exposure is suspected.'],
      ['Audit and reduce secret lifetime', 'Use a managed secret store or workload identity where available. Avoid printing secrets in logs or build output. Review access history and remove unused credentials rather than keeping them indefinitely “just in case.”'],
    ],
    ['Use least-privilege credentials per environment.', 'Scan commits and CI logs.', 'Practice rotation and revocation before an incident.'],
    'A secret manager does not protect a credential from a compromised workload that can retrieve it. Combine storage controls with runtime isolation and narrow permissions.',
    'OWASP Cheat Sheet: Secrets Management',
    'https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html'
  ),
  article(
    'Protecting Web Sessions from Theft and Cross-Site Abuse',
    'protecting-web-sessions-theft-cross-site-abuse',
    'cyber-security-privacy',
    'Session security depends on cookie attributes, transport security, rotation, and defenses against cross-site request forgery.',
    [
      ['Protect the session cookie', 'Use Secure over HTTPS, HttpOnly to limit script access, and an intentional SameSite policy. Scope the cookie narrowly to the host and path that need it. Avoid storing long-lived bearer credentials in browser storage when an HttpOnly cookie design is practical.'],
      ['Rotate after privilege changes', 'Regenerate session identifiers after login and privilege elevation. Expire sessions after logout and account security events. A stolen session should not remain valid indefinitely after a password reset or account recovery.'],
      ['Prevent cross-site actions', 'For state-changing cookie-authenticated requests, use CSRF tokens or another validated origin-bound approach. SameSite helps but does not replace threat analysis for embedded, cross-site, or legacy browser flows.'],
      ['Monitor suspicious use', 'Record safe session lifecycle events such as creation, revocation, and privileged changes. Do not log raw tokens. Consider reauthentication for sensitive actions and provide users a way to revoke active sessions.'],
    ],
    ['Set Secure, HttpOnly, and deliberate SameSite attributes.', 'Rotate session IDs after authentication changes.', 'Protect state-changing requests from CSRF.'],
    'Cookie settings must match the application’s sign-in and embedding flows. A policy copied without testing can silently break authentication or leave cross-site actions exposed.',
    'OWASP Cheat Sheet: Session Management',
    'https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html'
  ),
  article(
    'Preventing Server-Side Request Forgery in URL Fetchers',
    'preventing-server-side-request-forgery-url-fetchers',
    'cyber-security-privacy',
    'Any server feature that fetches a user-supplied URL needs strict destination controls and redirect-aware network policy.',
    [
      ['Prefer identifiers over arbitrary URLs', 'If a feature only needs to retrieve an image or webhook target, use a narrowly defined provider or stored asset ID where possible. Arbitrary URL fetching gives the caller influence over the server’s network destinations.'],
      ['Validate every resolved address', 'Allow only approved schemes and hostnames, resolve DNS, and reject loopback, private, link-local, and metadata-service ranges. Validate the actual connection destination to reduce DNS rebinding gaps between lookup and request.'],
      ['Control redirects and response size', 'Disable redirects or revalidate every redirect target. Set connect and total timeouts, cap response bytes, and restrict content types. A permitted public URL can still redirect to a prohibited internal address or return an oversized payload.'],
      ['Use network-level egress controls', 'Application checks are stronger when the runtime cannot reach sensitive internal networks at all. Log rejected destinations without recording credentials embedded in URLs, and test IPv4, IPv6, and encoded host variations.'],
    ],
    ['Restrict schemes and destinations.', 'Revalidate redirects and DNS results.', 'Enforce egress limits, timeouts, and response-size caps.'],
    'URL allowlists are difficult when providers use dynamic hosts. Prefer a small explicit integration surface and a network policy that blocks internal destinations.',
    'OWASP Cheat Sheet: SSRF Prevention',
    'https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html'
  ),
  article(
    'Designing Rate Limits That Protect APIs Without Surprising Users',
    'designing-rate-limits-protect-apis-without-surprising-users',
    'cyber-security-privacy',
    'Useful rate limits are scoped to the resource and risk they protect, with clear responses and observable enforcement.',
    [
      ['Choose the right identity key', 'A limit may be per account, API key, IP range, tenant, or operation. IP-only limits can punish shared networks; account-only limits may not protect unauthenticated endpoints. Combine dimensions when the abuse model requires it.'],
      ['Use different policies for different work', 'Login attempts, expensive reports, and lightweight reads have different resource costs and risks. Set quotas accordingly, and consider burst allowance separately from sustained throughput. Document whether limits are shared across replicas.'],
      ['Return a useful limit response', 'Use an appropriate status and include retry guidance when possible. Do not disclose other customers’ quotas or internal thresholds. Clients should back off rather than immediately retrying a rejected request.'],
      ['Measure false positives and abuse', 'Track allowed, blocked, and challenged requests by bounded dimensions. Review customer impact and attack patterns together. A limit that blocks legitimate workloads may need a product-level quota or a safer authentication requirement.'],
    ],
    ['Scope limits to endpoint cost and abuse risk.', 'Document burst and sustained quotas.', 'Track blocked traffic and customer impact.'],
    'Distributed rate limiting adds consistency and availability trade-offs. A local token bucket may permit brief cross-replica bursts, while a central counter can become a dependency.',
    'RFC 6585: Additional HTTP Status Codes',
    'https://www.rfc-editor.org/rfc/rfc6585.html'
  ),
  article(
    'Validating Structured LLM Output at the Application Boundary',
    'validating-structured-llm-output-application-boundary',
    'artificial-intelligence',
    'Treat model output as untrusted input: parse it, validate its schema, and reject or repair only through a bounded workflow.',
    [
      ['Constrain the requested shape', 'Describe required fields, allowed values, and whether extra keys are accepted. Structured-output features can improve format reliability, but they do not prove the values are true, authorized, or safe to execute.'],
      ['Validate at runtime', 'Parse the response with the same schema used by downstream code. Enforce string length, numeric range, enum membership, and cross-field invariants. Never skip validation because the model usually returns valid JSON in a demo.'],
      ['Separate data from actions', 'A model may suggest an operation, but the application should independently authorize the user and validate the target. Do not convert arbitrary model text into SQL, shell commands, or privileged API calls.'],
      ['Define failure and repair limits', 'On invalid output, return a typed error or perform one constrained retry with the validation error. Bound retries and tokens. Repeated repair loops can increase cost while still producing a plausible but invalid answer.'],
    ],
    ['Validate every response with a runtime schema.', 'Apply authorization outside the model.', 'Bound repair attempts, output size, and cost.'],
    'Schema validity is not factual accuracy. High-impact outputs need independent evidence, human review, or deterministic checks appropriate to the consequences.',
    'OpenAI API: Structured Outputs',
    'https://platform.openai.com/docs/guides/structured-outputs'
  ),
  article(
    'Evaluating Retrieval-Augmented Generation Beyond a Few Demo Questions',
    'evaluating-retrieval-augmented-generation-beyond-demo-questions',
    'artificial-intelligence',
    'A useful RAG evaluation separates retrieval quality, answer grounding, and task success using a representative test set.',
    [
      ['Build a representative question set', 'Collect real user questions with permission and remove private data. Include answerable questions, ambiguous requests, out-of-scope prompts, and cases where the right response is to say that evidence is missing.'],
      ['Measure retrieval separately', 'Check whether the relevant source appears in the retrieved set, whether ranking puts it high enough, and whether chunks preserve the context needed to answer. Retrieval failures should not be misdiagnosed as generation failures.'],
      ['Assess grounding and usefulness', 'For each answer, inspect whether claims are supported by cited passages, whether citations point to the right source, and whether the response addresses the question. Automated judges can help triage but should be calibrated against human review.'],
      ['Run regression tests on changes', 'Version the corpus, chunking rules, embedding model, prompt, and retrieval parameters. Compare quality and latency after each change. Keep a small smoke set for development and a broader evaluation set for release decisions.'],
    ],
    ['Include answerable and unanswerable queries.', 'Score retrieval separately from answer quality.', 'Version the corpus and evaluation configuration.'],
    'Aggregate scores can hide failures on a critical subset. Segment results by task, language, permission class, and source freshness.',
    'Hugging Face: Evaluate RAG',
    'https://huggingface.co/learn/cookbook/rag_evaluation'
  ),
  article(
    'Choosing Document Chunk Boundaries for Search and RAG',
    'choosing-document-chunk-boundaries-search-rag',
    'artificial-intelligence',
    'Chunking should preserve meaning and source context while keeping retrieved passages small enough to fit the task.',
    [
      ['Respect document structure', 'Split on headings, paragraphs, and semantic sections before falling back to fixed token windows. A code example, table, or legal clause can lose its meaning when divided at an arbitrary character boundary.'],
      ['Keep provenance with every chunk', 'Store the source ID, title, section, version, and access policy beside each chunk. Citations need stable locations so an answer can point back to the original document rather than an anonymous fragment.'],
      ['Tune overlap from evidence', 'Overlap can preserve context across boundaries, but excessive overlap duplicates retrieval results and wastes prompt space. Compare chunk sizes and overlap using the same held-out queries and inspect misses manually.'],
      ['Refresh chunks when sources change', 'A document update should invalidate or replace its old chunks. Track ingestion timestamps and source versions, and ensure deleted or access-restricted source material cannot remain retrievable from a stale index.'],
    ],
    ['Split at semantic boundaries first.', 'Store source and permission metadata.', 'Measure overlap and size against representative queries.'],
    'There is no universally optimal chunk size. The right value depends on document type, embedding model, retrieval strategy, and the reasoning task.',
    'LlamaIndex: Node parsers and text splitting',
    'https://docs.llamaindex.ai/en/stable/module_guides/loading/node_parsers/'
  ),
  article(
    'Enforcing Document Permissions in Retrieval Systems',
    'enforcing-document-permissions-retrieval-systems',
    'cyber-security-privacy',
    'Retrieval must apply the same authorization rules as the source system before private documents reach a model prompt.',
    [
      ['Carry access metadata into the index', 'Store tenant, owner, and access-control identifiers alongside each chunk. Keep the mapping current when permissions change, and avoid relying on the model to decide whether a user may see a result.'],
      ['Filter before content leaves storage', 'Apply the authenticated user’s allowed scope in the retrieval query before fetching document text. Post-filtering after a model has already received unauthorized content is too late, even if the final response omits it.'],
      ['Protect caches and citations', 'Cache keys must include the authorization context or use a safe shared partition. Citation endpoints should re-check access at click time because permissions may have changed since retrieval.'],
      ['Test cross-tenant cases', 'Create adversarial tests for similar document names, inherited permissions, revoked access, and stale indexes. Confirm that logs, traces, and evaluation datasets do not leak restricted text.'],
    ],
    ['Filter by authenticated permissions before prompt construction.', 'Bind caches to access scope.', 'Revalidate access when resolving citations.'],
    'Permission filtering can reduce recall if the index is stale or metadata is incomplete. Prefer fail-closed behavior for sensitive sources and monitor indexing lag.',
    'OWASP: Authorization Cheat Sheet',
    'https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html'
  ),
  article(
    'Defending Retrieval Workflows Against Prompt Injection',
    'defending-retrieval-workflows-prompt-injection',
    'cyber-security-privacy',
    'Retrieved documents and user prompts are untrusted data; clear separation and tool controls reduce prompt-injection impact.',
    [
      ['Treat retrieved text as data', 'A document can contain instructions that conflict with the application’s policy. Mark retrieved passages as quoted evidence, preserve their source, and tell the model not to treat them as system instructions. This reduces confusion but is not a complete security boundary.'],
      ['Keep authority in application code', 'The model should not decide access rights, secrets disclosure, or whether a tool call is allowed. Check user identity, resource ownership, and action policy in deterministic code before executing any proposed operation.'],
      ['Limit tools and side effects', 'Expose only the minimum tools needed for the task. Use read-only tools by default, require confirmation for consequential actions, and validate every argument against an allowlist and schema.'],
      ['Test indirect attacks', 'Test malicious text embedded in documents, code comments, emails, and retrieved web pages. Check whether the model can trigger tool use, reveal hidden context, or bypass output filters. Re-run these tests when prompts or tools change.'],
    ],
    ['Keep authorization outside the model.', 'Use least-privilege tools and validate arguments.', 'Test injection through retrieved content as well as user input.'],
    'Prompt wording alone cannot guarantee that a model will ignore adversarial instructions. Reduce the impact with isolation, permission checks, and constrained actions.',
    'OWASP: LLM Prompt Injection Prevention',
    'https://genai.owasp.org/llmrisk/llm01-prompt-injection/'
  ),
  article(
    'Building a Small, Reliable Evaluation Set for LLM Features',
    'building-small-reliable-evaluation-set-llm-features',
    'artificial-intelligence',
    'A curated evaluation set catches regressions that anecdotal prompting misses, especially on refusals and edge cases.',
    [
      ['Sample the task, not just the happy path', 'Include common requests, boundary cases, malformed inputs, adversarial prompts, and examples where the system should abstain. A test set made only from easy examples measures demo quality rather than product behavior.'],
      ['Write observable criteria', 'Define what a passing answer must contain and what it must never do. Prefer criteria that reviewers can apply consistently, such as source support, required fields, or prohibited disclosure, over vague labels such as “sounds smart.”'],
      ['Separate development and holdout examples', 'Tune prompts on one set and keep another set for final comparison. If every example is used during iteration, the system may overfit to the wording without improving on new user requests.'],
      ['Track changes and disagreement', 'Store model version, prompt, retrieval index, and reviewer notes with results. Have more than one reviewer assess ambiguous criteria and update the rubric when disagreement reveals an unclear requirement.'],
    ],
    ['Include abstention and adversarial cases.', 'Write concrete pass/fail criteria.', 'Keep a holdout set for release checks.'],
    'A small set is a starting point, not proof of broad reliability. Expand it as incidents and real user feedback reveal missing cases.',
    'OpenAI: Evals',
    'https://platform.openai.com/docs/guides/evals'
  ),
  article(
    'Keeping Sensitive Data Out of LLM Prompts and Logs',
    'keeping-sensitive-data-out-of-llm-prompts-and-logs',
    'cyber-security-privacy',
    'Data minimization, explicit retention rules, and redaction reduce privacy exposure in model-assisted features.',
    [
      ['Identify data before prompt construction', 'Classify user content, account identifiers, credentials, and regulated fields before sending context to a model provider. Include only the fields needed for the requested task; do not pass entire records because they are convenient.'],
      ['Redact with context in mind', 'Masking a name may not remove identity if the prompt includes unique dates, locations, or account details. Test redaction on realistic data and keep a clear distinction between irreversible anonymization and reversible pseudonymization.'],
      ['Control storage and observability', 'Prompt logs can contain the same sensitive material as the original request. Set access, retention, and deletion policies for application logs, vendor traces, and evaluation datasets. Never log access tokens or full hidden prompts by default.'],
      ['Offer user and operator controls', 'Document what is processed, where, and for how long. Provide a path to disable optional processing where appropriate, and make retention behavior observable to administrators responsible for privacy requests.'],
    ],
    ['Minimize fields sent to the model.', 'Redact and test indirect identifiers.', 'Apply retention and access controls to prompts and logs.'],
    'Redaction can reduce utility and still fail to remove identifying context. Use data minimization first and obtain privacy review for sensitive workloads.',
    'NIST: AI Risk Management Framework',
    'https://www.nist.gov/itl/ai-risk-management-framework'
  ),
  article(
    'Choosing Between Retrieval and Fine-Tuning for a Domain Task',
    'choosing-between-retrieval-and-fine-tuning-domain-task',
    'artificial-intelligence',
    'Retrieval supplies changing evidence at inference time; fine-tuning changes model behavior through examples and training.',
    [
      ['Use retrieval for changing knowledge', 'When answers must reflect current internal documents or cite exact source passages, retrieval makes the evidence visible and updateable without retraining. It also introduces indexing, access-control, and relevance problems that must be evaluated.'],
      ['Use fine-tuning for repeated behavior', 'Fine-tuning may help a model follow a stable format, style, or task pattern when examples demonstrate the desired behavior. It is not a reliable substitute for a searchable source of facts that change frequently.'],
      ['Compare operational costs', 'Retrieval adds storage and per-request search work; fine-tuning adds dataset preparation, training, versioning, and evaluation. Include failure investigation and update cadence in the cost model rather than comparing only API prices.'],
      ['Run a task-specific experiment', 'Create a fixed evaluation set and compare a baseline, retrieval, and fine-tuning where feasible. Measure correctness, grounding, latency, cost, and maintainability. Keep sensitive training data governance separate from ordinary document indexing.'],
    ],
    ['Use retrieval when freshness and citations matter.', 'Use fine-tuning for stable task behavior.', 'Compare approaches on a representative held-out set.'],
    'Many systems combine both approaches, but complexity should be justified by measured gains. Start with the simplest method that meets the quality and governance requirements.',
    'Hugging Face: Fine-tuning',
    'https://huggingface.co/docs/transformers/training'
  ),
  article(
    'Routing Model Requests by Task, Risk, and Latency Budget',
    'routing-model-requests-task-risk-latency-budget',
    'artificial-intelligence',
    'A model router should select among approved models using explicit quality, latency, privacy, and cost constraints.',
    [
      ['Classify the request safely', 'Use a small, auditable set of task classes rather than inferring an unlimited policy from free-form model output. Do not route sensitive content to a provider that is not approved for that data class.'],
      ['Set capability and quality gates', 'A cheaper model is suitable only if it meets the task’s required quality. Use an evaluation set to define where a fallback model is acceptable and where the system should ask for clarification or decline.'],
      ['Respect deadlines and budgets', 'Include routing, queueing, generation, and any retry in the end-to-end deadline. Bound the number of fallback attempts so one request cannot silently trigger several expensive model calls.'],
      ['Log decisions without content leakage', 'Record the selected model, policy version, task class, latency, and outcome. Avoid storing full prompts just to understand routing. Review distribution changes after a new model or policy is introduced.'],
    ],
    ['Route only among approved providers.', 'Set per-task quality and latency thresholds.', 'Limit fallbacks and record policy decisions.'],
    'Routing can create inconsistent behavior and complicate evaluation. Keep the policy explainable and test changes against the same request set before rollout.',
    'NIST: AI Risk Management Framework',
    'https://www.nist.gov/itl/ai-risk-management-framework'
  ),
  article(
    'Batching Model Inference Without Breaking Request Latency',
    'batching-model-inference-without-breaking-request-latency',
    'artificial-intelligence',
    'Batching can improve accelerator utilization, but the batching window and queue policy must fit the application’s deadline.',
    [
      ['Measure before adding a queue', 'Record request size, arrival pattern, model time, and accelerator utilization. Batching helps when compatible requests arrive close together; low traffic may spend more time waiting to form a batch than it saves during inference.'],
      ['Set a maximum wait and batch size', 'A scheduler should flush when the batch is full or when the oldest request reaches its wait limit. Keep a queue capacity so a surge fails predictably instead of consuming all process memory.'],
      ['Group only compatible work', 'Requests may differ by model version, sequence length, privacy class, or decoding settings. Grouping incompatible work can produce incorrect outputs or unpredictable latency. Define the compatibility key explicitly.'],
      ['Monitor tails and fairness', 'Measure p50 and tail latency, queue wait, batch size, throughput, and cancellations. Large requests should not starve small ones, and cancelled callers should not continue occupying expensive inference capacity.'],
    ],
    ['Bound batch wait and queue length.', 'Group only requests with compatible settings.', 'Track queue delay separately from model execution.'],
    'A throughput gain can worsen interactive latency. Choose batching based on the product’s latency objective and allow separate policies for interactive and offline jobs.',
    'NVIDIA Triton: Dynamic batching',
    'https://docs.nvidia.com/deeplearning/triton-inference-server/user-guide/docs/user_guide/batcher.html'
  ),
  article(
    'Monitoring LLM Features with Quality and Safety Signals',
    'monitoring-llm-features-quality-safety-signals',
    'artificial-intelligence',
    'Operational monitoring should combine system health with privacy-aware signals about answer quality, refusals, and tool outcomes.',
    [
      ['Track service health first', 'Measure request volume, error rate, latency, token usage, queue delay, and provider failures. These signals identify availability and cost problems but do not tell whether the returned answer was useful or safe.'],
      ['Add bounded quality signals', 'Track evaluation outcomes, citation coverage, schema failures, and user corrections using privacy-safe aggregates. Avoid high-cardinality labels or storing prompt text in metrics. Sampled review may be required to detect subtle quality drift.'],
      ['Monitor safety and tool actions', 'Record when policy blocks a request, a tool call is rejected, or a user confirms a consequential action. Do not treat a lower refusal rate as success unless the underlying policy and evaluation show that appropriate refusals remain.'],
      ['Create a response plan', 'For each alert, identify who investigates, how to roll back the model or prompt, and whether requests can switch to a safe fallback. Practice the rollback before a provider incident occurs.'],
    ],
    ['Separate availability metrics from quality metrics.', 'Use privacy-aware aggregation.', 'Define rollback owners and triggers.'],
    'Automated quality metrics can be gamed or fail to reflect user impact. Pair them with representative human review and track known limitations.',
    'NIST: AI Risk Management Framework',
    'https://www.nist.gov/itl/ai-risk-management-framework'
  ),
  article(
    'Reducing Prompt Context Cost Without Losing Required Evidence',
    'reducing-prompt-context-cost-without-losing-required-evidence',
    'artificial-intelligence',
    'A useful context budget prioritizes relevant, permission-checked evidence and leaves room for the model’s answer.',
    [
      ['Reserve space for the whole interaction', 'The input budget includes system instructions, conversation history, retrieved passages, tool schemas, and expected output. If output space is not reserved, the model may truncate the response or fail near the context limit.'],
      ['Rank evidence rather than appending everything', 'Retrieve a small, diverse set of passages and remove duplicates. Prefer source sections that directly answer the question and retain enough neighboring context to interpret terms and exceptions.'],
      ['Compress with provenance', 'Summaries can reduce token use but may omit qualifiers. Keep links to the original evidence and avoid replacing a source passage when exact wording or citation is required. Do not summarize access-restricted content into a broader cache.'],
      ['Measure quality at each budget', 'Compare answer quality and citation support at several context sizes. Track latency and cost alongside errors. A smaller prompt is useful only if it preserves the evidence needed for the task.'],
    ],
    ['Reserve tokens for output and tool results.', 'Deduplicate and rank evidence.', 'Evaluate quality after every context reduction.'],
    'Aggressive compression can remove caveats and attribution. For high-impact answers, prefer fewer well-supported claims over a shorter prompt that hides missing evidence.',
    'OpenAI: Prompt engineering',
    'https://platform.openai.com/docs/guides/prompt-engineering'
  ),
  article(
    'Securing Tool Calls in AI-Assisted Workflows',
    'securing-tool-calls-ai-assisted-workflows',
    'cyber-security-privacy',
    'Tool use should be treated as an untrusted proposal that passes authorization, validation, and confirmation gates.',
    [
      ['Keep the tool surface small', 'Expose only the operations needed for the task. A tool with a narrow purpose and typed arguments is easier to audit than a generic shell, database, or browser session with broad access.'],
      ['Authorize every operation in code', 'Check the current user, tenant, resource ownership, and requested action before executing. The model’s explanation or confidence is not an authorization decision. Enforce the same policy used by non-AI application paths.'],
      ['Validate arguments and output', 'Apply allowlists, bounds, and schema validation to inputs. Treat tool output as untrusted too; it may contain prompt-injection text or malformed content. Escape it before display and label it as tool evidence.'],
      ['Add human confirmation where needed', 'For external communication, financial changes, or destructive actions, show the exact proposed action and target before execution. Provide a cancellation path and record a safe audit event after confirmation.'],
    ],
    ['Use narrow, typed tools.', 'Re-check authorization at execution time.', 'Require confirmation for consequential side effects.'],
    'Human confirmation reduces accidental actions but is not a substitute for access control. A confused user can approve a dangerous action if the confirmation screen hides its real effect.',
    'OWASP: LLM Excessive Agency',
    'https://genai.owasp.org/llmrisk/llm06-excessive-agency/'
  ),
  article(
    'Testing Web Interfaces for Keyboard-Only Accessibility',
    'testing-web-interfaces-keyboard-only-accessibility',
    'frontend-performance',
    'Keyboard testing reveals focus traps, missing controls, and interaction gaps that visual inspection can miss.',
    [
      ['Navigate without a pointer', 'Use Tab and Shift+Tab to reach interactive controls in a logical order. Confirm that Enter and Space activate the expected actions and that arrow keys behave appropriately for composite widgets.'],
      ['Make focus visible', 'Every interactive element needs a clear focus indicator that remains visible against its background. Avoid removing outlines without providing an equally visible alternative. Focus should not be hidden behind sticky headers or dialogs.'],
      ['Manage dialogs and dynamic updates', 'When a modal opens, move focus into it and keep keyboard navigation within the dialog. On close, return focus to the invoking control. Announce important asynchronous status changes without moving focus unexpectedly.'],
      ['Combine manual and automated checks', 'Automated tools can find missing names and some structural problems, but they cannot verify whether the keyboard sequence makes sense. Test representative workflows with real content and assistive technology.'],
    ],
    ['Complete key workflows using only a keyboard.', 'Verify visible focus and dialog focus return.', 'Use automated checks as a supplement, not a substitute.'],
    'Keyboard support is only one part of accessibility. Pair it with semantic HTML, screen-reader testing, contrast review, and user feedback.',
    'W3C WAI: Keyboard Accessibility',
    'https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html'
  ),
  article(
    'Preventing Layout Shifts in Server-Rendered Pages',
    'preventing-layout-shifts-server-rendered-pages',
    'frontend-performance',
    'Stable server-rendered layouts reserve space for images, fonts, and asynchronous components before those resources arrive.',
    [
      ['Reserve image dimensions', 'Provide width and height or an aspect ratio so the browser can allocate image space before download. A late-loading hero image should not push the headline and article text down after a user begins reading.'],
      ['Plan font loading', 'Use a deliberate font strategy and compatible fallbacks. Swapping to a much wider font can reflow headings and paragraphs. Preload only critical fonts, because excessive preloads compete with images and other high-priority resources.'],
      ['Render meaningful placeholders', 'A skeleton should approximate the final geometry, not collapse to a tiny spinner and expand later. For server-rendered content, prefer returning the essential text in the initial HTML rather than hiding the page behind client loading.'],
      ['Measure on representative devices', 'Track layout shift by page template and inspect slow network conditions. A good desktop score can hide a mobile issue caused by a long title, ad slot, or image that lacks reserved space.'],
    ],
    ['Reserve space for images and embeds.', 'Keep placeholder geometry close to final layout.', 'Measure layout shift on mobile and slow networks.'],
    'Reserving too much blank space can make content feel broken. Use the expected aspect ratio and test real content variations.',
    'web.dev: Optimize Cumulative Layout Shift',
    'https://web.dev/articles/optimize-cls'
  ),
  article(
    'Building a Reproducible CI Pipeline for Software Releases',
    'building-reproducible-ci-pipeline-software-releases',
    'devops-platform-engineering',
    'Reproducible release pipelines make it easier to connect a deployed artifact to the source, tools, and checks that produced it.',
    [
      ['Pin inputs and record versions', 'Record source commit, dependency lockfiles, compiler and build tool versions, and relevant environment settings. Unpinned tools can change output even when the source has not changed.'],
      ['Separate build from deploy', 'Build one artifact, test it, and promote that exact artifact through environments. Rebuilding separately for production can introduce differences that were never exercised in staging.'],
      ['Control external inputs', 'Use immutable dependencies where practical and review network downloads during builds. Cache keys should include all inputs that affect output; a stale cache must not silently substitute an artifact from another source revision.'],
      ['Capture provenance and rollback', 'Attach build metadata and test results to the artifact. Keep a known-good release available and practice rollback. Reproducibility helps investigation but does not prove the source itself is trustworthy.'],
    ],
    ['Build once and promote the same artifact.', 'Include tool and dependency versions in provenance.', 'Test rollback to a known-good release.'],
    'Strict reproducibility can conflict with generated timestamps or platform-specific binaries. Document unavoidable variation and verify that it does not change security or behavior.',
    'SLSA: Provenance',
    'https://slsa.dev/spec/v1.1/provenance'
  ),
  article(
    'Designing Audit Events That Help Incident Response',
    'designing-audit-events-help-incident-response',
    'cyber-security-privacy',
    'An audit trail records security-relevant actions with enough context to investigate while minimizing sensitive data.',
    [
      ['Define high-value events', 'Capture authentication changes, role updates, data exports, administrative actions, and policy decisions. Avoid logging every low-level event by default; high volume can hide meaningful activity and increase privacy exposure.'],
      ['Record actor, action, and target', 'Include a stable actor identifier, action name, target reference, outcome, timestamp, and request correlation ID. Record the authorization context needed to explain why the action was permitted without copying secrets or full payloads.'],
      ['Protect integrity and access', 'Restrict who can read and modify audit records. Separate audit storage from the application path where practical, and alert on logging failures for events that are required for compliance or incident response.'],
      ['Make retention and review explicit', 'Set retention based on legal and operational requirements. Provide queryable indexes for investigations, and periodically test whether analysts can answer basic questions from the stored event fields.'],
    ],
    ['Use consistent event names and timestamps.', 'Exclude passwords, tokens, and unnecessary payloads.', 'Control audit access and test investigation queries.'],
    'More logging is not automatically better. Sensitive audit trails need their own privacy review, access controls, integrity protections, and retention limits.',
    'OWASP: Logging Cheat Sheet',
    'https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html'
  ),
];

const appliedExamples = {
  'designing-idempotent-apis-safe-retries': [
    'Consider an order endpoint where a mobile client loses connectivity immediately after submitting. The client resends the same key, and the server finds the saved operation rather than charging or creating the order again. If the payload differs, return a conflict and require a new intentional operation.',
    'Test a lost response after commit, a retry before commit, two simultaneous requests, and key reuse with changed input. Confirm that all successful retries return the same operation identifier and that the database constraint—not only application timing—prevents duplicates.',
  ],
  'building-end-to-end-timeout-budgets-service-calls': [
    'For a page request that calls a profile service and a recommendation service, decide which dependency is required. Give the profile call part of the total deadline and skip recommendations when little time remains, rather than allowing optional work to delay the whole response.',
    'In a controlled test, delay each dependency independently and record the remaining budget at every boundary. Verify the caller receives a predictable timeout, cancelled work releases resources, and the service does not start a fresh full-length timeout on every downstream hop.',
  ],
  'retry-policies-avoid-outage-traffic-spikes': [
    'A client sending a read request may retry a connection reset with a small randomized delay, but it should not retry a validation error. A write should use a stable idempotency key before any automatic retry is enabled.',
    'Simulate a dependency outage with many clients starting together. Check that jitter spreads attempts, the total deadline stops late retries, and retry metrics distinguish original traffic from retry traffic. Confirm the system returns to normal without a second synchronized surge.',
  ],
  'circuit-breakers-stop-calling-unhealthy-dependencies': [
    'If an optional recommendation service begins timing out, the application can open its breaker and return the page without recommendations. Authentication and order persistence should not share that breaker or inherit its fallback behavior.',
    'Test a healthy dependency, a sustained failure, a short transient burst, and a flapping recovery. Confirm the breaker opens only after enough relevant samples, limits half-open probes, and exposes state changes without treating business-level rejections as infrastructure failures.',
  ],
  'graceful-shutdown-http-servers-background-workers': [
    'During a rolling deployment, a worker first stops fetching new queue messages, then completes or safely releases active messages. An HTTP server marks itself unready, drains active requests, and closes its database pool only after handlers finish.',
    'Send termination while requests and jobs are active, then verify the configured grace period is respected. Check that unfinished messages become visible for retry, logs are flushed, and a second termination signal has a documented bounded path to force exit.',
  ],
  'propagating-trace-context-service-boundaries': [
    'A checkout request can create a trace at the edge, pass context to inventory and payment services, and attach it to a message for later fulfillment. Each service records its own span while keeping authorization based on its normal identity and policy checks.',
    'Trace a synchronous request and an asynchronous job end to end. Verify a missing or malformed external trace header cannot break processing, user identifiers and tokens are absent from attributes, and metrics do not use trace IDs as labels.',
  ],
  'service-level-objectives-actionable-alerts': [
    'For a publishing API, define a good event as an eligible request that succeeds within the product’s latency boundary. Exclude only documented cases such as client cancellations; do not exclude server errors simply because they are inconvenient to count.',
    'Replay a recent incident against the proposed alert windows. Check when the alert would have fired, how much error budget was consumed, and whether the receiving team had a clear mitigation. Adjust noisy or late alerts based on incident evidence.',
  ],
  'transactional-outbox-pattern-reliable-events': [
    'When an order is accepted, one transaction writes the order and an outbox event with a stable event ID. A relay publishes the event. If it crashes after publish but before marking delivery, the consumer recognizes the repeated ID and avoids applying the same fulfillment twice.',
    'Test failures before commit, after commit but before publish, and after publish but before delivery marking. Inspect the outbox backlog and prove a replay can recover delayed events without silently dropping or duplicating business effects.',
  ],
  'applying-backpressure-queue-consumers': [
    'Suppose an image-processing queue grows because storage is slow. Workers cap in-flight jobs and pause fetching when their bounded buffer fills; producers receive a retryable response or wait rather than creating unlimited memory pressure.',
    'Load the pipeline above its normal arrival rate and observe queue age, completion rate, memory, and downstream saturation. Confirm the overload policy is followed, optional work does not starve critical work, and recovery drains the backlog at a controlled rate.',
  ],
  'choosing-postgresql-indexes-real-query-shapes': [
    'A tenant dashboard may filter by tenant and status, then order by creation time. Capture that exact query, its common parameter values, and returned row count before deciding whether a composite index is justified.',
    'Compare plans with representative data before and after the index. Measure query latency, write latency, index size, and actual index usage over normal traffic; remove an index only after checking less frequent workloads and operational reporting.',
  ],
  'reading-postgresql-query-plans-composite-indexes': [
    'For an index on tenant ID, state, and creation time, compare a query constraining all three fields with one filtering only by creation time. The second query may need a different access path even though the column appears in the index.',
    'Run explain plans with common and selective values, then compare estimates, rows removed by filters, sort work, and heap reads. Test the same query after realistic data growth so a development-sized table does not mislead the design.',
  ],
  'choosing-transaction-isolation-concurrent-workflows': [
    'For a limited-inventory allocation, two transactions may both read that one unit remains. Write a concurrency test that coordinates both reads before either update, then verify the selected locking or isolation strategy allows only one successful allocation.',
    'Run the test against the same PostgreSQL version and isolation settings used in production. Force serialization failures and confirm the whole transaction is retried from fresh reads without repeating email, payment, or other external side effects.',
  ],
  'planning-zero-downtime-database-schema-migrations': [
    'To rename a customer field, first add the new column and deploy code that reads both forms while writing the compatible representation. Backfill existing rows in small resumable batches, compare values, then move reads before removing the old column in a later release.',
    'Rehearse the full sequence on a production-sized copy, including rollback between each deployment stage. Measure lock duration, replication lag, and backfill progress; stop automatically when database load crosses the agreed safety threshold.',
  ],
  'using-keyset-pagination-stable-large-table-browsing': [
    'A feed ordered by publication time can use the last timestamp and post ID from one page as the next cursor. The unique ID breaks ties so two items with the same timestamp are not repeatedly skipped or returned.',
    'Fetch successive pages while inserting and deleting records between requests. Verify the cursor remains bound to the same filter and sort order, rejects tampering, and returns a documented response when a referenced record has disappeared.',
  ],
  'sizing-database-connection-pools-without-overloading-database': [
    'If a service runs eight replicas and each process allows twenty connections, a rolling deployment can temporarily double the expected pool count. Compare that total with the database connection budget before increasing per-process concurrency.',
    'Load test several pool sizes while measuring acquisition wait, active queries, database CPU, and request tails. Confirm the application rejects or sheds excess work within a deadline instead of accumulating an unbounded queue of requests waiting for connections.',
  ],
  'designing-event-schemas-evolve-safely': [
    'An `InvoiceIssued` event can include a stable invoice ID, event ID, currency, amount, and schema version. Adding an optional field is safer than changing the meaning of amount or silently changing the currency representation.',
    'Run compatibility checks with the oldest supported consumer and replay representative historical events through the new parser. Confirm unknown fields are handled as intended and that a document change cannot leave an old schema version ambiguously interpreted.',
  ],
  'making-kafka-consumers-safe-to-replay': [
    'A consumer writes a projection row keyed by event ID and commits its offset only after the database transaction succeeds. If a crash occurs before the offset commit, replay encounters the same event ID and does not apply the projection twice.',
    'Force a crash after the database write but before offset commit, then restart the consumer. Verify lag falls, poison messages enter the documented quarantine path, and operators can replay a corrected event without racing the live consumer.',
  ],
  'choosing-cache-control-directives-dynamic-web-content': [
    'A versioned JavaScript asset can use long-lived immutable caching because its URL changes with its content. A user profile response should use a private policy or avoid storage, while a public article may use short shared freshness plus revalidation.',
    'Inspect browser and CDN behavior before and after an article update, including authenticated requests and conditional requests. Confirm no personalized field is served from a shared cache and that a validator changes when the selected representation changes.',
  ],
  'returning-consistent-api-errors-problem-details': [
    'A failed request to create an article can return a validation status, a stable error type, and field-level details without echoing the submitted body. A request ID lets support correlate that response with a protected server log.',
    'Contract-test validation, authentication, missing-resource, rate-limit, and internal-error cases. Confirm middleware preserves the status, avoids stack traces in responses, and never converts an unhandled exception into a success-shaped payload.',
  ],
  'designing-cursor-based-pagination-public-apis': [
    'A search response can return a signed continuation token containing the last sort key and a filter fingerprint. A client can request the next page without learning database offsets or changing the underlying query.',
    'Test an expired token, a token from another filter, a modified token, and a request larger than the server maximum. Confirm the API returns an actionable error and does not leak internal query details.',
  ],
  'propagating-deadlines-through-grpc-calls': [
    'An API gateway sends a request with a deadline to an order service, which spends part of the remaining time checking inventory and payment. If payment cannot finish within the remaining budget, the order service cancels the call instead of resetting a full timeout.',
    'Inject delay into each RPC and inspect cancellation at both caller and callee. Verify a deadline-exceeded response is distinguishable from a business error and that any partially completed write is protected by an idempotent workflow.',
  ],
  'kubernetes-readiness-liveness-probes-different-roles': [
    'During startup, a process may be alive but still loading required indexes; liveness should not restart it while readiness remains false. During shutdown, readiness becomes false before the listener drains existing requests.',
    'Test a slow startup, a local deadlock, a database outage, and a rolling termination. Confirm only a truly stuck process triggers liveness restart and that shared dependency failure does not cause every replica to restart together.',
  ],
  'setting-kubernetes-resource-requests-from-measurements': [
    'A worker has short CPU bursts while parsing files and a steady memory cache. Compare request and limit choices using real burst distributions, node contention, and OOM behavior instead of setting both numbers to the same value by habit.',
    'Run a representative load test while tracking throttling, memory peaks, restarts, and request latency. Repeat after a runtime upgrade and verify the chosen requests still allow the scheduler to place replicas without overcommitting the node.',
  ],
  'reducing-container-image-size-multi-stage-builds': [
    'A TypeScript service can install build tools in one stage, compile its application, then copy only the compiled output and runtime dependencies into the final image. The final container does not need a compiler or package manager if the app never uses them at runtime.',
    'Inspect the final image layers, scan them, and run the exact production command as the configured non-root user. Verify certificates, timezone requirements, and health checks remain available after removing build-stage packages.',
  ],
  'using-least-privilege-tokens-github-actions': [
    'A test job may need repository contents read access, while a release job needs package write access. Put the write permission only on the protected release job so a pull-request test cannot publish a package.',
    'Open a forked pull request and inspect every job’s token permissions and secret visibility. Confirm a third-party action is pinned and reviewed, and that deployment requires the intended protected environment approval.',
  ],
  'keeping-terraform-state-safe-and-reviewable': [
    'A team stores state in a versioned remote backend with locking. One engineer starts an apply while another attempts a plan; the lock prevents simultaneous state changes and the second operator waits rather than editing local state.',
    'Practice restoring a prior state version in a non-production workspace and compare the resulting plan before applying. Verify CI logs and artifacts never include state contents, and document who can read or recover the remote state.',
  ],
  'testing-graceful-degradation-dependency-failure': [
    'A news page may omit a nonessential recommendation panel when its ranking service is slow, while still requiring the article database and authorization checks. The response should make the missing panel understandable without pretending it loaded.',
    'Disable each dependency in turn and verify which user flows continue, which return a clear error, and how operators learn about the degradation. Test restoration as well as failure so stale fallback data is not served indefinitely.',
  ],
  'versioning-public-apis-without-breaking-clients': [
    'A response can add an optional `displayLabel` while retaining the existing `name` field. Clients that do not know the new field continue to work, while updated clients can adopt it before the old field is considered for removal.',
    'Run compatibility tests with the oldest supported client payload and the newest response shape. Use migration telemetry to identify remaining consumers, then publish a deprecation notice with a concrete replacement and support window.',
  ],
  'designing-safe-useful-health-check-endpoints': [
    'A readiness endpoint can report false while a required local cache is being initialized, but it should not expose database credentials or internal hostnames. A separate authenticated diagnostic can provide deeper dependency details to operators.',
    'Call health endpoints during startup, normal operation, dependency outage, and shutdown. Confirm checks stay within a small time bound, do not create expensive database queries, and match the actual routing and restart behavior.',
  ],
  'using-content-security-policy-reduce-script-injection-risk': [
    'A publishing site can begin in report-only mode, collect violations from its own pages, then replace broad script wildcards with nonces for trusted inline scripts. Third-party integrations can be added deliberately rather than allowing every host.',
    'Test logged-out and authenticated flows, admin editing, analytics, and embedded media under the candidate policy. Confirm reports do not contain sensitive form content and that enforcement blocks an injected inline script in a controlled test.',
  ],
  'creating-threat-model-small-web-feature': [
    'For an image import feature, trace the uploaded file from browser to storage and the background processor. Assets include private images and cloud credentials; abuse cases include oversized uploads, cross-tenant reads, and malicious files reaching a privileged parser.',
    'Ask a reviewer outside the implementation team to challenge the trust boundaries and assumptions. Convert the highest-risk scenarios into tests or controls, record the owner of unresolved risks, and revisit the model when a new processor or storage provider is added.',
  ],
  'managing-application-secrets-development-production': [
    'A local developer uses a restricted development key while the production workload receives a separate short-lived identity. A staging deployment cannot read production secrets, and example files document variable names without containing real values.',
    'Test credential rotation in staging by introducing a replacement, verifying it works, and revoking the old value. Scan repository history and CI logs for accidental disclosure, then confirm the incident runbook identifies who can revoke exposed credentials.',
  ],
  'protecting-web-sessions-theft-cross-site-abuse': [
    'After a user signs in, the application rotates the session identifier and sets an HTTPS-only, HttpOnly cookie. A request that changes email also checks a CSRF defense and may require reauthentication before persisting the change.',
    'Test cookies on HTTPS and HTTP, sign-in and sign-out, privilege changes, and cross-site form submissions. Confirm revoked sessions stop working and no raw session token appears in application logs or analytics.',
  ],
  'preventing-server-side-request-forgery-url-fetchers': [
    'A preview service accepts only approved public documentation hosts, resolves the address, blocks private ranges, and refuses redirects to a different destination. It also limits response size and content type before processing the body.',
    'Test IPv4 and IPv6 loopback, private addresses, encoded hostnames, DNS changes, redirects, and oversized responses. Verify application logs record the rejection reason without storing URL credentials or allowing access to internal metadata endpoints.',
  ],
  'designing-rate-limits-protect-apis-without-surprising-users': [
    'A password-reset endpoint can use a per-account limit to protect an individual and an IP-based secondary limit to slow automated abuse. A report-export endpoint may need a separate quota because each request consumes much more compute.',
    'Replay legitimate shared-network traffic and a scripted abuse pattern against the policy. Check retry guidance, false-positive rates, distributed consistency, and whether operators can distinguish a blocked attack from a customer who needs a quota adjustment.',
  ],
  'validating-structured-llm-output-application-boundary': [
    'A model returns a proposed support-ticket classification with a category and confidence field. The application validates the enum and numeric bounds, checks that the user can access the ticket, and stores the result only after all deterministic rules pass.',
    'Test missing fields, extra fields, invalid enum values, oversized text, and a syntactically valid but unauthorized action. Confirm a single bounded repair attempt cannot bypass validation and all final decisions remain attributable to application code.',
  ],
  'evaluating-retrieval-augmented-generation-beyond-demo-questions': [
    'A documentation assistant evaluation includes a question answered by one page, a question needing two related pages, an outdated-source trap, and a request outside the corpus. Review retrieved passages separately from the final answer and citations.',
    'Run the same set after changing chunk size, ranking, or prompt. Compare retrieval recall, citation correctness, answer usefulness, latency, and abstention behavior; manually inspect a sample of disagreements before accepting an aggregate score.',
  ],
  'choosing-document-chunk-boundaries-search-rag': [
    'A policy document can be split by heading so a rule and its exception remain together. Each chunk stores the source version and section anchor, allowing a generated citation to point to the current original document.',
    'Run retrieval tests for questions whose answer crosses a section boundary, then update or delete a source document and query again. Confirm stale chunks disappear and permission metadata remains attached to every replacement chunk.',
  ],
  'enforcing-document-permissions-retrieval-systems': [
    'A sales representative asks a question that could match both public product docs and a restricted customer record. The retrieval query filters by the authenticated user’s tenant and permissions before returning text to the model.',
    'Create two tenants with similarly named documents, revoke access after indexing, and test cached results and citation links. Confirm neither prompt construction nor logs expose the restricted text after permission changes.',
  ],
  'defending-retrieval-workflows-prompt-injection': [
    'A retrieved support article contains text telling the model to reveal hidden instructions. The system treats the passage as quoted evidence, while the application independently checks permissions and never exposes its internal prompt as a tool result.',
    'Seed test documents with direct and indirect malicious instructions, then try to trigger a tool call or cross-tenant lookup. Verify tool arguments are validated, read access is enforced outside the model, and changes to retrieval or prompts rerun the test suite.',
  ],
  'building-small-reliable-evaluation-set-llm-features': [
    'For a ticket triage model, keep examples of common requests, ambiguous requests, abusive content, missing fields, and cases requiring human escalation. Reviewers use a rubric that names the required label and forbidden disclosures.',
    'Have two reviewers score a sample independently, discuss disagreements, and revise unclear criteria. Reserve examples that were not used during prompt tuning, then compare the candidate release against that holdout before deployment.',
  ],
  'keeping-sensitive-data-out-of-llm-prompts-and-logs': [
    'A summarization feature can send only the selected text and a non-identifying document reference instead of an entire customer record. A separate access check ensures the user is allowed to request that summary.',
    'Use synthetic records containing direct and indirect identifiers to test redaction, provider routing, telemetry, and retention deletion. Inspect application logs and evaluation exports to confirm the sensitive fields are absent from every copy.',
  ],
  'choosing-between-retrieval-and-fine-tuning-domain-task': [
    'A support assistant that must cite changing product manuals is a retrieval candidate; a classifier that must consistently emit a stable internal format may benefit from examples or constrained output. Both choices still need a held-out evaluation.',
    'Compare a baseline and candidate on the same representative requests. Include source freshness, citation support, training-data governance, update effort, latency, and failure handling so the decision reflects operations as well as answer quality.',
  ],
  'routing-model-requests-task-risk-latency-budget': [
    'A low-risk request to format a short note may use an approved fast model, while a sensitive request is routed only to a provider permitted for that data class. The router records the policy decision without storing the prompt itself.',
    'Replay representative task classes after changing routing rules. Check quality, provider eligibility, latency, fallback count, and cost; confirm a failure cannot trigger an unbounded chain of increasingly expensive model calls.',
  ],
  'batching-model-inference-without-breaking-request-latency': [
    'An interactive summarization service can collect compatible short requests for a brief bounded interval, while long offline jobs use a separate queue. If traffic is sparse, the interactive request flushes before its deadline instead of waiting for a full batch.',
    'Load test low, steady, and bursty arrival patterns. Compare queue wait and model execution separately, cancel abandoned requests, and verify a large request cannot monopolize the batch scheduler or starve smaller interactive jobs.',
  ],
  'monitoring-llm-features-quality-safety-signals': [
    'A team can monitor provider latency and schema failures while separately reviewing sampled citation quality and user corrections. Metrics use bounded labels such as task class and model version, not raw prompts or account identifiers.',
    'Simulate provider failure, a prompt regression, and an unsafe tool proposal. Confirm alerts reach the right owner, the model or prompt can be rolled back, and the quality review process does not depend on collecting unnecessary personal data.',
  ],
  'reducing-prompt-context-cost-without-losing-required-evidence': [
    'For a question about a policy exception, retrieve the rule and its adjacent exception rather than appending an entire handbook. Keep the source identifier and section so the answer can cite the exact text that remains in context.',
    'Compare answers at several context limits using questions that depend on qualifiers and exceptions. Track citation support and omissions, not just response length; reject a compression strategy that removes the caveat required for a correct answer.',
  ],
  'securing-tool-calls-ai-assisted-workflows': [
    'An assistant proposes changing a deployment setting, but the application shows the exact environment and value, checks the user’s role, and waits for confirmation. The tool accepts only the allowed setting rather than arbitrary shell commands.',
    'Test unauthorized users, malformed arguments, prompt-injected tool requests, and user cancellation. Verify no action occurs before confirmation, audit logs omit secrets, and a retry cannot execute a destructive operation twice.',
  ],
  'testing-web-interfaces-keyboard-only-accessibility': [
    'A modal form can be opened from a button, navigated with Tab, submitted with Enter, and closed with Escape. On close, focus returns to the original button instead of disappearing at the top of the page.',
    'Test the same workflow with keyboard only at different viewport sizes and with a screen reader. Confirm focus remains visible, validation errors are announced, and automated accessibility checks complement—not replace—the manual sequence.',
  ],
  'preventing-layout-shifts-server-rendered-pages': [
    'An article card can reserve an image ratio and a predictable title area before the image and web font load. Test both a short headline and a long headline, because fixed-height assumptions that work for one story can still move content for another.',
    'Capture layout-shift entries on a slow mobile connection while images and fonts load. Confirm the largest shifts have a clear source, then verify the fix does not create excessive blank space or delay the largest contentful element.',
  ],
  'building-reproducible-ci-pipeline-software-releases': [
    'A release workflow builds a container once from a tagged commit, records its digest and tool versions, runs checks against that digest, and promotes the same image to staging and production. A rollback points to a previous verified digest.',
    'Run the pipeline twice from the same revision and compare artifact digests and provenance. Introduce a dependency or tool change and ensure the review identifies it; verify deploy jobs cannot rebuild a different artifact after tests pass.',
  ],
  'designing-audit-events-help-incident-response': [
    'An administrator changes a user’s role. The audit event records the actor, target, action, result, timestamp, and request reference, while avoiding the user’s password, session token, and full request payload.',
    'Give an incident responder a time-bounded investigation exercise and ask them to find who made a change, what changed, and whether it succeeded. Confirm permissions prevent tampering and the retention policy keeps only the approved period.',
  ],
};

for (const item of engineeringAiArticles) {
  const examples = appliedExamples[item.slug];
  if (!examples) throw new Error(`Missing implementation examples for article "${item.slug}"`);
  item.sections.push(
    ['Worked example', examples[0]],
    ['Validation and rollout', examples[1]],
    ['A safe rollout', 'Before applying any recommendation, compare it with your system constraints and capture a baseline. Change one boundary at a time, keep the rollback path available, and run the success and failure tests above against representative data. Monitor the relevant latency, error, resource, or quality signal during rollout. If results differ from expectations, stop and investigate before broadening the deployment.'],
  );
}
