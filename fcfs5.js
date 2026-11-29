// FCFS (First Come First Served) Scheduling Algorithm
// Translated from fcfs5.py - same variable names, same logic, same order of steps.

// ===== Input =====
// Python used input(); in the browser the values come from the Add Process form.
// This builds one process dictionary exactly like process_data.append({...}) did.
function fcfs_create_process(process_id, arrival_time, burst_time) {
    return {
        "process": process_id,
        "arrival_time": parseInt(arrival_time, 10),   // int(input(...))
        "burst_time": parseInt(burst_time, 10),       // int(input(...))
        "completion_time": 0,
        "turnaround_time": 0,
        "waiting_time": 0
    };
}

// ===== Scheduling =====
// process_data = the list of process dictionaries (built with fcfs_create_process)
function fcfs_scheduling(process_data) {

    const num_processes = process_data.length;

    // NEW: Python would crash on max() with no processes, so we stop early
    if (num_processes === 0) {
        return null;
    }

    // Sort temporarily for FCFS computation
    const sorted_processes = [...process_data].sort(
        (a, b) => a["arrival_time"] - b["arrival_time"]
    );

    let current_time = 0;

    // NEW: same idea as SJF's gantt_chart, so the Live Gantt Chart card can draw it
    const gantt_chart = [];

    // Calculate CT, TAT, WT
    for (const process of sorted_processes) {
        if (current_time < process["arrival_time"]) {

            // NEW: record the idle gap (not printed in the text Gantt, same as the Python)
            gantt_chart.push({
                "process": "IDLE",
                "start": current_time,
                "end": process["arrival_time"]
            });

            current_time = process["arrival_time"];
        }

        const start_time = current_time; // NEW: used by gantt_chart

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
    // (in the Python these were calculated inside the display loop)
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

// ===== Display Results =====
// Mirrors the print() calls. Returns ONE string (lines joined with "\n")
// so you can drop it in a <pre> or the terminal log. Use a monospace font.
function fcfs_get_output(result) {

    const { process_data, sorted_processes } = result;
    const lines = [];

    lines.push("");
    lines.push("FCFS Scheduling Result");
    lines.push("-".repeat(110));

    lines.push(
        "Process".padEnd(10) +
        "Arrival Time".padEnd(15) +
        "Burst Time".padEnd(15) +
        "Completion Time".padEnd(20) +
        "Turnaround Time".padEnd(20) +
        "Waiting Time".padEnd(15)
    );

    lines.push("-".repeat(110));

    // Display in original order (P1, P2, P3...)
    for (const process of process_data) {
        lines.push(
            String(process["process"]).padEnd(10) +
            String(process["arrival_time"]).padEnd(15) +
            String(process["burst_time"]).padEnd(15) +
            String(process["completion_time"]).padEnd(20) +
            String(process["turnaround_time"]).padEnd(20) +
            String(process["waiting_time"]).padEnd(15)
        );
    }

    // Gantt Chart
    lines.push("");
    lines.push("Gantt Chart");
    lines.push("-".repeat(110));

    // Display process boxes
    let process_row = "|";
    for (const process of sorted_processes) {
        process_row += `  ${process["process"]}  |`;
    }
    lines.push(process_row);

    // Display timeline
    let time_row = "0";
    for (const process of sorted_processes) {
        time_row += String(process["completion_time"]).padStart(7);
    }
    lines.push(time_row);

    lines.push("-".repeat(110));
    lines.push(`Average Turnaround Time: ${result.average_turnaround.toFixed(2)}`);
    lines.push(`Average Waiting Time: ${result.average_waiting.toFixed(2)}`);
    lines.push(`CPU Utilization: ${result.cpu_utilization.toFixed(2)}%`);

    return lines.join("\n");
}
