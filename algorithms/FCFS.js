// FCFS (First Come First Served) Scheduling Algorithm
function fcfs_create_process(process_id, arrival_time, burst_time) {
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
function fcfs_scheduling(process_data) {

    const num_processes = process_data.length;

    // NEW: Python would crash on max() with no processes, so we stop early
    if (num_processes === 0) {
        return null;
    }
    
    const sorted_processes = [...process_data].sort(
        (a, b) => a["arrival_time"] - b["arrival_time"]
    );

    let current_time = 0;

    const gantt_chart = [];

    // Calculate CT, TAT, WT
    for (const process of sorted_processes) {
        if (current_time < process["arrival_time"]) {

            gantt_chart.push({
                "process": "IDLE",
                "start": current_time,
                "end": process["arrival_time"]
            });

            current_time = process["arrival_time"];
        }

        const start_time = current_time;

        process["completion_time"] = current_time + process["burst_time"];
        process["turnaround_time"] = (process["completion_time"] - process["arrival_time"]);
        process["waiting_time"] = (process["turnaround_time"] - process["burst_time"]);

        gantt_chart.push({
            "process": process["process"],
            "start": start_time,
            "end": process["completion_time"]
        });

        current_time = process["completion_time"];
    }

    // Calculate CPU Utilization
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
        sorted_processes,
        gantt_chart,
        total_turnaround,
        total_waiting,
        average_turnaround,
        average_waiting,
        cpu_utilization
    };
}