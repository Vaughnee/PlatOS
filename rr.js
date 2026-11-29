function rr_scheduling(processes, quantum) {
    quantum = Number(quantum);

    if (!Array.isArray(processes) || processes.length === 0) {
        throw new Error("Round Robin requires at least one process.");
    }

    if (!Number.isFinite(quantum) || quantum <= 0) {
        throw new Error("Round Robin quantum must be a number greater than 0.");
    }

    // Copy and normalize the input. Do not modify process_data.
    const ready_processes = processes.map((process, index) => ({
        process: process["process"],
        arrival_time: Number(process["arrival_time"]),
        burst_time: Number(process["burst_time"]),
        remaining_time: Number(process["burst_time"]),
        original_order: index
    }));

    for (const process of ready_processes) {
        if (
            !Number.isFinite(process.arrival_time) ||
            !Number.isFinite(process.burst_time) ||
            process.arrival_time < 0 ||
            process.burst_time < 1
        ) {
            throw new Error("Each process must have a valid arrival time and CPU burst.");
        }
    }

    // Earlier arrival first; preserve the original table order for ties.
    ready_processes.sort((a, b) =>
        a.arrival_time - b.arrival_time ||
        a.original_order - b.original_order
    );

    const gantt_chart = [];
    const completion_times = {};
    const ready_queue = [];

    let current_time = 0;
    let next_process = 0;
    let completed_processes = 0;
    let total_burst_time = 0;

    for (const process of ready_processes) {
        total_burst_time += process.burst_time;
    }

    while (completed_processes < ready_processes.length) {
        // Add every process that has arrived by the current time.
        while (
            next_process < ready_processes.length &&
            ready_processes[next_process].arrival_time <= current_time
        ) {
            ready_queue.push(ready_processes[next_process]);
            next_process++;
        }

        // If nobody is ready, move the clock to the next arrival.
        if (ready_queue.length === 0) {
            const next_arrival = ready_processes[next_process].arrival_time;

            if (next_arrival > current_time) {
                gantt_chart.push({
                    process: "IDLE",
                    start: current_time,
                    end: next_arrival
                });
                current_time = next_arrival;
            }

            continue;
        }

        const current_process = ready_queue.shift();
        const start_time = current_time;
        const run_time = Math.min(quantum, current_process.remaining_time);

        current_time += run_time;
        current_process.remaining_time -= run_time;

        gantt_chart.push({
            process: current_process.process,
            start: start_time,
            end: current_time
        });

        // Processes arriving during this time slice enter the queue
        // before the unfinished process is placed at the back.
        while (
            next_process < ready_processes.length &&
            ready_processes[next_process].arrival_time <= current_time
        ) {
            ready_queue.push(ready_processes[next_process]);
            next_process++;
        }

        if (current_process.remaining_time > 0) {
            ready_queue.push(current_process);
        } else {
            completion_times[current_process.process] = current_time;
            completed_processes++;
        }
    }

    let total_turnaround = 0;
    let total_waiting = 0;

    for (const process of ready_processes) {
        const turnaround_time =
            completion_times[process.process] - process.arrival_time;
        const waiting_time = turnaround_time - process.burst_time;

        total_turnaround += turnaround_time;
        total_waiting += waiting_time;
    }

    const total_elapsed_time = current_time;
    const cpu_utilization = total_elapsed_time === 0
        ? 0
        : (total_burst_time / total_elapsed_time) * 100;

    return {
        gantt_chart: gantt_chart,
        average_turnaround: total_turnaround / ready_processes.length,
        average_waiting: total_waiting / ready_processes.length,
        cpu_utilization: cpu_utilization,
        completion_times: completion_times
    };
}


// ========== ROUND ROBIN TERMINAL OUTPUT ==========
function rr_get_output(result) {
    let output = "ROUND ROBIN SCHEDULING\n";
    output += "========================================\n\n";

    output += "Gantt Chart:\n";
    for (const item of result["gantt_chart"]) {
        output +=
            `${item["process"]} (${item["start"]} - ${item["end"]})\n`;
    }

    output += "\n";
    output += `Average Turnaround Time: ${result["average_turnaround"].toFixed(2)}ms\n`;
    output += `Average Waiting Time: ${result["average_waiting"].toFixed(2)}ms\n`;
    output += `CPU Utilization: ${result["cpu_utilization"].toFixed(2)}%\n`;

    return output;
}