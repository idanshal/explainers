---
description: "Understand Go concurrency, synchronization, cancellation, and practical worker pools."
level: intermediate
technologies:
  - Go
---

# Goroutines and Concurrency in Go

A server might need to fetch several independent resources while continuing to accept requests. Doing each operation sequentially wastes time while the others wait for I/O. Starting work concurrently can reduce latency, but introduces questions that a sequential program avoids: who owns the data, when is the work finished, what happens on failure, and how does it stop?

A **goroutine** is a function executing independently under the Go runtime. The `go` statement starts one; channels, locks, and other synchronization primitives coordinate it with the rest of the program. The hard part is not starting goroutines but designing their lifetime and communication.

This guide assumes familiarity with functions, pointers, errors, and basic Go syntax. Examples target Go 1.22 or later; the complete lab uses only the standard library. Check `go version` first. Run code blocks marked as fragments within an appropriate program; the lab is a complete program.

## Concurrency Is Not Parallelism

**Concurrency** is structuring a program to deal with multiple tasks in overlapping time. **Parallelism** is executing tasks simultaneously, such as on multiple CPU cores. Concurrent tasks can interleave on one core, run in parallel on several, or spend time blocked on I/O. Neither their order nor a speedup is guaranteed.

A goroutine is not a dedicated OS thread. The Go runtime schedules many goroutines on OS threads; blocked goroutines need not monopolize a thread in the same way as a thread-per-task model. Goroutines have stacks that grow as needed, but they are not free: stacks, referenced objects, scheduling, network connections, and downstream services all have costs. `GOMAXPROCS` controls the number of threads that can execute Go code simultaneously, not the number of goroutines or a cap on concurrent I/O. Scheduler details and defaults can change between Go versions; do not rely on scheduling order or fairness for correctness.

## Starting and Waiting

```go
func main() {
    var wg sync.WaitGroup
    wg.Add(1) // Register before starting the goroutine.
    go func() {
        defer wg.Done()
        fmt.Println("work")
    }()
    wg.Wait()
    fmt.Println("finished")
}
```

This fragment needs `fmt` and `sync` imports. `go f()` evaluates the function and arguments in the calling goroutine, then schedules the call independently. The caller does not wait. `WaitGroup` counts outstanding tasks: `Add` registers them, `Done` decrements, and `Wait` blocks until the count reaches zero. Register work before starting it; calling `Add` inside the new goroutine can let `Wait` return too early. `WaitGroup` does not collect errors or cancel work. Do not copy it after first use.

When `main` returns, the process exits; it does not wait for other goroutines. Sleeping is not a join: a slow or blocked worker may still be running when the sleep ends. A `defer` in a goroutine runs when *that function* returns, not when its creator returns. A panic not recovered in the same goroutine terminates the program; a parent cannot recover a child's panic with its own `recover`. Use errors for expected failures.

## Shared Memory and Visibility

Goroutines share an address space. Passing a pointer, map, slice, or reference to a goroutine can therefore expose the same underlying data to multiple goroutines. A slice header is copied when passed, but its backing array can still be shared. Concurrent reads are safe only if nothing mutates the same data concurrently.

A **data race** occurs when conflicting accesses to the same memory location, at least one a write, are not properly ordered by synchronization (with the memory model's atomic-access rules). Even `count++` is a read-modify-write, not a single safe increment. A race is different from a broader race condition: a program may be data-race-free but still make an incorrect decision because events occur in an unexpected order.

Go's memory model defines **happens-before** ordering. In a race-free program, you can reason as if goroutines were interleaved sequentially. Starting a goroutine orders earlier operations before its start; its exit alone does **not** ensure another goroutine observes its writes. A channel send is synchronized before completion of the corresponding receive; closing a channel is synchronized before a receive that observes it closed. Unlocking a mutex synchronizes with a later lock as defined by the memory model. `WaitGroup.Done` synchronizes before the return of a `Wait` it unblocks. These are visibility guarantees as well as coordination; elapsed time and `sleep` are not.

Choose an ownership rule: one goroutine owns mutable state and receives requests, or all access to shared state follows the same lock/atomic protocol. A channel transfer does not magically make a sent pointer immutable; the sender and receiver must agree who may modify its referent.

### Mutexes and atomics

```go
var mu sync.Mutex
counts := map[string]int{}
// From any goroutine, use the same mutex for every access to counts:
mu.Lock()
counts["ok"]++
mu.Unlock()
```

A mutex protects an invariant, potentially across several fields or operations. Keep critical sections short, avoid calling unknown or slow code while holding the lock, and don't copy a mutex after use. `RWMutex` permits multiple readers or one writer; it is not automatically faster. `sync/atomic` offers operations on individual values for specialized cases, but separate atomic operations do not automatically preserve a multi-field invariant. Prefer a mutex until measurement and a clear memory-ordering argument justify more complexity. Ordinary maps cannot be read and written concurrently without synchronization.

## Channels: Communication and Synchronization

A channel is a typed conduit: `ch := make(chan int)` creates an unbuffered channel; `ch <- 3` sends; `v := <-ch` receives. An unbuffered send and receive rendezvous: each waits until the other can proceed. `make(chan int, 2)` creates capacity for two queued values; a send blocks when full, a receive blocks when empty. A buffer changes when blocking occurs; it does not eliminate the need for a consumer, cancellation, or an ownership protocol.

| Operation | Open channel | Closed channel | Nil channel |
| --- | --- | --- | --- |
| Send | Proceeds when receiver or buffer permits; otherwise blocks | Panics | Blocks forever |
| Receive | Gets a value, or blocks if empty | Drains buffered values, then returns zero value immediately | Blocks forever |
| Close | Closes it | Panics if already closed | Panics |

Use `v, ok := <-ch` to distinguish a received zero value from a closed, drained channel (`ok == false`). `for v := range ch` receives until it is closed and drained. Closing means **no more sends**, not “discard data” or “free the channel.” Usually a sole sender, or a coordinator that has waited for every sender, closes it. A receiver should not close a channel while senders might still send. Channels do not need closing merely to be garbage collected.

Directional parameters document ownership: `func produce(out chan<- int)` can send; `func consume(in <-chan int)` can receive. Channel values are references to the same channel when passed to functions.

### Select and cancellation

`select` waits until a communication case can proceed, then executes one ready case; when several are ready, one is chosen pseudo-randomly. `default` runs immediately if none is ready, so a loop with `default` can spin and waste CPU. A nil channel case is disabled; receiving from a closed channel is always ready, so remove or disable that case if looping.

```go
select {
case out <- value:
    // Delivered.
case <-ctx.Done():
    return ctx.Err()
}
```

`context.Context` carries cancellation and deadlines across an operation tree. `context.WithCancel` and `context.WithTimeout` return a derived context and a cancel function; call cancel, typically with `defer`, to release associated resources. Cancellation is cooperative: it closes `Done`, but it does not kill a goroutine or interrupt arbitrary work. Pass the context to I/O APIs that support it, and check it at blocking points. A select can still choose a ready send when cancellation is also ready; cancellation is not an instantaneous priority guarantee. Use context values for request-scoped metadata, not optional parameters or shared mutable state.

## Practical Lab: Bounded Parallel Work

This program processes jobs with a fixed number of workers, preserves input order, returns the first observed error, and waits for every worker and producer to exit. The simulated operation respects cancellation. Save it as `main.go`, then run `go run main.go`. Expected output is `[2 4 6 8 10]`; completion order is intentionally unspecified.

```go
package main

import (
    "context"
    "fmt"
    "sync"
    "time"
)

type job struct { index, value int }
type result struct { index, value int }

func process(ctx context.Context, value int) (int, error) {
    select {
    case <-time.After(10 * time.Millisecond):
        return value * 2, nil
    case <-ctx.Done():
        return 0, ctx.Err()
    }
}

func run(ctx context.Context, input []int, workers int) ([]int, error) {
    if workers < 1 { return nil, fmt.Errorf("workers must be positive") }
    ctx, cancel := context.WithCancel(ctx)
    defer cancel()
    jobs := make(chan job)
    results := make(chan result)
    errCh := make(chan error, 1)
    var wg sync.WaitGroup

    // Record one failure without blocking another failing worker.
    fail := func(err error) {
        select { case errCh <- err: default: }
        cancel()
    }
    wg.Add(workers)
    for i := 0; i < workers; i++ {
        go func() {
            defer wg.Done()
            for {
                select {
                case <-ctx.Done(): return
                case j, ok := <-jobs:
                    if !ok { return }
                    value, err := process(ctx, j.value)
                    if err != nil { fail(err); return }
                    select {
                    case results <- result{j.index, value}:
                    case <-ctx.Done(): return
                    }
                }
            }
        }()
    }
    producerDone := make(chan struct{})
    go func() {
        defer close(producerDone)
        defer close(jobs) // This goroutine is the only sender.
        for i, v := range input {
            select {
            case jobs <- job{i, v}:
            case <-ctx.Done(): return
            }
        }
    }()
    go func() { wg.Wait(); close(results) }() // No sender remains.

    output := make([]int, len(input))
    for r := range results { output[r.index] = r.value }
    <-producerDone
    select { case err := <-errCh: return nil, err; default: }
    if err := ctx.Err(); err != nil { return nil, err }
    return output, nil
}

func main() {
    ctx, cancel := context.WithTimeout(context.Background(), time.Second)
    defer cancel()
    values, err := run(ctx, []int{1, 2, 3, 4, 5}, 3)
    if err != nil { panic(err) }
    fmt.Println(values)
}
```

The producer owns `jobs` and closes it. Workers own result sends; a separate coordinator closes `results` only after `Wait` proves all workers have stopped. The caller drains results before returning, so workers cannot remain stuck sending. Each job carries its index because completion order is nondetermined. At most `workers` calls to `process` run at once; an unbuffered jobs channel applies backpressure to the producer. The result slice is written only by the collecting goroutine. On failure or parent cancellation, the context signals all stages; both sends are cancellation-aware, and `run` joins the producer and workers before returning.

Try an invalid worker count and a deadline shorter than the simulated delay. In real work, ensure the called API actually honors the context. If it blocks forever ignoring cancellation, this function also cannot finish joining it. When failures race with parent cancellation, the returned error is whichever worker error was recorded first, or the context error if none was recorded; it is not a deterministic priority policy. This is an in-memory batch, not a durable queue: retries, deduplication, partial success, and side effects need explicit design.

## Patterns and Design Choices

- **Fan-out / fan-in:** distribute independent work among workers and combine results. Bound concurrency to protect memory, connection pools, rate limits, and downstream services. A goroutine per item plus a semaphore bounds active operations but not the number of goroutines waiting for a permit; a worker pool bounds both.
- **Pipelines:** connect stages with channels. Each stage closes its outbound channel after its senders finish. If a downstream stage stops early, cancellation must unblock upstream sends; otherwise goroutines leak. Buffers only postpone this problem.
- **Request-scoped parallelism:** derive a context from the incoming request, propagate it, and join all child work before returning. `golang.org/x/sync/errgroup` can combine waiting, first-error propagation, and cancellation; it is an external module, so check its version and API. Cancellation is still cooperative.
- **Shared state:** a mutex is often simpler for a small cache or counter; channels are useful for transferring work or coordinating ownership. Neither choice automatically makes a design safe.
- **I/O versus CPU:** concurrency hides waiting for I/O; CPU-bound work competes for available execution capacity. Measure throughput, latency, allocations, and downstream load rather than assuming more workers are better.

## Common Failure Modes

**Leak:** a goroutine waits forever on a send, receive, lock, or external call whose completion will never occur. For every goroutine identify who starts it, how it exits on success, error and cancellation, and who waits for it. A goroutine retains objects reachable from its stack.

**Deadlock:** goroutines wait in a cycle, or a channel operation has no possible counterpart. The runtime detects some global deadlocks, not every partial deadlock in a live server. Draw the wait-for relationships and check ownership and shutdown paths.

**Loop capture:** in modules declaring Go 1.22 or newer, variables declared by a `for` loop have per-iteration semantics. Earlier language versions reuse loop variables; variables assigned with `=` can still be shared. Passing the value explicitly as a function argument is clear across versions; mutable referenced data may still race.

**Unbounded work:** easy goroutine creation can overwhelm resources. Apply limits and backpressure at the boundary, use deadlines, and set appropriate client/server timeouts. A goroutine is not a durable background job: process termination loses in-memory work.

**Misplaced close or panic recovery:** sending on a closed channel panics; closing it is not a cancellation broadcast to senders. Recover only within the panicking goroutine and only at a deliberate boundary, reporting the failure; do not silently turn programming errors into success.

## Testing and Observability

Run `go test -race ./...` and, for a standalone lab, `go run -race main.go` on a supported platform with the required C toolchain. The race detector finds races exercised during that run, not every possible race, deadlock, or logical error. Exercise cancellation, failures, empty input, worker limits, and concurrent access; coordinate tests with channels rather than relying on timing sleeps. Use test deadlines to reveal hangs, but a timeout alone does not prove cleanup.

For production diagnosis, collect goroutine profiles and stack traces to see where goroutines block; `runtime/pprof`, `net/http/pprof`, and execution traces are useful tools. Protect any profiling endpoint: it exposes operational information. Track goroutine count over time alongside request volume, memory, latency, queue depth, and errors. A high count alone is not necessarily a leak; a continually rising count and repeated blocked stacks are clues. Profile CPU and blocking before tuning worker counts.

## A Checklist for Every Concurrent Operation

1. What work is independent, and what result ordering is required?
2. Who owns each mutable value and each channel's close?
3. What bounds concurrency, queue size, and external resources?
4. How are errors and cancellation propagated? Does every blocking operation have an exit path?
5. Who waits for all goroutines, including on failure? What happens if a dependency ignores cancellation?
6. Which synchronization establishes visibility? Have race, failure, cancellation, and shutdown paths been exercised?

## References

- [Go specification: Go statements](https://go.dev/ref/spec#Go_statements) and [channel types](https://go.dev/ref/spec#Channel_types)
- [The Go Memory Model](https://go.dev/ref/mem)
- [Go Concurrency Patterns: Pipelines and cancellation](https://go.dev/blog/pipelines)
- [Package sync](https://pkg.go.dev/sync) and [package context](https://pkg.go.dev/context)
- [Data Race Detector](https://go.dev/doc/articles/race_detector)
- [Go diagnostics](https://go.dev/doc/diagnostics) and [runtime/pprof](https://pkg.go.dev/runtime/pprof)
- [errgroup](https://pkg.go.dev/golang.org/x/sync/errgroup)
