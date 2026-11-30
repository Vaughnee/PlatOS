// SJF (Shortest Job First) Scheduling Algorithm
function sjf_create_process(process_id, arrival_time, burst_time) {
    return {
        "process": process_id,
        "arrival_time": parseInt(arrival_time, 10),
        "burst_time": parseInt(burst_time, 10),
        "completion_time": 0,
        "turnaround_time": 0,
        "waiting_time": 0
    };
}

// ===== Scheduling =====
function sjf_scheduling(process_data) {

    const num_processes = process_data.length;

    if (num_processes === 0) {
        return null;
    }

    let current_time = 0;

    const completed_processes = [];
    const remaining_processes = [...process_data]; // process_data.copy()

    const gantt_chart = [];

    while (remaining_processes.length > 0) {

        const available_processes = [];

        for (const process of remaining_processes) {
            if (process["arrival_time"] <= current_time) {
                available_processes.push(process);
            }
        }

        if (available_processes.length === 0) {
            const next_arrival = Math.min(
                ...remaining_processes.map(process => process["arrival_time"])
            );

            gantt_chart.push({
                "process": "IDLE",
                "start": current_time,
                "end": next_arrival
            });

            current_time = next_arrival;
            continue;
        }

        // min(available_processes, key=burst_time)
        const current_process = available_processes.reduce(
            (shortest, process) =>
                process["burst_time"] < shortest["burst_time"] ? process : shortest
        );

        const start_time = current_time;

        current_process["completion_time"] = current_time + current_process["burst_time"];

        gantt_chart.push({
            "process": current_process["process"],
            "start": start_time,
            "end": current_process["completion_time"]
        });

        current_process["turnaround_time"] = current_process["completion_time"] - current_process["arrival_time"];
        current_process["waiting_time"] = current_process["turnaround_time"] - current_process["burst_time"];

        current_time = current_process["completion_time"];

        completed_processes.push(current_process);
        remaining_processes.splice(remaining_processes.indexOf(current_process), 1); // remaining_processes.remove(...)
    }

    let total_burst_time = 0;

    for (const process of process_data) {
        total_burst_time += process["burst_time"];
    }

    const total_completion_time = Math.max(
        ...process_data.map(process => process["completion_time"])
    );

    const cpu_utilization = (total_burst_time / total_completion_time) * 100;

    // Totals and averages
    let total_turnaround = 0;
    let total_waiting = 0;

    for (const process of process_data) {
        total_waiting += process["waiting_time"];
        total_turnaround += process["turnaround_time"];
    }

    const average_turnaround = total_turnaround / num_processes;
    const average_waiting = total_waiting / num_processes;

    return {
        process_data,
        completed_processes,
        gantt_chart,
        total_turnaround,
        total_waiting,
        average_turnaround,
        average_waiting,
        cpu_utilization
    };
}